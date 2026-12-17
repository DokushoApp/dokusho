// src-tauri/src/extensions/wasm/mod.rs
// Runs WASM sources (installed from `.aix` packages) behind Dokusho's six source methods.
// `host` provides the functions a source imports (net, html, js, canvas, defaults, std); this file
// instantiates a source, calls its exports and converts their postcard data to our JSON.
use std::collections::HashMap;
use std::path::Path;
use std::sync::{LazyLock, Mutex};

mod host;

use host::imports::{canvas::encode_png, net::HTTP};
use host::{DefaultValue, ImageData, StoreItem, WasmEnv};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use wasmer::{Engine, FunctionEnv, Instance, Module, Store};

// postcard is not self-describing: these mirror the source ABI's structs field for field, in order.
#[derive(Serialize, Deserialize, Default, Clone, Copy)]
enum MangaStatus { #[default] Unknown, Ongoing, Completed, Cancelled, Hiatus }
#[derive(Serialize, Deserialize, Default, Clone, Copy, PartialEq)]
enum ContentRating { #[default] Unknown, Safe, Suggestive, Nsfw }
#[derive(Serialize, Deserialize, Default)]
enum Viewer { #[default] Unknown, LeftToRight, RightToLeft, Vertical, Webtoon }
#[derive(Serialize, Deserialize, Default)]
enum UpdateStrategy { #[default] Always, Never }

#[derive(Serialize, Deserialize, Default)]
struct Manga {
    key: String,
    title: String,
    cover: Option<String>,
    artists: Option<Vec<String>>,
    authors: Option<Vec<String>>,
    description: Option<String>,
    url: Option<String>,
    tags: Option<Vec<String>>,
    status: MangaStatus,
    content_rating: ContentRating,
    viewer: Viewer,
    update_strategy: UpdateStrategy,
    next_update_time: Option<i64>,
    chapters: Option<Vec<Chapter>>,
}

#[derive(Serialize, Deserialize, Default)]
struct Chapter {
    key: String,
    title: Option<String>,
    chapter_number: Option<f32>,
    volume_number: Option<f32>,
    date_uploaded: Option<i64>,
    scanlators: Option<Vec<String>>,
    url: Option<String>,
    language: Option<String>,
    thumbnail: Option<String>,
    locked: bool,
}

#[derive(Deserialize)]
struct MangaPageResult { entries: Vec<Manga>, has_next_page: bool }

#[allow(dead_code)] // decoded for its shape; only Url is shown
#[derive(Deserialize)]
enum PageContent {
    Url(String, Option<HashMap<String, String>>),
    Text(String),
    Image(i32),
    Zip(String, String),
}

#[derive(Deserialize)]
struct Page { content: PageContent, _thumbnail: Option<String>, _has_description: bool, _description: Option<String> }

#[derive(Serialize, Deserialize, Clone)]
pub struct Listing { id: String, name: String, #[serde(default)] kind: u8 }

/// Page URLs carry the source's page context (for get_image_request) after this fragment marker.
const CONTEXT_MARK: &str = "#dokusho-context=";

/// Work a source may do per call (about one point per wasm instruction), so a looping source stops
/// instead of holding a thread forever. Host calls (network, canvas) are not counted.
const CALL_BUDGET: u64 = 10_000_000_000;
// shortcut: memory is limited only by wasm32's 4 GB per call; add limiting Tunables if a source abuses it.

/// A metering engine. One per module: a `Metering` middleware panics when it compiles a second module.
fn metered_engine() -> Engine {
    use wasmer::sys::{CompilerConfig, Cranelift, EngineBuilder};
    let mut compiler = Cranelift::default();
    compiler.push_middleware(std::sync::Arc::new(wasmer_middlewares::Metering::new(CALL_BUDGET, |_| 1)));
    EngineBuilder::new(compiler).into()
}

/// Compiled modules (with the engine that compiled them) by wasm path + mtime, so image requests don't recompile.
static MODULES: LazyLock<Mutex<HashMap<String, (Engine, Module)>>> = LazyLock::new(Default::default);

struct Source {
    store: Store,
    env: FunctionEnv<WasmEnv>,
    instance: Instance,
}

fn module(dir: &Path) -> Result<(Engine, Module), String> {
    let path = dir.join("main.wasm");
    let mtime = std::fs::metadata(&path).and_then(|m| m.modified()).map_err(|e| e.to_string())?;
    let key = format!("{}@{mtime:?}", path.display());
    // into_inner: a panic elsewhere must not poison every later source call.
    if let Some(hit) = MODULES.lock().unwrap_or_else(|e| e.into_inner()).get(&key) {
        return Ok(hit.clone());
    }
    // Compile outside the lock: it can take seconds and shouldn't block other sources.
    let compiled = compile(&std::fs::read(&path).map_err(|e| e.to_string())?)?;
    MODULES.lock().unwrap_or_else(|e| e.into_inner()).insert(key, compiled.clone());
    Ok(compiled)
}

fn compile(bytes: &[u8]) -> Result<(Engine, Module), String> {
    let engine = metered_engine();
    let module = Module::new(&engine, bytes).map_err(|e| format!("Invalid source module: {e}"))?;
    Ok((engine, module))
}

/// A source's settings start from the defaults in its settings.json, plus the chosen languages.
fn seed_defaults(env: &mut WasmEnv, dir: &Path) {
    fn walk(items: &[Value], env: &mut WasmEnv) {
        for item in items {
            if let Some(children) = item["items"].as_array() {
                walk(children, env);
            }
            let (Some(key), Some(default)) = (item["key"].as_str(), item.get("default")) else { continue };
            let value = match default {
                Value::Bool(b) => DefaultValue::Bool(*b),
                Value::Number(n) if n.is_i64() => DefaultValue::Int(n.as_i64().unwrap_or(0) as i32),
                Value::Number(n) => DefaultValue::Float(n.as_f64().unwrap_or(0.0) as f32),
                Value::String(s) => DefaultValue::String(s.clone()),
                Value::Array(a) => DefaultValue::StringArray(a.iter().filter_map(|v| v.as_str().map(String::from)).collect()),
                _ => continue,
            };
            env.defaults.set(key.to_string(), value);
        }
    }
    let read = |name: &str| std::fs::read_to_string(dir.join(name)).ok().and_then(|s| serde_json::from_str::<Value>(&s).ok());
    if let Some(Value::Array(items)) = read("settings.json") {
        walk(&items, env);
    }
    // shortcut: English when offered, else the first language; add a language setting when users ask.
    let langs: Vec<String> = read("source.json")
        .and_then(|s| serde_json::from_value(s["info"]["languages"].clone()).ok())
        .unwrap_or_default();
    let lang = langs.iter().find(|l| l.as_str() == "en").or(langs.first()).cloned();
    if let Some(lang) = lang {
        env.defaults.set("languages".into(), DefaultValue::StringArray(vec![lang]));
    }
}

impl Source {
    fn load(dir: &Path) -> Result<Self, String> {
        let (engine, module) = module(dir)?;
        let mut store = Store::new(engine);
        let mut wasm_env = WasmEnv::new();
        seed_defaults(&mut wasm_env, dir);
        let env = FunctionEnv::new(&mut store, wasm_env);
        let imports = host::imports::generate_imports(&mut store, &env);
        let instance = Instance::new(&mut store, &module, &imports).map_err(|e| format!("Source failed to load: {e}"))?;
        let memory = instance.exports.get_memory("memory").map_err(|e| e.to_string())?.clone();
        env.as_mut(&mut store).memory = Some(memory);
        let mut source = Source { store, env, instance };
        source.export::<(), ()>("start")?.call(&mut source.store).map_err(|e| format!("Source failed to start: {e}"))?;
        Ok(source)
    }

