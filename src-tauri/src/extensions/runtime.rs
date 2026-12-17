// src-tauri/src/extensions/runtime.rs
// Runs a source plugin in a fresh QuickJS context. The plugin gets no file system,
// no DOM and no direct network: only the `fetch` and `parseHtml` helpers below.
// `fetch` starts only at the domains its manifest declares, and never reaches private addresses (net_guard).
use std::collections::HashMap;
use std::sync::LazyLock;
use std::time::{Duration, Instant};

use rquickjs::{CatchResultExt, Context, Function, Runtime};
use scraper::{Html, Selector};
use serde::Deserialize;
use serde_json::{json, Value};
use reqwest::Url;

use crate::extensions::models::Manifest;
use crate::extensions::net_guard::{public_url, redirects, PublicDns};

/// The methods a plugin may implement. Anything else is refused.
pub const METHODS: &[&str] = &["getPopular", "getLatest", "search", "getDetails", "getChapters", "getPages"];

const CALL_TIMEOUT: Duration = Duration::from_secs(60);
const MEMORY_LIMIT: usize = 128 * 1024 * 1024;

pub static HTTP: LazyLock<reqwest::Client> = LazyLock::new(|| {
    // rustls: macOS's native TLS stops at 1.2 and api.mangadex.org now requires TLS 1.3.
    reqwest::Client::builder()
        .use_rustls_tls()
        .user_agent(concat!("Dokusho/", env!("CARGO_PKG_VERSION")))
        .timeout(Duration::from_secs(30))
        .build()
        .expect("http client")
});

/// The client for requests a source chooses (fetch, images, site checks): no private addresses.
pub static SOURCE_HTTP: LazyLock<reqwest::Client> = LazyLock::new(|| {
    reqwest::Client::builder()
        .use_rustls_tls()
        .user_agent(concat!("Dokusho/", env!("CARGO_PKG_VERSION")))
        .timeout(Duration::from_secs(30))
        .dns_resolver(std::sync::Arc::new(PublicDns))
        .redirect(redirects())
        .build()
        .expect("http client")
});

const PRELUDE: &str = r#"
function defineSource(s) { globalThis.__source = s; }
function fetch(url, opts) {
  opts = opts || {};
  const r = JSON.parse(__fetch(JSON.stringify({
    url: String(url), method: opts.method || 'GET', headers: opts.headers || {},
    body: opts.body == null ? null : String(opts.body),
  })));
  if (r.error) throw new Error(r.error);
  return { status: r.status, ok: r.status >= 200 && r.status < 300, url: r.url, headers: r.headers,
           text: () => r.body, json: () => JSON.parse(r.body) };
}
function __el(e) {
  return { text: () => e.text, html: () => e.html, attr: (n) => (n in e.attrs ? e.attrs[n] : null),
           select: (s) => parseHtml(e.html).select(s), selectFirst: (s) => parseHtml(e.html).selectFirst(s) };
}
function parseHtml(html) {
  html = String(html);
  const doc = { html: () => html, select: (s) => {
    const r = JSON.parse(__select(html, String(s)));
    if (r.error) throw new Error(r.error);
    return r.map(__el);
  } };
  doc.selectFirst = (s) => doc.select(s)[0] || null;
  return doc;
}
function __call(method, args) {
  const s = globalThis.__source;
  if (!s || typeof s[method] !== 'function') throw new Error('Source does not implement ' + method);
  const out = s[method].apply(s, JSON.parse(args));
  if (out && typeof out.then === 'function') throw new Error(method + ' must be synchronous (fetch is synchronous)');
  return JSON.stringify(out === undefined ? null : out);
}
"#;

/// True if `url` is http(s) and its host is one of `domains` or a subdomain of one.
pub fn allowed(url: &Url, domains: &[String]) -> bool {
    let host = match url.host_str() {
        Some(h) => h.to_ascii_lowercase(),
        None => return false,
    };
    matches!(url.scheme(), "http" | "https")
        && domains.iter().any(|d| {
            let d = d.to_ascii_lowercase();
            host == d || host.ends_with(&format!(".{d}"))
        })
}

#[derive(Deserialize)]
struct FetchRequest {
    url: String,
    method: String,
    headers: HashMap<String, String>,
    body: Option<String>,
}

