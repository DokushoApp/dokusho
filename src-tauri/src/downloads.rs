// src-tauri/src/downloads.rs
// Chapters saved for offline reading, in <app data>/downloads/<source>/<series>/<chapter>/001.jpg …
// Meant to go unnoticed: one worker, one chapter at a time, four pages in flight, each page written to disk as it
// arrives (at most four images in memory). A chapter
// downloads into "<chapter>.part" and is renamed when whole; done.json inside marks it complete. The queue is
// saved (queue.json), so downloads carry on after a restart. Progress goes to the webview as "download" events.
use std::collections::VecDeque;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

use futures_util::StreamExt;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tauri::{AppHandle, Emitter, Manager};

use crate::extensions::{image_proxy, service};
use crate::image_cache;

const PAGES_AT_ONCE: usize = 4;
const EVENT_GAP: Duration = Duration::from_millis(400);

#[derive(Clone, Serialize, Deserialize)]
pub struct Job {
    /// {id, source_id, title, cover}
    pub manga: Value,
    /// {id, number, volume, title}
    pub chapter: Value,
}

impl Job {
    fn ids(&self) -> Option<(String, String, String)> {
        let s = |v: &Value| v.as_str().map(str::to_string).or_else(|| v.as_i64().map(|n| n.to_string()));
        Some((s(&self.manga["source_id"])?, s(&self.manga["id"])?, s(&self.chapter["id"])?))
    }
}

struct State {
    app: AppHandle,
    root: PathBuf,
    queue: Mutex<VecDeque<Job>>,
    running: AtomicBool,
    cancel: AtomicBool,
    /// Pause all: the chapter downloading stops after its current pages (its pages are kept) and the queue waits.
    paused: AtomicBool,
    /// Bytes downloads may take (0 = no limit). Past it, new chapters wait; nothing is deleted.
    limit: AtomicU64,
}

static STATE: OnceLock<State> = OnceLock::new();

/// An id as one safe folder name: letters, digits, - and _ stay; every other byte becomes ~xx (so no "/" or
/// ".."). Long names keep a readable start plus a hash.
pub fn folder(id: &str) -> String {
    let mut out = String::new();
    for b in id.bytes() {
        if b.is_ascii_alphanumeric() || b == b'-' || b == b'_' {
            out.push(b as char);
        } else {
            out.push_str(&format!("~{b:02x}"));
        }
    }
    if out.len() > 100 {
        use std::hash::{Hash, Hasher};
        let mut h = std::collections::hash_map::DefaultHasher::new();
        id.hash(&mut h);
        out = format!("{}-{:016x}", &out[..60], h.finish()); // ASCII only, so any cut is a char boundary
    }
    if out.is_empty() { "_".into() } else { out }
}

fn chapter_dir(root: &Path, source: &str, manga: &str, chapter: &str) -> PathBuf {
    root.join(folder(source)).join(folder(manga)).join(folder(chapter))
}

pub fn init(app: &AppHandle) -> Result<(), String> {
    let root = app.path().app_data_dir().map_err(|e| e.to_string())?.join("downloads");
    let _ = fs::create_dir_all(&root);
    let saved: VecDeque<Job> = fs::read_to_string(root.join("queue.json")).ok()
        .and_then(|t| serde_json::from_str(&t).ok()).unwrap_or_default();
    let resume = !saved.is_empty();
    let _ = STATE.set(State { app: app.clone(), root, queue: Mutex::new(saved), running: AtomicBool::new(false), cancel: AtomicBool::new(false), paused: AtomicBool::new(false), limit: AtomicU64::new(0) });
    if resume {
        start();
    }
    Ok(())
}

fn state() -> Result<&'static State, String> {
    STATE.get().ok_or_else(|| "downloads aren't ready".into())
}

fn save_queue(s: &State, queue: &VecDeque<Job>) {
    let _ = fs::write(s.root.join("queue.json"), serde_json::to_string(queue).unwrap_or_default());
}

fn emit(s: &State, job: &Job, status: &str, done: usize, total: usize, error: Option<String>) {
    emit_with(s, job, json!({"status": status, "done": done, "total": total, "error": error}));
}

fn emit_with(s: &State, job: &Job, mut e: Value) {
    e["source_id"] = job.manga["source_id"].clone();
    e["manga_id"] = job.manga["id"].clone();
    e["chapter_id"] = job.chapter["id"].clone();
    e["manga"] = job.manga.clone(); // titles and covers, so the queue can be listed without asking again
    e["chapter"] = job.chapter.clone();
    let _ = s.app.emit("download", e);
}

/// Bytes under `dir`, every level.
fn size_of(dir: &Path) -> u64 {
    fs::read_dir(dir).into_iter().flatten().flatten()
        .filter_map(|e| e.metadata().ok().map(|m| if m.is_dir() { size_of(&e.path()) } else { m.len() }))
        .sum()
}