    fn has(&self, name: &str) -> bool {
        self.instance.exports.get_function(name).is_ok()
    }

    fn export<A: wasmer::WasmTypeList, R: wasmer::WasmTypeList>(&self, name: &str) -> Result<wasmer::TypedFunction<A, R>, String> {
        self.instance.exports.get_typed_function(&self.store, name).map_err(|_| format!("Source does not implement {name}"))
    }

    fn put(&mut self, item: StoreItem) -> i32 {
        self.env.as_mut(&mut self.store).store.store(item)
    }

    fn put_encoded<T: Serialize>(&mut self, value: &T) -> Result<i32, String> {
        let bytes = postcard::to_allocvec(value).map_err(|e| e.to_string())?;
        Ok(self.put(StoreItem::Encoded(bytes)))
    }

    /// Decode a result pointer: [len i32][cap i32][postcard], or an error (negative code, or -1 + message).
    fn result<T: for<'de> Deserialize<'de>>(&mut self, ptr: i32, what: &str) -> Result<T, String> {
        if ptr < 0 {
            // The source prints its error (e.g. "Error: RequestError(...)") before returning the code.
            let log = self.env.as_ref(&self.store).stdout.trim().to_string();
            return Err(format!("{what} failed (code {ptr}) {log}"));
        }
        let env = self.env.as_ref(&self.store);
        let ptr = ptr as u32;
        let first = env.read_u32(&self.store, ptr).map_err(|e| e.to_string())? as i32;
        let out = if first == -1 {
            let len = env.read_u32(&self.store, ptr + 8).map_err(|e| e.to_string())?;
            let msg = env.read_string(&self.store, ptr + 12, len.saturating_sub(12)).unwrap_or_default();
            Err(format!("{what} failed: {msg}"))
        } else {
            let bytes = env.read_item_bytes(&self.store, ptr).map_err(|e| e.to_string())?;
            postcard::from_bytes(&bytes).map_err(|e| format!("{what}: unreadable result: {e}"))
        };
        if let Ok(free) = self.export::<i32, ()>("free_result") {
            let _ = free.call(&mut self.store, ptr as i32);
        }
        out
    }