fn do_fetch(req: &str, domains: &[String]) -> Value {
    let result = (|| -> Result<Value, String> {
        let req: FetchRequest = serde_json::from_str(req).map_err(|e| e.to_string())?;
        let url = Url::parse(&req.url).map_err(|e| format!("bad url {}: {e}", req.url))?;
        if !allowed(&url, domains) || !public_url(&url) {
            return Err(format!("{} is not in this source's allowed domains", url.host_str().unwrap_or("?")));
        }
        let method = reqwest::Method::from_bytes(req.method.to_uppercase().as_bytes()).map_err(|e| e.to_string())?;
        let mut builder = SOURCE_HTTP.request(method, url);
        for (k, v) in &req.headers {
            builder = builder.header(k, v);
        }
        if let Some(body) = req.body {
            builder = builder.body(body);
        }
        tauri::async_runtime::block_on(async move {
            let res = builder.send().await.map_err(|e| e.to_string())?;
            let status = res.status().as_u16();
            let final_url = res.url().to_string();
            let headers: HashMap<String, String> = res
                .headers()
                .iter()
                .filter_map(|(k, v)| Some((k.as_str().to_string(), v.to_str().ok()?.to_string())))
                .collect();
            let body = res.text().await.map_err(|e| e.to_string())?;
            Ok(json!({ "status": status, "url": final_url, "headers": headers, "body": body }))
        })
    })();
    result.unwrap_or_else(|e| json!({ "error": e }))
}

fn do_select(html: &str, css: &str) -> Value {
    let selector = match Selector::parse(css) {
        Ok(s) => s,
        Err(e) => return json!({ "error": format!("bad selector {css}: {e}") }),
    };
    let doc = if html.contains("<html") { Html::parse_document(html) } else { Html::parse_fragment(html) };
    Value::Array(
        doc.select(&selector)
            .map(|el| {
                let attrs: HashMap<&str, &str> = el.value().attrs().collect();
                json!({ "text": el.text().collect::<String>().trim(), "html": el.html(), "attrs": attrs })
            })
            .collect(),
    )
}

