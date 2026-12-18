// dokusho.db in the app data folder: one row per saved document (library, history, reads, settings, explore),
// every series a source has shown (`series`), and what the user opened or searched (`events`), for Explore.
// History: one row per reading session (`sessions`, the summary as JSON) and what happened in it (`reading_events`).
// The first read of a document imports the old JSON file of the same name; the file is kept as a backup.
use rusqlite::{params, Connection, OptionalExtension};
use std::{fs, path::{Path, PathBuf}, sync::Mutex};
use tauri::{AppHandle, Manager, State};

const DOCUMENTS: [&str; 6] = ["library.json", "history.json", "reads.json", "settings.json", "explore.json", "tracking.json"];

pub struct Db { conn: Mutex<Connection>, dir: PathBuf }

pub fn init(app: &AppHandle) -> Result<(), String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let conn = open(&dir).map_err(|e| e.to_string())?;
    app.manage(Db { conn: Mutex::new(conn), dir });
    Ok(())
}

fn open(dir: &Path) -> rusqlite::Result<Connection> {
    let _ = fs::create_dir_all(dir);
    let conn = Connection::open(dir.join("dokusho.db"))?;
    conn.pragma_update(None, "journal_mode", "WAL")?;
    let had_sessions: bool = conn.query_row("SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'sessions'", [], |r| r.get::<_, i64>(0))? > 0;
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS documents (name TEXT PRIMARY KEY, json TEXT NOT NULL, updated_at INTEGER NOT NULL);
         CREATE TABLE IF NOT EXISTS series (source_id TEXT NOT NULL, id TEXT NOT NULL, json TEXT NOT NULL, PRIMARY KEY (source_id, id));
         CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, kind TEXT NOT NULL, source_id TEXT, series_id TEXT, value TEXT);
         CREATE INDEX IF NOT EXISTS events_kind ON events (kind, source_id, series_id);
         CREATE TABLE IF NOT EXISTS sessions (id INTEGER PRIMARY KEY, source_id TEXT NOT NULL, series_id TEXT NOT NULL, started INTEGER NOT NULL, ended INTEGER NOT NULL, json TEXT NOT NULL);
         CREATE TABLE IF NOT EXISTS reading_events (id INTEGER PRIMARY KEY, session_id INTEGER NOT NULL, at INTEGER NOT NULL, kind TEXT NOT NULL, value TEXT);
         CREATE INDEX IF NOT EXISTS reading_events_session ON reading_events (session_id);",
    )?;
    if !had_sessions {
        // Once, when History moves to sessions: the old per-chapter history becomes sessions. A failure only loses that.
        if let Err(e) = import_history(&conn, dir) { eprintln!("history import: {e}") }
    }
    // A year of events is plenty for taste; older ones only cost space.
    conn.execute("DELETE FROM events WHERE at < ?1", [chrono::Utc::now().timestamp() - 365 * 86400])?;
    prune_series(&conn, SERIES_KEPT)?;
    Ok(conn)
}

/// The series cache goes to the webview whole at start (~300 bytes a row), so it keeps only the most recently
/// updated rows: INSERT OR REPLACE gives an updated row a new, highest rowid. 10,000 rows ≈ 3 MB.
const SERIES_KEPT: usize = 10_000;

fn prune_series(conn: &Connection, keep: usize) -> rusqlite::Result<usize> {
    conn.execute("DELETE FROM series WHERE rowid <= (SELECT rowid FROM series ORDER BY rowid DESC LIMIT 1 OFFSET ?1)", [keep as i64])
}

fn check(name: &str) -> Result<(), String> {
    if DOCUMENTS.contains(&name) { Ok(()) } else { Err(format!("unknown document {name}")) }
}

/// The document's JSON, imported from `<dir>/<name>` on first read. A file that won't parse moves to `<name>.bak`.
fn read(conn: &Connection, dir: &Path, name: &str) -> Result<Option<String>, String> {
    check(name)?;
    let stored: Option<String> = conn
        .query_row("SELECT json FROM documents WHERE name = ?1", [name], |r| r.get(0))
        .optional().map_err(|e| e.to_string())?;
    if stored.is_some() { return Ok(stored) }
    let file = dir.join(name);
    let Ok(text) = fs::read_to_string(&file) else { return Ok(None) };
    if serde_json::from_str::<serde_json::Value>(&text).is_err() {
        eprintln!("{name} is damaged; it was kept as {name}.bak");
        let _ = fs::rename(&file, dir.join(format!("{name}.bak")));
        return Ok(None);
    }
    write(conn, name, &text)?;
    Ok(Some(text))
}