    fn call_i32(&mut self, name: &str, args: &[i32]) -> Result<i32, String> {
        let f = self.instance.exports.get_function(name).map_err(|_| format!("Source does not implement {name}"))?.clone();
        let args: Vec<wasmer::Value> = args.iter().map(|a| wasmer::Value::I32(*a)).collect();
        let out = f.call(&mut self.store, &args).map_err(|e| {
            use wasmer_middlewares::metering::{get_remaining_points, MeteringPoints};
            if matches!(get_remaining_points(&mut self.store, &self.instance), MeteringPoints::Exhausted) {
                return format!("{name} took too long and was stopped");
            }
            let log = self.env.as_ref(&self.store).stdout.trim().to_string();
            format!("{name} crashed: {e} {log}")
        })?;
        out.first().and_then(|v| v.i32()).ok_or(format!("{name} returned nothing"))
    }

    fn search(&mut self, query: &str, page: i32) -> Result<MangaPageResult, String> {
        let q = self.put(StoreItem::String(query.to_string()));
        let filters = self.put_encoded(&Vec::<()>::new())?;
        let ptr = self.call_i32("get_search_manga_list", &[q, page, filters])?;
        self.result(ptr, "search")
    }

    fn listing(&mut self, listing: &Listing, page: i32) -> Result<MangaPageResult, String> {
        let l = self.put_encoded(listing)?;
        let ptr = self.call_i32("get_manga_list", &[l, page])?;
        self.result(ptr, "listing")
    }

    fn update(&mut self, key: &str, details: bool, chapters: bool) -> Result<Manga, String> {
        let m = self.put_encoded(&Manga { key: key.into(), ..Default::default() })?;
        let ptr = self.call_i32("get_manga_update", &[m, details as i32, chapters as i32])?;
        self.result(ptr, "manga update")
    }

