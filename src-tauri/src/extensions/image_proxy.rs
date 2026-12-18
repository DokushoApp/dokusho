// src-tauri/src/extensions/image_proxy.rs
// `dokusho-img://localhost/?source=<id>&url=<image url>` loads a source's image through Rust,
// so the webview's CSP stays closed and the source's Referer is sent. Only the source's
// declared domains can be fetched, so this is not an open proxy. WASM sources declare no domain
// list, so for them any http(s) URL is fetched, with the headers the source asks for. `source=db:<name>` =
// an open manga database's cover (Explore): only those databases' image hosts (open_data.rs).
use tauri::http::{Request, Response, StatusCode};
use tauri::{Runtime, UriSchemeContext, UriSchemeResponder};
use reqwest::Url;

use crate::extensions::net_guard::public_url;
use crate::extensions::runtime::{allowed, SOURCE_HTTP};
use crate::extensions::wasm;
use crate::image_cache;
use crate::extensions::service::{extensions_dir, read_installed};

pub const SCHEME: &str = "dokusho-img";

fn error(status: StatusCode, msg: String) -> Response<Vec<u8>> {
    Response::builder().status(status).body(msg.into_bytes()).unwrap()
}

pub fn handle<R: Runtime>(ctx: UriSchemeContext<'_, R>, request: Request<Vec<u8>>, responder: UriSchemeResponder) {
    let dir = extensions_dir(ctx.app_handle());
    let uri = request.uri().to_string();
    tauri::async_runtime::spawn(async move {
        responder.respond(fetch(dir, &uri).await.unwrap_or_else(|(s, m)| error(s, m)));
    });
}

async fn fetch(dir: Result<std::path::PathBuf, String>, uri: &str) -> Result<Response<Vec<u8>>, (StatusCode, String)> {
    let bad = |m: String| (StatusCode::BAD_REQUEST, m);
    let uri = Url::parse(uri).map_err(|e| bad(e.to_string()))?;
    let param = |k: &str| uri.query_pairs().find(|(n, _)| n == k).map(|(_, v)| v.to_string());
    let (source, url) = param("source").zip(param("url")).ok_or(bad("source and url are required".into()))?;
    let dir = dir.map_err(bad)?;
    let (status, content_type, bytes) = load(&dir, &source, &url, true).await?;
    Ok(Response::builder()
        .status(status)
        .header("Content-Type", content_type)
        .header("Cache-Control", "max-age=604800")
        .body(bytes)
        .unwrap())
}

/// A source's (or database's) image: (status, content type, bytes), from the disk cache when it's there.
/// `keep`: put a fresh answer in the cache (the proxy does; downloads write their own files instead).
pub async fn load(dir: &std::path::Path, source: &str, url: &str, keep: bool) -> Result<(u16, String, Vec<u8>), (StatusCode, String)> {
    let bad = |m: String| (StatusCode::BAD_REQUEST, m);
    if let Some((content_type, bytes)) = image_cache::get(source, url) {
        return Ok((200, content_type, bytes));
    }
    let (status, content_type, bytes) = if source.starts_with("db:") {
        let parsed = Url::parse(url).map_err(|e| bad(e.to_string()))?;
        let (content_type, bytes) = crate::open_data::image(parsed).await.map_err(|e| (StatusCode::BAD_GATEWAY, e))?;
        (200, content_type, bytes)
    } else {
        let manifest = read_installed(dir, source).map_err(bad)?;
        if manifest.is_wasm() {
            let src = dir.join(source);
            let referer = manifest.referer.clone();
            let url = url.to_string();
            tauri::async_runtime::spawn_blocking(move || wasm::load_image(&src, &url, referer.as_deref()))
                .await
                .map_err(|e| bad(e.to_string()))?
                .map_err(|e| (StatusCode::BAD_GATEWAY, e))?
        } else {
            let url = Url::parse(url).map_err(|e| bad(e.to_string()))?;
            if !allowed(&url, &manifest.domains) || !public_url(&url) {
                return Err((StatusCode::FORBIDDEN, format!("{url} is not in {source}'s domains")));
            }
            let mut req = SOURCE_HTTP.get(url);
            if let Some(referer) = &manifest.referer {
                req = req.header("Referer", referer);
            }
            let res = req.send().await.map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?;
            let status = res.status().as_u16();
            let content_type = res.headers().get("content-type").and_then(|v| v.to_str().ok()).unwrap_or("image/jpeg").to_string();
            (status, content_type, res.bytes().await.map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?.to_vec())
        }
    };
    if keep && status == 200 && content_type.starts_with("image/") {
        image_cache::put(source, url, &content_type, &bytes);
    }
    Ok((status, content_type, bytes))
}