fn write(conn: &Connection, name: &str, json: &str) -> Result<(), String> {
    check(name)?;
    serde_json::from_str::<serde_json::Value>(json).map_err(|e| format!("{name}: not JSON ({e})"))?;
    conn.execute(
        "INSERT INTO documents (name, json, updated_at) VALUES (?1, ?2, ?3)
         ON CONFLICT(name) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at",
        params![name, json, chrono::Utc::now().timestamp()],
    ).map_err(|e| e.to_string())?;
    Ok(())
}

/// Cache series as the webview merged them (it keeps the newest facts); each item needs `source_id` and `id`.
fn put_series(conn: &mut Connection, items: &[serde_json::Value]) -> Result<(), String> {
    let tx = conn.transaction().map_err(|e| e.to_string())?;
    for item in items {
        let (Some(source), Some(id)) = (item["source_id"].as_str(), item["id"].as_str()) else { continue };
        tx.execute("INSERT OR REPLACE INTO series (source_id, id, json) VALUES (?1, ?2, ?3)", params![source, id, item.to_string()])
            .map_err(|e| e.to_string())?;
    }
    tx.commit().map_err(|e| e.to_string())
}

fn all_series(conn: &Connection) -> Result<Vec<serde_json::Value>, String> {
    let mut stmt = conn.prepare("SELECT json FROM series").map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], |r| r.get::<_, String>(0)).map_err(|e| e.to_string())?;
    Ok(rows.filter_map(|r| r.ok().and_then(|t| serde_json::from_str(&t).ok())).collect())
}

fn add_event(conn: &Connection, kind: &str, source_id: Option<&str>, series_id: Option<&str>, value: Option<&str>) -> Result<(), String> {
    conn.execute("INSERT INTO events (at, kind, source_id, series_id, value) VALUES (?1, ?2, ?3, ?4, ?5)",
        params![chrono::Utc::now().timestamp(), kind, source_id, series_id, value]).map_err(|e| e.to_string())?;
    Ok(())
}

/// Per series: how often each kind of event happened and when last (seconds), e.g. opened 4 times.
fn event_counts(conn: &Connection) -> Result<Vec<serde_json::Value>, String> {
    let mut stmt = conn.prepare(
        "SELECT kind, source_id, series_id, COUNT(*), MAX(at) FROM events WHERE series_id IS NOT NULL GROUP BY kind, source_id, series_id",
    ).map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], |r| Ok(serde_json::json!({
        "kind": r.get::<_, String>(0)?, "source_id": r.get::<_, Option<String>>(1)?, "series_id": r.get::<_, String>(2)?,
        "count": r.get::<_, i64>(3)?, "last": r.get::<_, i64>(4)?,
    }))).map_err(|e| e.to_string())?;
    Ok(rows.filter_map(Result::ok).collect())
}

/// Saves a reading session (lib/sessions.js shape; times in ms) and returns its id: a new row when it has none.
fn put_session(conn: &Connection, session: &serde_json::Value) -> Result<i64, String> {
    let text = |k: &str| session[k].as_str().ok_or(format!("session without {k}"));
    let time = |k: &str| session[k].as_i64().ok_or(format!("session without {k}"));
    let (source, series, started, ended) = (text("source_id")?, text("series_id")?, time("started")?, time("ended")?);
    let json = session.to_string();
    match session["id"].as_i64() {
        Some(id) => {
            conn.execute("UPDATE sessions SET source_id = ?2, series_id = ?3, started = ?4, ended = ?5, json = ?6 WHERE id = ?1",
                params![id, source, series, started, ended, json]).map_err(|e| e.to_string())?;
            Ok(id)
        }
        None => {
            conn.execute("INSERT INTO sessions (source_id, series_id, started, ended, json) VALUES (?1, ?2, ?3, ?4, ?5)",
                params![source, series, started, ended, json]).map_err(|e| e.to_string())?;
            Ok(conn.last_insert_rowid())
        }
    }
}