/// Run `method(...args)` on the plugin `code`. Blocking: call from a blocking thread.
pub fn call(manifest: &Manifest, code: &str, method: &str, args: &[Value]) -> Result<Value, String> {
    if !METHODS.contains(&method) {
        return Err(format!("Unknown source method {method}"));
    }
    let rt = Runtime::new().map_err(|e| e.to_string())?;
    rt.set_memory_limit(MEMORY_LIMIT);
    let start = Instant::now();
    rt.set_interrupt_handler(Some(Box::new(move || start.elapsed() > CALL_TIMEOUT)));
    let ctx = Context::full(&rt).map_err(|e| e.to_string())?;
    let domains = manifest.domains.clone();
    let args = serde_json::to_string(args).map_err(|e| e.to_string())?;

    let out: String = ctx.with(|ctx| {
        let run = || -> rquickjs::Result<String> {
            let g = ctx.globals();
            g.set("__fetch", Function::new(ctx.clone(), move |req: String| do_fetch(&req, &domains).to_string())?)?;
            g.set("__select", Function::new(ctx.clone(), |html: String, css: String| do_select(&html, &css).to_string())?)?;
            ctx.eval::<(), _>(PRELUDE)?;
            ctx.eval::<(), _>(code)?;
            let f: Function = g.get("__call")?;
            f.call((method, args.as_str()))
        };
        run().catch(&ctx).map_err(|e| format!("{} {method} failed: {e}", manifest.id))
    })?;
    serde_json::from_str(&out).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn manifest(domains: &[&str]) -> Manifest {
        Manifest {
            id: "test".into(),
            name: "Test".into(),
            version: "1".into(),
            lang: "en".into(),
            nsfw: false,
            description: String::new(),
            icon: None,
            file: "source.js".into(),
            domains: domains.iter().map(|d| d.to_string()).collect(),
            referer: None,
            repo: None,
            kind: None,
        }
    }

    #[test]
    fn domain_check() {
        let d = vec!["mangadex.org".to_string()];
        assert!(allowed(&Url::parse("https://api.mangadex.org/manga").unwrap(), &d));
        assert!(allowed(&Url::parse("https://mangadex.org/").unwrap(), &d));
        assert!(!allowed(&Url::parse("https://evilmangadex.org/").unwrap(), &d));
        assert!(!allowed(&Url::parse("https://mangadex.org.evil.com/").unwrap(), &d));
        assert!(!allowed(&Url::parse("file:///etc/passwd").unwrap(), &d));
    }

    #[test]
    fn calls_method_and_parses_html() {
        let code = r#"defineSource({
            search(q, page) {
                const doc = parseHtml('<ul><li><a href="/m/1">One</a></li><li><a href="/m/2">Two</a></li></ul>');
                return { manga: doc.select('a').map(a => ({ id: a.attr('href'), title: a.text() + q })), hasNextPage: page < 2 };
            }
        })"#;
        let out = call(&manifest(&[]), code, "search", &[json!("!"), json!(1)]).unwrap();
        assert_eq!(out, json!({ "manga": [{ "id": "/m/1", "title": "One!" }, { "id": "/m/2", "title": "Two!" }], "hasNextPage": true }));
    }

    #[test]
    fn refuses_other_domains_and_methods() {
        let code = r#"defineSource({ getPopular() { return fetch('https://example.com/').status; } })"#;
        let err = call(&manifest(&["mangadex.org"]), code, "getPopular", &[]).unwrap_err();
        assert!(err.contains("not in this source's allowed domains"), "{err}");
        assert!(call(&manifest(&[]), code, "__proto__", &[]).is_err());
    }

    #[test]
    fn stops_runaway_plugins() {
        // Memory limit, not the 60s timeout, so the test stays fast.
        let code = r#"defineSource({ getPopular() { const a = []; while (true) a.push('x'.repeat(1e6)); } })"#;
        assert!(call(&manifest(&[]), code, "getPopular", &[]).is_err());
    }

    /// Plugin smoke test against the live site:
    /// DOKUSHO_TEST_REPO=/path/to/repo DOKUSHO_TEST_SOURCE=mangadex cargo test live_source -- --ignored --nocapture
    #[test]
    #[ignore]
    fn live_source() {
        let repo = std::path::PathBuf::from(std::env::var("DOKUSHO_TEST_REPO").expect("DOKUSHO_TEST_REPO"));
        let id = std::env::var("DOKUSHO_TEST_SOURCE").expect("DOKUSHO_TEST_SOURCE");
        let index: crate::extensions::models::RepoIndex =
            serde_json::from_str(&std::fs::read_to_string(repo.join("index.json")).unwrap()).unwrap();
        let m = index.sources.into_iter().find(|s| s.id == id).expect("source in index");
        let code = std::fs::read_to_string(repo.join(&m.file)).unwrap();

        let popular = call(&m, &code, "getPopular", &[json!(1)]).unwrap();
        let first = &popular["manga"][0];
        println!("popular[0] = {first}");
        assert!(first["id"].is_string() && first["title"].is_string());
        let search = call(&m, &code, "search", &[first["title"].clone(), json!(1)]).unwrap();
        assert!(!search["manga"].as_array().unwrap().is_empty());
        let details = call(&m, &code, "getDetails", &[first["id"].clone()]).unwrap();
        println!("details = {details}");
        assert!(details["title"].is_string());
        // Some titles only have external chapters (read on the official site); use the first readable one.
        let readable = popular["manga"].as_array().unwrap().iter().take(10)
            .flat_map(|manga| call(&m, &code, "getChapters", &[manga["id"].clone()]).unwrap().as_array().unwrap().clone())
            .find(|c| c["externalUrl"].is_null())
            .expect("a popular title with a readable chapter");
        println!("readable chapter = {readable}");
        let pages = call(&m, &code, "getPages", &[readable["id"].clone()]).unwrap();
        println!("{} pages, first = {}", pages.as_array().unwrap().len(), pages[0]);
        assert!(pages[0].is_string());

        // Regression: a title whose English chapters are all external must still list them, with their links.
        if let Ok(external_id) = std::env::var("DOKUSHO_TEST_EXTERNAL_ONLY") {
            let chapters = call(&m, &code, "getChapters", &[json!(external_id)]).unwrap();
            let chapters = chapters.as_array().unwrap();
            println!("{} chapters for the external-only title, first = {}", chapters.len(), chapters[0]);
            assert!(chapters.iter().all(|c| c["externalUrl"].as_str().is_some_and(|u| u.starts_with("http"))));
        }
    }
}