fn full(s: &State) -> bool {
    let limit = s.limit.load(Ordering::SeqCst);
    limit > 0 && size_of(&s.root) >= limit
}

/// Start the worker unless it's running.
fn start() {
    let Ok(s) = state() else { return };
    if s.running.swap(true, Ordering::SeqCst) {
        return;
    }
    tauri::async_runtime::spawn(async move {
        let mut stopped = false; // paused or out of room: wait for download_pause / download_set_limit to start again
        loop {
            let job = s.queue.lock().unwrap_or_else(|e| e.into_inner()).front().cloned();
            let Some(job) = job else { break };
            if s.paused.load(Ordering::SeqCst) {
                stopped = true;
                break;
            }
            if full(s) {
                emit(s, &job, "waiting", 0, 0, Some("The download limit is reached".into()));
                stopped = true;
                break;
            }
            s.cancel.store(false, Ordering::SeqCst);
            let result = download(s, &job).await;
            if matches!(&result, Err(e) if e == "paused") {
                emit(s, &job, "queued", 0, 0, None);
                stopped = true;
                break;
            }
            let mut queue = s.queue.lock().unwrap_or_else(|e| e.into_inner());
            // The front may already be gone (cancelled); only drop it if it's still this job.
            if queue.front().and_then(Job::ids) == job.ids() {
                queue.pop_front();
            }
            save_queue(s, &queue);
            drop(queue);
            match result {
                Ok(total) => {
                    let bytes = job.ids().map(|(a, b, c)| size_of(&chapter_dir(&s.root, &a, &b, &c))).unwrap_or(0);
                    emit_with(s, &job, json!({"status": "done", "done": total, "total": total, "bytes": bytes}));
                }
                Err(e) if e == "cancelled" => emit(s, &job, "cancelled", 0, 0, None),
                Err(e) => emit(s, &job, "failed", 0, 0, Some(e)),
            }
        }
        s.running.store(false, Ordering::SeqCst);
        // A job queued between the last check and the flag going down would otherwise wait for the next add.
        if !stopped && !s.queue.lock().unwrap_or_else(|e| e.into_inner()).is_empty() {
            start();
        }
    });
}

fn extension(content_type: &str) -> &'static str {
    match content_type {
        t if t.contains("png") => "png",
        t if t.contains("webp") => "webp",
        t if t.contains("gif") => "gif",
        t if t.contains("avif") => "avif",
        _ => "jpg",
    }
}

/// One chapter: its page list from the source, then each page to disk. Returns the page count.
async fn download(s: &State, job: &Job) -> Result<usize, String> {
    let (source, manga, chapter) = job.ids().ok_or("a download needs source, series and chapter ids")?;
    let dir = chapter_dir(&s.root, &source, &manga, &chapter);
    if dir.join("done.json").exists() {
        return Ok(0);
    }
    let urls: Vec<String> = serde_json::from_value(
        service::source_call(s.app.clone(), source.clone(), "getPages".into(), vec![json!(chapter), json!(manga)]).await?,
    ).map_err(|_| "the source sent no page list".to_string())?;
    if urls.is_empty() {
        return Err("the chapter has no pages".into());
    }
    let part = dir.with_extension("part");
    fs::create_dir_all(&part).map_err(|e| e.to_string())?;
    let extensions_dir = service::extensions_dir(&s.app)?;
    let total = urls.len();
    let mut names = vec![String::new(); total];
    let mut last_event = Instant::now() - EVENT_GAP;
    emit(s, job, "running", 0, total, None);

    // A sliding window: a new page starts as soon as one lands (a batch waited for its slowest page).
    // Owned, not borrowed: a stream of futures borrowing locals trips the spawn's Send check.
    let (part_dir, ext_dir, src) = (part.clone(), extensions_dir.clone(), source.clone());
    let fetches = urls.into_iter().enumerate().map(move |(n, url)| {
        let (part, extensions_dir, source) = (part_dir.clone(), ext_dir.clone(), src.clone());
        async move {
            // A page already written by an earlier, interrupted run is kept.
            if let Some(name) = fs::read_dir(&part).ok().into_iter().flatten().flatten()
                .map(|e| e.file_name().to_string_lossy().into_owned())
                .find(|f| f.starts_with(&format!("{:03}.", n + 1)) && !f.ends_with(".tmp")) {
                return Ok::<_, String>((n, name));
            }
            let (status, content_type, bytes) = image_proxy::load(&extensions_dir, &source, &url, false).await.map_err(|(_, e)| e)?;
            if status != 200 {
                return Err(format!("page {} answered HTTP {status}", n + 1));
            }
            let (content_type, bytes) = tauri::async_runtime::spawn_blocking(move || image_cache::shrink(&content_type, bytes))
                .await.map_err(|e| e.to_string())?;
            let name = format!("{:03}.{}", n + 1, extension(&content_type));
            let tmp = part.join(format!("{name}.tmp"));
            fs::write(&tmp, &bytes).map_err(|e| e.to_string())?;
            fs::rename(&tmp, part.join(&name)).map_err(|e| e.to_string())?;
            Ok((n, name))
        }
    });
    let mut pages = futures_util::stream::iter(fetches).buffer_unordered(PAGES_AT_ONCE);
    let mut done = 0;
    while let Some(result) = pages.next().await {
        if s.paused.load(Ordering::SeqCst) {
            return Err("paused".into()); // pages written so far stay in .part for the next run
        }
        if s.cancel.load(Ordering::SeqCst) {
            drop(pages);
            let _ = fs::remove_dir_all(&part);
            return Err("cancelled".into());
        }
        let (n, name) = result?;
        names[n] = name;
        done += 1;
        if last_event.elapsed() >= EVENT_GAP {
            emit(s, job, "running", done, total, None);
            last_event = Instant::now();
        }
    }

    let record = json!({"pages": names, "manga": job.manga, "chapter": job.chapter, "at": chrono::Utc::now().timestamp()});
    fs::write(part.join("done.json"), record.to_string()).map_err(|e| e.to_string())?;
    let _ = fs::remove_dir_all(&dir);
    fs::rename(&part, &dir).map_err(|e| e.to_string())?;
    Ok(total)
}