/// The old history (one entry per chapter, newest first) as sessions: a run of entries for one series is one session.
fn import_history(conn: &Connection, dir: &Path) -> Result<(), String> {
    let Some(text) = read(conn, dir, "history.json")? else { return Ok(()) };
    let entries: Vec<serde_json::Value> = serde_json::from_str(&text).map_err(|e| e.to_string())?;
    let key = |e: &serde_json::Value| (e["manga"]["source_id"].to_string(), e["manga"]["id"].to_string());
    let ms = |e: &serde_json::Value| e["at"].as_str().and_then(|t| chrono::DateTime::parse_from_rfc3339(t).ok()).map(|t| t.timestamp_millis());
    let mut runs: Vec<Vec<&serde_json::Value>> = vec![];
    for e in entries.iter().rev().filter(|e| ms(e).is_some() && e["manga"]["id"] != serde_json::Value::Null) {
        match runs.last_mut() {
            Some(run) if key(run[0]) == key(e) => run.push(e),
            _ => runs.push(vec![e]),
        }
    }
    for run in runs {
        let (first, last) = (run[0], run[run.len() - 1]);
        let id = |v: &serde_json::Value| v.as_str().map(String::from).unwrap_or_else(|| if v.is_null() { "local".into() } else { v.to_string() });
        put_session(conn, &serde_json::json!({
            "source_id": id(&first["manga"]["source_id"]), "series_id": id(&first["manga"]["id"]), "manga": first["manga"],
            "started": ms(first), "ended": ms(last), "active_ms": null, "break_ms": null, "imported": true,
            "chapters": run.iter().map(|e| e["chapter"].clone()).collect::<Vec<_>>(),
            "last": {"id": last["chapter"]["id"], "page": last["chapter"]["page"]},
        }))?;
    }
    Ok(())
}

/// Every session, the last one first, each with its id.
fn all_sessions(conn: &Connection) -> Result<Vec<serde_json::Value>, String> {
    let mut stmt = conn.prepare("SELECT id, json FROM sessions ORDER BY ended DESC").map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], |r| Ok((r.get::<_, i64>(0)?, r.get::<_, String>(1)?))).map_err(|e| e.to_string())?;
    Ok(rows.filter_map(|r| {
        let (id, text) = r.ok()?;
        let mut v: serde_json::Value = serde_json::from_str(&text).ok()?;
        v["id"] = id.into();
        Some(v)
    }).collect())
}

/// Events: [{at (ms), kind, value}], kept for later reading stats.
fn add_session_events(conn: &mut Connection, session_id: i64, events: &[serde_json::Value]) -> Result<(), String> {
    let tx = conn.transaction().map_err(|e| e.to_string())?;
    for e in events {
        let (Some(at), Some(kind)) = (e["at"].as_i64(), e["kind"].as_str()) else { continue };
        let value = if e["value"].is_null() { None } else { Some(e["value"].to_string()) };
        tx.execute("INSERT INTO reading_events (session_id, at, kind, value) VALUES (?1, ?2, ?3, ?4)", params![session_id, at, kind, value])
            .map_err(|e| e.to_string())?;
    }
    tx.commit().map_err(|e| e.to_string())
}

/// Removes sessions and their events together.
fn remove_sessions(conn: &mut Connection, ids: &[i64]) -> Result<(), String> {
    let tx = conn.transaction().map_err(|e| e.to_string())?;
    for id in ids {
        tx.execute("DELETE FROM reading_events WHERE session_id = ?1", [id]).map_err(|e| e.to_string())?;
        tx.execute("DELETE FROM sessions WHERE id = ?1", [id]).map_err(|e| e.to_string())?;
    }
    tx.commit().map_err(|e| e.to_string())
}

fn lock(db: &Db) -> std::sync::MutexGuard<'_, Connection> { db.conn.lock().unwrap_or_else(|e| e.into_inner()) }