    fn pages(&mut self, manga_key: &str, chapter_key: &str) -> Result<Vec<Page>, String> {
        let m = self.put_encoded(&Manga { key: manga_key.into(), ..Default::default() })?;
        let c = self.put_encoded(&Chapter { key: chapter_key.into(), ..Default::default() })?;
        let ptr = self.call_i32("get_page_list", &[m, c])?;
        self.result(ptr, "page list")
    }
}

fn listings(dir: &Path) -> Vec<Listing> {
    std::fs::read_to_string(dir.join("source.json"))
        .ok()
        .and_then(|s| serde_json::from_str::<Value>(&s).ok())
        .and_then(|v| serde_json::from_value(v["listings"].clone()).ok())
        .unwrap_or_default()
}

/// The source's listing whose id or name matches one of `words`.
fn pick(listings: &[Listing], words: &[&str]) -> Option<Listing> {
    listings
        .iter()
        .find(|l| {
            let s = format!("{} {}", l.id, l.name).to_lowercase();
            words.iter().any(|w| s.contains(w))
        })
        .cloned()
}

fn status(s: MangaStatus) -> Option<&'static str> {
    match s {
        MangaStatus::Unknown => None,
        MangaStatus::Ongoing => Some("ongoing"),
        MangaStatus::Completed => Some("completed"),
        MangaStatus::Cancelled => Some("cancelled"),
        MangaStatus::Hiatus => Some("hiatus"),
    }
}

/// The source's own reading direction, in Dokusho's mode names; Unknown leaves it to detection.
fn reading_mode(v: &Viewer) -> Option<&'static str> {
    match v {
        Viewer::Unknown => None,
        Viewer::LeftToRight => Some("left-to-right"),
        Viewer::RightToLeft => Some("right-to-left"),
        Viewer::Vertical | Viewer::Webtoon => Some("webtoon"),
    }
}

fn manga_json(m: Manga) -> Value {
    json!({
        "readingMode": reading_mode(&m.viewer),
        "id": m.key, "title": m.title, "cover": m.cover, "description": m.description,
        "status": status(m.status), "authors": m.authors, "artists": m.artists, "tags": m.tags, "url": m.url,
        "nsfw": m.content_rating == ContentRating::Nsfw,
    })
}

fn page_json(p: MangaPageResult) -> Value {
    json!({ "manga": p.entries.into_iter().map(manga_json).collect::<Vec<_>>(), "hasNextPage": p.has_next_page })
}

fn chapter_json(c: Chapter) -> Value {
    let date = c.date_uploaded.and_then(|t| chrono::DateTime::from_timestamp(t, 0)).map(|d| d.to_rfc3339());
    json!({
        "id": c.key, "number": c.chapter_number, "volume": c.volume_number.map(|v| v.to_string()),
        "title": c.title, "date": date, "scanlator": c.scanlators.map(|s| s.join(", ")), "url": c.url,
    })
}

fn arg_str(args: &[Value], i: usize) -> Result<String, String> {
    args.get(i).and_then(|v| v.as_str()).map(String::from).ok_or(format!("argument {i} must be a string"))
}

fn arg_page(args: &[Value], i: usize) -> i32 {
    args.get(i).and_then(|v| v.as_i64()).unwrap_or(1) as i32
}

/// Run one of Dokusho's source methods on the WASM source installed in `dir`. Blocking.
pub fn call(dir: &Path, method: &str, args: &[Value]) -> Result<Value, String> {
    let mut s = Source::load(dir)?;
    match method {
        "getPopular" | "getLatest" => {
            let page = arg_page(args, 0);
            let words: &[&str] = if method == "getPopular" { &["popular", "trending", "hot", "top"] } else { &["latest", "recent", "update", "new"] };
            let all = listings(dir);
            // Popular falls back to the first listing; both fall back to an empty search.
            let listing = pick(&all, words).or_else(|| if method == "getPopular" { all.first().cloned() } else { None });
            match listing {
                Some(l) if s.has("get_manga_list") => s.listing(&l, page),
                _ => s.search("", page),
            }
            .map(page_json)
        }
        "search" => s.search(&arg_str(args, 0)?, arg_page(args, 1)).map(page_json),
        "getDetails" => s.update(&arg_str(args, 0)?, true, false).map(manga_json),
        "getChapters" => {
            let chapters = s.update(&arg_str(args, 0)?, false, true)?.chapters.unwrap_or_default();
            // Locked (paid) chapters can't be read here.
            Ok(Value::Array(chapters.into_iter().filter(|c| !c.locked).map(chapter_json).collect()))
        }
        "getPages" => {
            let pages = s.pages(&arg_str(args, 1)?, &arg_str(args, 0)?)?;
            let urls: Vec<String> = pages
                .into_iter()
                .filter_map(|p| match p.content {
                    PageContent::Url(url, None) => Some(url),
                    PageContent::Url(url, Some(ctx)) => Some(format!("{url}{CONTEXT_MARK}{}", serde_json::to_string(&ctx).ok()?)),
                    // shortcut: text, zip and source-drawn pages are skipped; render them when a source needs it.
                    PageContent::Text(_) | PageContent::Image(_) | PageContent::Zip(..) => None,
                })
                .collect();
            if urls.is_empty() {
                return Err("This chapter has no image pages Dokusho can show".into());
            }
            Ok(json!(urls))
        }
        _ => Err(format!("Unknown source method {method}")),
    }
}

#[derive(Serialize)]
struct ImageRequest { url: Option<String>, headers: HashMap<String, String> }

#[derive(Serialize)]
struct ImageResponse { code: u16, headers: HashMap<String, String>, request: ImageRequest, image: i32 }

/// Load a page image: the source's get_image_request (if any) builds the request,
/// and its process_page_image (if any) decodes/unscrambles the result. Returns (status, content type, bytes).
pub fn load_image(dir: &Path, page_url: &str, referer: Option<&str>) -> Result<(u16, String, Vec<u8>), String> {
    let (url, ctx) = match page_url.split_once(CONTEXT_MARK) {
        Some((u, c)) => (u.to_string(), serde_json::from_str::<HashMap<String, String>>(c).ok()),
        None => (page_url.to_string(), None),
    };
    let exports: Vec<String> = module(dir)?.1.exports().map(|e| e.name().to_string()).collect();
    let has = |name: &str| exports.iter().any(|e| e == name);
    let mut source = if has("get_image_request") || has("process_page_image") { Some(Source::load(dir)?) } else { None };
    let ctx_rid = |s: &mut Source| -> Result<i32, String> { ctx.as_ref().map_or(Ok(-1), |c| s.put_encoded(c)) };

    let (mut url, mut headers) = (url.clone(), HashMap::new());
    if let Some(r) = referer {
        headers.insert("Referer".to_string(), r.to_string());
    }
    if let (Some(s), true) = (source.as_mut(), has("get_image_request")) {
        let (u, c) = (s.put_encoded(&url)?, ctx_rid(s)?);
        let ptr = s.call_i32("get_image_request", &[u, c])?;
        let rid: i32 = s.result(ptr, "image request")?;
        if let Some(req) = s.env.as_mut(&mut s.store).store.get_mut(rid).and_then(|i| i.as_request()) {
            if let Some(u) = &req.url {
                url = u.to_string();
            }
            headers = req.headers.iter().filter_map(|(k, v)| Some((k.to_string(), v.to_str().ok()?.to_string()))).collect();
        }
    }

    let parsed = reqwest::Url::parse(&url).map_err(|e| e.to_string())?;
    if !crate::extensions::net_guard::public_url(&parsed) {
        return Err(format!("{url} is not a public http(s) address"));
    }
    let mut req = HTTP.get(parsed);
    for (k, v) in &headers {
        req = req.header(k, v);
    }
    let res = req.send().map_err(|e| e.to_string())?;
    let status = res.status().as_u16();
    let res_headers: HashMap<String, String> =
        res.headers().iter().filter_map(|(k, v)| Some((k.to_string(), v.to_str().ok()?.to_string()))).collect();
    let content_type = res_headers.get("content-type").cloned().unwrap_or("image/jpeg".into());
    let bytes = res.bytes().map_err(|e| e.to_string())?.to_vec();

    let (Some(s), true) = (source.as_mut(), has("process_page_image")) else { return Ok((status, content_type, bytes)) };
    // Decodable images go in as pixels (for canvas unscrambling); others as raw bytes (e.g. MANGA Plus XOR).
    let image = match image::load_from_memory(&bytes) {
        Ok(img) => {
            let rgb = img.to_rgb8();
            ImageData { width: rgb.width() as i32, height: rgb.height() as i32, data: rgb.into_raw() }
        }
        Err(_) => ImageData { width: 0, height: 0, data: bytes.clone() },
    };
    let image = s.put(StoreItem::ImageData(image));
    let response = ImageResponse { code: status, headers: res_headers, request: ImageRequest { url: Some(url), headers }, image };
    let (r, c) = (s.put_encoded(&response)?, ctx_rid(s)?);
    let ptr = s.call_i32("process_page_image", &[r, c])?;
    let rid: i32 = s.result(ptr, "page image")?;
    let env = s.env.as_ref(&s.store);
    let Some(img) = env.store.get(rid).and_then(|i| i.as_image_data()) else { return Err("source returned no image".into()) };
    Ok((200, "image/png".into(), encode_png(img)?))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn engine_meters_work() {
        use wasmer_middlewares::metering::{get_remaining_points, MeteringPoints};
        let wat = r#"(module (func (export "count") (local i32)
            (loop (local.set 0 (i32.add (local.get 0) (i32.const 1))) (br_if 0 (i32.lt_u (local.get 0) (i32.const 1000))))))"#;
        // Twice: every source gets its own module, and the second compile used to panic (shared Metering).
        for _ in 0..2 {
            let (engine, module) = compile(&wasmer::wat2wasm(wat.as_bytes()).unwrap()).unwrap();
            let mut store = Store::new(engine);
            let instance = Instance::new(&mut store, &module, &wasmer::imports! {}).unwrap();
            instance.exports.get_function("count").unwrap().call(&mut store, &[]).unwrap();
            let MeteringPoints::Remaining(left) = get_remaining_points(&mut store, &instance) else { panic!("exhausted") };
            assert!(left < CALL_BUDGET - 1000, "the loop should have cost points");
        }
    }