/// Queue chapters (already downloaded or queued ones are skipped).
#[tauri::command]
pub async fn download_add(jobs: Vec<Job>) -> Result<(), String> {
    let s = state()?;
    {
        let mut queue = s.queue.lock().unwrap_or_else(|e| e.into_inner());
        for job in jobs {
            let Some((source, manga, chapter)) = job.ids() else { continue };
            if queue.iter().any(|j| j.ids() == job.ids()) || chapter_dir(&s.root, &source, &manga, &chapter).join("done.json").exists() {
                continue;
            }
            emit(s, &job, "queued", 0, 0, None);
            queue.push_back(job);
        }
        save_queue(s, &queue);
    }
    start();
    Ok(())
}

/// Take a chapter out of the queue (the one downloading stops after its current pages).
#[tauri::command]
pub async fn download_cancel(source_id: String, manga_id: String, chapter_id: String) -> Result<(), String> {
    let s = state()?;
    let ids = Some((source_id, manga_id, chapter_id));
    let mut queue = s.queue.lock().unwrap_or_else(|e| e.into_inner());
    if queue.front().and_then(Job::ids) == ids && s.running.load(Ordering::SeqCst) {
        s.cancel.store(true, Ordering::SeqCst); // the worker removes it and reports "cancelled"
        return Ok(());
    }
    if let Some(i) = queue.iter().position(|j| j.ids() == ids) {
        let job = queue.remove(i).unwrap();
        save_queue(s, &queue);
        emit(s, &job, "cancelled", 0, 0, None);
    }
    Ok(())
}

/// Delete a downloaded chapter.
#[tauri::command]
pub async fn download_remove(source_id: String, manga_id: String, chapter_id: String) -> Result<(), String> {
    let s = state()?;
    let dir = chapter_dir(&s.root, &source_id, &manga_id, &chapter_id);
    if dir.exists() {
        fs::remove_dir_all(&dir).map_err(|e| e.to_string())?;
    }
    // Leave no empty series/source folders behind.
    for parent in dir.ancestors().skip(1).take(2) {
        let _ = fs::remove_dir(parent);
    }
    Ok(())
}

/// Pause or resume the whole queue.
#[tauri::command]
pub async fn download_pause(paused: bool) -> Result<(), String> {
    state()?.paused.store(paused, Ordering::SeqCst);
    if !paused {
        start();
    }
    Ok(())
}

/// Set the download limit in bytes (0 = none); a waiting queue starts again if it now fits.
#[tauri::command]
pub async fn download_set_limit(bytes: u64) -> Result<(), String> {
    state()?.limit.store(bytes, Ordering::SeqCst);
    start();
    Ok(())
}

/// Delete every downloaded chapter (the queue and a chapter in progress stay). Returns the bytes freed.
#[tauri::command]
pub async fn download_remove_all() -> Result<u64, String> {
    let root = state()?.root.clone();
    tauri::async_runtime::spawn_blocking(move || remove_done(&root)).await.map_err(|e| e.to_string())
}