#[tauri::command]
pub async fn series_put(db: State<'_, Db>, items: Vec<serde_json::Value>) -> Result<(), String> { put_series(&mut lock(&db), &items) }

#[tauri::command]
pub async fn series_all(db: State<'_, Db>) -> Result<Vec<serde_json::Value>, String> { all_series(&lock(&db)) }

#[tauri::command]
pub async fn event_add(db: State<'_, Db>, kind: String, source_id: Option<String>, series_id: Option<String>, value: Option<String>) -> Result<(), String> {
    add_event(&lock(&db), &kind, source_id.as_deref(), series_id.as_deref(), value.as_deref())
}

#[tauri::command]
pub async fn events_by_series(db: State<'_, Db>) -> Result<Vec<serde_json::Value>, String> { event_counts(&lock(&db)) }

#[tauri::command]
pub async fn session_put(db: State<'_, Db>, session: serde_json::Value) -> Result<i64, String> { put_session(&lock(&db), &session) }

#[tauri::command]
pub async fn sessions_all(db: State<'_, Db>) -> Result<Vec<serde_json::Value>, String> { all_sessions(&lock(&db)) }

#[tauri::command]
pub async fn session_events_add(db: State<'_, Db>, session_id: i64, events: Vec<serde_json::Value>) -> Result<(), String> {
    add_session_events(&mut lock(&db), session_id, &events)
}

#[tauri::command]
pub async fn sessions_remove(db: State<'_, Db>, ids: Vec<i64>) -> Result<(), String> { remove_sessions(&mut lock(&db), &ids) }

#[tauri::command]
pub async fn store_read(db: State<'_, Db>, name: String) -> Result<Option<String>, String> {
    read(&lock(&db), &db.dir, &name)
}

#[tauri::command]
pub async fn store_write(db: State<'_, Db>, name: String, json: String) -> Result<(), String> {
    write(&lock(&db), &name, &json)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir() -> PathBuf {
        let dir = std::env::temp_dir().join(format!("dokusho-db-{}", nanoid::nanoid!()));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn imports_json_once_and_keeps_the_file() {
        let dir = temp_dir();
        fs::write(dir.join("library.json"), r#"{"manga":[{"id":"a"}]}"#).unwrap();
        let conn = open(&dir).unwrap();
        assert_eq!(read(&conn, &dir, "library.json").unwrap().as_deref(), Some(r#"{"manga":[{"id":"a"}]}"#));
        assert!(dir.join("library.json").exists());
        // later reads come from the database, not the file
        fs::write(dir.join("library.json"), r#"{"manga":[]}"#).unwrap();
        assert_eq!(read(&conn, &dir, "library.json").unwrap().as_deref(), Some(r#"{"manga":[{"id":"a"}]}"#));
        write(&conn, "library.json", r#"{"manga":[{"id":"b"}]}"#).unwrap();
        drop(conn);
        let conn = open(&dir).unwrap();
        assert_eq!(read(&conn, &dir, "library.json").unwrap().as_deref(), Some(r#"{"manga":[{"id":"b"}]}"#));
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn missing_damaged_and_unknown() {
        let dir = temp_dir();
        let conn = open(&dir).unwrap();
        assert_eq!(read(&conn, &dir, "history.json").unwrap(), None);
        fs::write(dir.join("settings.json"), "{broken").unwrap();
        assert_eq!(read(&conn, &dir, "settings.json").unwrap(), None);
        assert!(dir.join("settings.json.bak").exists());
        assert!(read(&conn, &dir, "../secret.json").is_err());
        assert!(write(&conn, "reads.json", "not json").is_err());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn series_and_events() {
        let dir = temp_dir();
        let mut conn = open(&dir).unwrap();
        let a = serde_json::json!({"source_id": "md", "id": "1", "title": "A"});
        put_series(&mut conn, &[a, serde_json::json!({"title": "no key"})]).unwrap();
        put_series(&mut conn, &[serde_json::json!({"source_id": "md", "id": "1", "title": "A", "tags": ["Romance"]})]).unwrap();
        assert_eq!(all_series(&conn).unwrap(), vec![serde_json::json!({"source_id": "md", "id": "1", "title": "A", "tags": ["Romance"]})]);
        add_event(&conn, "opened", Some("md"), Some("1"), None).unwrap();
        add_event(&conn, "opened", Some("md"), Some("1"), None).unwrap();
        add_event(&conn, "screen", None, None, Some("/browse")).unwrap();
        let counts = event_counts(&conn).unwrap();
        assert_eq!(counts.len(), 1);
        assert_eq!(counts[0]["count"], 2);
        // pruning keeps the most recently updated rows
        put_series(&mut conn, &(2..5).map(|i| serde_json::json!({"source_id": "md", "id": i.to_string()})).collect::<Vec<_>>()).unwrap();
        put_series(&mut conn, &[serde_json::json!({"source_id": "md", "id": "1"})]).unwrap();
        assert_eq!(prune_series(&conn, 2).unwrap(), 2);
        let ids: Vec<String> = all_series(&conn).unwrap().iter().map(|s| s["id"].as_str().unwrap().to_string()).collect();
        assert_eq!(ids.len(), 2);
        assert!(ids.contains(&"1".to_string()) && ids.contains(&"4".to_string()));
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn old_history_becomes_sessions_once() {
        let dir = temp_dir();
        let entry = |series: &str, ch: &str, at: &str| format!(r#"{{"manga":{{"id":"{series}","source_id":"md","title":"T{series}"}},"chapter":{{"id":"{ch}","page":2}},"at":"{at}"}}"#);
        // newest first: A ch3, A ch2, B ch1, A ch1 → sessions A(ch1), B(ch1), A(ch2, ch3)
        let history = format!("[{}]", [entry("a", "3", "2026-12-17T10:03:00Z"), entry("a", "2", "2026-12-17T10:02:00Z"),
            entry("b", "1", "2026-12-17T10:01:00Z"), entry("a", "1", "2026-12-17T10:00:00Z")].join(","));
        fs::create_dir_all(&dir).unwrap();
        fs::write(dir.join("history.json"), history).unwrap();
        let conn = open(&dir).unwrap();
        let all = all_sessions(&conn).unwrap();
        assert_eq!(all.len(), 3);
        assert_eq!(all[0]["series_id"], "a");
        assert_eq!(all[0]["chapters"].as_array().unwrap().len(), 2);
        assert_eq!(all[0]["last"]["id"], "3");
        drop(conn);
        assert_eq!(all_sessions(&open(&dir).unwrap()).unwrap().len(), 3); // not again
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn sessions_and_their_events() {
        let dir = temp_dir();
        let mut conn = open(&dir).unwrap();
        let a = put_session(&conn, &serde_json::json!({"source_id": "md", "series_id": "1", "started": 1, "ended": 5})).unwrap();
        let b = put_session(&conn, &serde_json::json!({"source_id": "md", "series_id": "2", "started": 6, "ended": 9})).unwrap();
        assert!(put_session(&conn, &serde_json::json!({"source_id": "md", "started": 1, "ended": 2})).is_err());
        put_session(&conn, &serde_json::json!({"id": a, "source_id": "md", "series_id": "1", "started": 1, "ended": 20, "note": "x"})).unwrap();
        let all = all_sessions(&conn).unwrap();
        assert_eq!(all.iter().map(|s| s["id"].as_i64().unwrap()).collect::<Vec<_>>(), vec![a, b]); // last ended first
        assert_eq!(all[0]["note"], "x");
        add_session_events(&mut conn, a, &[serde_json::json!({"at": 2, "kind": "page", "value": {"page": 3}}), serde_json::json!({"kind": "bad"})]).unwrap();
        add_session_events(&mut conn, b, &[serde_json::json!({"at": 7, "kind": "reader_open"})]).unwrap();
        let count = |conn: &Connection, id: i64| conn.query_row("SELECT COUNT(*) FROM reading_events WHERE session_id = ?1", [id], |r| r.get::<_, i64>(0)).unwrap();
        assert_eq!((count(&conn, a), count(&conn, b)), (1, 1));
        remove_sessions(&mut conn, &[a]).unwrap();
        assert_eq!((count(&conn, a), count(&conn, b)), (0, 1));
        assert_eq!(all_sessions(&conn).unwrap().len(), 1);
        fs::remove_dir_all(dir).unwrap();
    }

    /// Timing, not a check: `cargo test --release --lib db::tests::timing -- --ignored --nocapture`.
    #[test]
    #[ignore]
    fn timing() {
        let dir = temp_dir();
        let mut conn = open(&dir).unwrap();
        let entry = |i: usize| format!(r#"{{"manga":{{"id":"{i}","source_id":"mangadex","title":"Some long series title {i}","cover":"https://uploads.mangadex.org/covers/abcdef/{i}.jpg"}},"chapter":{{"id":"c{i}","number":{i},"title":"Chapter"}},"at":"2026-12-17T10:00:00Z"}}"#);
        let history = format!("[{}]", (0..1000).map(entry).collect::<Vec<_>>().join(","));
        let t = std::time::Instant::now();
        for _ in 0..100 { write(&conn, "history.json", &history).unwrap(); }
        println!("history.json {} KB: {:?} per write", history.len() / 1024, t.elapsed() / 100);
        let item = |i: usize| serde_json::json!({"source_id": "db:anilist", "id": i.to_string(), "title": format!("Series {i}"),
            "cover": "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx128067-wnLBg6Cy1ncs.jpg",
            "tags": ["Action", "Adventure", "Fantasy", "Time Manipulation", "Male Protagonist", "Dungeon"], "authors": ["Someone"], "status": "ongoing", "year": 2020});
        for n in [5_000usize, 20_000, 50_000] {
            let items: Vec<_> = (0..n).map(item).collect();
            let t = std::time::Instant::now();
            put_series(&mut conn, &items).unwrap();
            let put = t.elapsed();
            let t = std::time::Instant::now();
            let all = all_series(&conn).unwrap();
            let bytes = serde_json::to_string(&all).unwrap().len();
            println!("series {n}: put {put:?}, read all {:?}, {} KB to the webview", t.elapsed(), bytes / 1024);
        }
        let t = std::time::Instant::now();
        put_series(&mut conn, &(0..30).map(item).collect::<Vec<_>>()).unwrap();
        println!("one Explore page (30 series): {:?}", t.elapsed());
        fs::remove_dir_all(dir).unwrap();
    }
}
