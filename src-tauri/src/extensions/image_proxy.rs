// src-tauri/src/extensions/image_proxy.rs
// `dokusho-img://localhost/?source=<id>&url=<image url>` loads a source's image through Rust,
// so the webview's CSP stays closed and the source's Referer is sent. Only the source's
// declared domains can be fetched, so this is not an open proxy.
use tauri::http::{Request, Response, StatusCode};
use tauri::{Runtime, UriSchemeContext, UriSchemeResponder};
use tauri_plugin_http::reqwest::Url;

use crate::extensions::runtime::{allowed, HTTP};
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
    let url = Url::parse(&url).map_err(|e| bad(e.to_string()))?;
    let (manifest, _) = read_installed(&dir.map_err(bad)?, &source).map_err(bad)?;
    if !allowed(&url, &manifest.domains) {
        return Err((StatusCode::FORBIDDEN, format!("{url} is not in {source}'s domains")));
    }

    let mut req = HTTP.get(url);
    if let Some(referer) = &manifest.referer {
        req = req.header("Referer", referer);
    }
    let res = req.send().await.map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?;
    let status = res.status().as_u16();
    let content_type = res.headers().get("content-type").and_then(|v| v.to_str().ok()).unwrap_or("image/jpeg").to_string();
    let bytes = res.bytes().await.map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?;
    Ok(Response::builder()
        .status(status)
        .header("Content-Type", content_type)
        .header("Cache-Control", "max-age=604800")
        .body(bytes.to_vec())
        .unwrap())
}