fn remove_done(root: &Path) -> u64 {
    let mut freed = 0;
    for source in fs::read_dir(root).into_iter().flatten().flatten().filter(|e| e.path().is_dir()) {
        for manga in fs::read_dir(source.path()).into_iter().flatten().flatten() {
            for chapter in fs::read_dir(manga.path()).into_iter().flatten().flatten() {
                if chapter.path().join("done.json").exists() {
                    let size = size_of(&chapter.path());
                    if fs::remove_dir_all(chapter.path()).is_ok() {
                        freed += size;
                    }
                }
            }
            let _ = fs::remove_dir(manga.path()); // only when empty
        }
        let _ = fs::remove_dir(source.path());
    }
    freed
}

/// Every downloaded chapter: {source_id, manga_id, chapter_id, pages (count), bytes, manga, chapter, at}; and the queue.
#[tauri::command]
pub async fn downloads_list() -> Result<Value, String> {
    let s = state()?;
    let root = s.root.clone();
    let done = tauri::async_runtime::spawn_blocking(move || {
        let mut out = vec![];
        for source in fs::read_dir(&root).into_iter().flatten().flatten() {
            for manga in fs::read_dir(source.path()).into_iter().flatten().flatten() {
                for chapter in fs::read_dir(manga.path()).into_iter().flatten().flatten() {
                    let Ok(text) = fs::read_to_string(chapter.path().join("done.json")) else { continue };
                    let Ok(record) = serde_json::from_str::<Value>(&text) else { continue };
                    let bytes: u64 = fs::read_dir(chapter.path()).into_iter().flatten().flatten()
                        .filter_map(|f| f.metadata().ok().map(|m| m.len())).sum();
                    out.push(json!({
                        "source_id": record["manga"]["source_id"], "manga_id": record["manga"]["id"], "chapter_id": record["chapter"]["id"],
                        "pages": record["pages"].as_array().map(Vec::len).unwrap_or(0), "bytes": bytes,
                        "manga": record["manga"], "chapter": record["chapter"], "at": record["at"],
                    }));
                }
            }
        }
        out
    }).await.map_err(|e| e.to_string())?;
    let queue: Vec<Job> = s.queue.lock().unwrap_or_else(|e| e.into_inner()).iter().cloned().collect();
    Ok(json!({"done": done, "queue": queue, "paused": s.paused.load(Ordering::SeqCst)}))
}

/// A downloaded chapter's page files (absolute paths, in order), or null when it isn't downloaded.
#[tauri::command]
pub async fn download_pages(source_id: String, manga_id: String, chapter_id: String) -> Result<Option<Vec<String>>, String> {
    let s = state()?;
    let dir = chapter_dir(&s.root, &source_id, &manga_id, &chapter_id);
    let Ok(text) = fs::read_to_string(dir.join("done.json")) else { return Ok(None) };
    let record: Value = serde_json::from_str(&text).map_err(|e| e.to_string())?;
    let pages = record["pages"].as_array().ok_or("damaged download")?.iter()
        .filter_map(Value::as_str)
        .filter(|n| !n.contains('/') && !n.contains('\\') && !n.starts_with('.'))
        .map(|n| dir.join(n).to_string_lossy().into_owned())
        .collect();
    Ok(Some(pages))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn folder_names_are_safe() {
        assert_eq!(folder("abc-1_2"), "abc-1_2");
        assert_eq!(folder(".."), "~2e~2e");
        assert_eq!(folder("a/b"), "a~2fb");
        assert_eq!(folder(""), "_");
        let long = folder(&"https://example.com/manga/".repeat(10));
        assert!(long.len() <= 80 && !long.contains('/'));
        assert_ne!(folder(&"x".repeat(200)), folder(&format!("{}y", "x".repeat(199))));
    }

    #[test]
    fn remove_done_keeps_parts_and_queue() {
        let root = std::env::temp_dir().join(format!("dokusho-dl-{}", nanoid::nanoid!()));
        let done = chapter_dir(&root, "src", "m1", "c1");
        let part = chapter_dir(&root, "src", "m1", "c2").with_extension("part");
        fs::create_dir_all(&done).unwrap();
        fs::create_dir_all(&part).unwrap();
        fs::write(done.join("done.json"), "{}").unwrap();
        fs::write(done.join("001.jpg"), [0u8; 100]).unwrap();
        fs::write(part.join("001.jpg"), [0u8; 50]).unwrap();
        fs::write(root.join("queue.json"), "[]").unwrap();
        assert_eq!(size_of(&root), 2 + 100 + 50 + 2);
        assert_eq!(remove_done(&root), 102);
        assert!(!done.exists() && part.join("001.jpg").exists() && root.join("queue.json").exists());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn extensions_from_content_type() {
        assert_eq!(extension("image/png"), "png");
        assert_eq!(extension("image/webp"), "webp");
        assert_eq!(extension("application/octet-stream"), "jpg");
    }
}