    #[test]
    fn page_context_round_trips_through_the_url() {
        let ctx = HashMap::from([("k".to_string(), "v".to_string())]);
        let url = format!("https://x.test/1.jpg{CONTEXT_MARK}{}", serde_json::to_string(&ctx).unwrap());
        let (u, c) = url.split_once(CONTEXT_MARK).unwrap();
        assert_eq!(u, "https://x.test/1.jpg");
        assert_eq!(serde_json::from_str::<HashMap<String, String>>(c).unwrap(), ctx);
    }

    /// Live check of WASM sources: popular → search → details → chapters → pages → first image.
    /// DOKUSHO_WASM_REPO=<index.min.json url> DOKUSHO_WASM_SOURCES=id1,id2 cargo test --lib live_wasm -- --ignored --nocapture
    #[test]
    #[ignore]
    fn live_wasm() {
        use crate::extensions::runtime::HTTP;
        use crate::extensions::service::{from_wasm_entry, unpack_package};
        let repo = std::env::var("DOKUSHO_WASM_REPO").expect("DOKUSHO_WASM_REPO");
        let ids = std::env::var("DOKUSHO_WASM_SOURCES").expect("DOKUSHO_WASM_SOURCES");
        let get = |url: String| tauri::async_runtime::block_on(async move {
            let r = HTTP.get(&url).send().await.map_err(|e| e.to_string())?;
            r.bytes().await.map(|b| b.to_vec()).map_err(|e| e.to_string())
        });
        let index: Value = serde_json::from_slice(&get(repo.clone()).unwrap()).unwrap();
        let base = reqwest::Url::parse(&repo).unwrap();
        let mut passed = 0;
        let ids: Vec<&str> = ids.split(',').collect();
        for id in &ids {
            let run = || -> Result<String, String> {
                let entry = index["sources"].as_array().unwrap().iter().find(|s| s["id"] == *id).ok_or("not in repo")?;
                let m = from_wasm_entry(entry).ok_or("bad entry")?;
                let dir = std::env::temp_dir().join("dokusho-wasm-live").join(id);
                std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
                for (name, bytes) in unpack_package(&get(base.join(&m.file).unwrap().to_string())?)? {
                    std::fs::write(dir.join(name), bytes).map_err(|e| e.to_string())?;
                }
                let popular = call(&dir, "getPopular", &[json!(1)])?;
                popular["manga"].get(0).ok_or("popular is empty")?;
                // Some titles have no readable chapters (e.g. official-site only): use the first that does.
                let (first, chapters) = popular["manga"].as_array().unwrap().iter().take(5)
                    .find_map(|m| call(&dir, "getChapters", &[m["id"].clone()]).ok().filter(|c| c.get(0).is_some()).map(|c| (m.clone(), c)))
                    .ok_or("no chapters in the first 5 popular titles")?;
                let title = first["title"].as_str().unwrap_or_default().to_string();
                let query: String = title.split_whitespace().take(2).collect::<Vec<_>>().join(" ");
                let found = call(&dir, "search", &[json!(query), json!(1)])?["manga"].as_array().map_or(0, |a| a.len());
                call(&dir, "getLatest", &[json!(1)])?;
                let details = call(&dir, "getDetails", &[first["id"].clone()])?;
                let ch = chapters.get(0).ok_or("no chapters")?.clone();
                let pages = call(&dir, "getPages", &[ch["id"].clone(), first["id"].clone()])?;
                let page = pages[0].as_str().ok_or("no pages")?;
                let (status, ctype, bytes) = load_image(&dir, page, m.referer.as_deref())?;
                if status >= 400 {
                    return Err(format!("image HTTP {status} ({page})"));
                }
                image::guess_format(&bytes).map_err(|_| format!("page is not an image ({ctype}, {} bytes)", bytes.len()))?;
                Ok(format!(
                    "{title:?} (status {}, mode {}) · search {query:?}: {found} · {} chapters · {} pages · image {ctype}",
                    details["status"], details["readingMode"], chapters.as_array().map_or(0, |a| a.len()), pages.as_array().map_or(0, |a| a.len())
                ))
            };
            match run() {
                Ok(msg) => { passed += 1; println!("PASS {id}: {msg}") }
                Err(e) => println!("FAIL {id}: {}", e.chars().take(300).collect::<String>()),
            }
        }
        println!("{passed}/{} passed", ids.len());
        assert!(passed > 0);
    }

    #[test]
    fn picks_listing_by_name() {
        let l = |id: &str, name: &str| Listing { id: id.into(), name: name.into(), kind: 0 };
        let all = vec![l("a", "Popular"), l("b", "Recently Added")];
        assert_eq!(pick(&all, &["latest", "recent"]).unwrap().id, "b");
        assert!(pick(&all, &["trending"]).is_none());
    }
}
