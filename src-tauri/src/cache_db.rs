// src-tauri/src/cache_db.rs
// Answers kept between launches (series pages, chapter lists, Explore lists): a redb key-value file
// (<app cache>/cache.redb), apart from dokusho.db so clearing it never touches the library. The webview's
// TanStack Query persister (src/lib/queryClient.js) reads and writes it; entries older than MAX_AGE go at startup.
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::{SystemTime, UNIX_EPOCH};

use redb::{CompactionMode, Database, Durability, ReadableDatabase, ReadableTable, TableDefinition};

// key → 8-byte written-at (ms, big endian) + value bytes
const TABLE: TableDefinition<&str, &[u8]> = TableDefinition::new("answers");
const MAX_AGE_MS: u64 = 7 * 86_400_000;
const MAX_VALUE: usize = 8 * 1024 * 1024;

static DB: OnceLock<Mutex<Database>> = OnceLock::new();
static PATH: OnceLock<PathBuf> = OnceLock::new();

fn now_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

fn open(path: &Path) -> Result<Database, String> {
    match Database::create(path) {
        Ok(db) => Ok(db),
        // A broken cache file is only cache: start a new one.
        Err(_) => {
            let _ = std::fs::remove_file(path);
            Database::create(path).map_err(|e| e.to_string())
        }
    }
}

/// Open (or create) the cache file and drop old entries in the background.
pub fn init(path: PathBuf) {
    if let Some(parent) = path.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    match open(&path) {
        Ok(db) => {
            let _ = PATH.set(path);
            if DB.set(Mutex::new(db)).is_ok() {
                std::thread::spawn(|| with_db(|db| trim(db, now_ms())));
            }
        }
        Err(e) => eprintln!("cache.redb: {e}"),
    }
}

fn with_db<T>(f: impl FnOnce(&mut Database) -> Result<T, String>) -> Result<T, String> {
    let db = DB.get().ok_or("cache not open")?;
    let mut db = db.lock().unwrap_or_else(|e| e.into_inner());
    f(&mut db)
}

fn get(db: &Database, key: &str) -> Result<Option<String>, String> {
    let tx = db.begin_read().map_err(|e| e.to_string())?;
    let table = match tx.open_table(TABLE) {
        Ok(t) => t,
        Err(redb::TableError::TableDoesNotExist(_)) => return Ok(None),
        Err(e) => return Err(e.to_string()),
    };
    let value = table.get(key).map_err(|e| e.to_string())?;
    Ok(value.and_then(|v| v.value().get(8..).map(|b| String::from_utf8_lossy(b).into_owned())))
}

fn put(db: &Database, key: &str, value: &str, at: u64) -> Result<(), String> {
    let mut tx = db.begin_write().map_err(|e| e.to_string())?;
    // Cache only: a crash may lose the last writes, never corrupt the file; skipping fsync keeps puts cheap.
    tx.set_durability(Durability::None).map_err(|e| e.to_string())?;
    {
        let mut table = tx.open_table(TABLE).map_err(|e| e.to_string())?;
        let mut bytes = Vec::with_capacity(8 + value.len());
        bytes.extend_from_slice(&at.to_be_bytes());
        bytes.extend_from_slice(value.as_bytes());
        table.insert(key, bytes.as_slice()).map_err(|e| e.to_string())?;
    }
    tx.commit().map_err(|e| e.to_string())
}

fn remove(db: &Database, key: &str) -> Result<(), String> {
    let mut tx = db.begin_write().map_err(|e| e.to_string())?;
    tx.set_durability(Durability::None).map_err(|e| e.to_string())?;
    tx.open_table(TABLE).map_err(|e| e.to_string())?.remove(key).map_err(|e| e.to_string())?;
    tx.commit().map_err(|e| e.to_string())
}

/// Drop entries written before `now - MAX_AGE`, then shrink the file.
fn trim(db: &mut Database, now: u64) -> Result<(), String> {
    let tx = db.begin_write().map_err(|e| e.to_string())?;
    tx.open_table(TABLE).map_err(|e| e.to_string())?
        .retain(|_, v| v.get(..8).map(|t| u64::from_be_bytes(t.try_into().unwrap())).unwrap_or(0) + MAX_AGE_MS > now)
        .map_err(|e| e.to_string())?;
    tx.commit().map_err(|e| e.to_string())?;
    db.compact(CompactionMode::default()).map_err(|e| e.to_string())?;
    Ok(())
}

fn clear(db: &mut Database) -> Result<(), String> {
    let tx = db.begin_write().map_err(|e| e.to_string())?;
    tx.delete_table(TABLE).map_err(|e| e.to_string())?;
    tx.commit().map_err(|e| e.to_string())?;
    db.compact(CompactionMode::default()).map_err(|e| e.to_string())?;
    Ok(())
}

fn file_size() -> u64 {
    PATH.get().and_then(|p| std::fs::metadata(p).ok()).map(|m| m.len()).unwrap_or(0)
}

#[tauri::command]
pub async fn cache_get(key: String) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || with_db(|db| get(db, &key))).await.map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn cache_set(key: String, value: String) -> Result<(), String> {
    if value.len() > MAX_VALUE {
        return Ok(()); // too big to be worth keeping
    }
    tauri::async_runtime::spawn_blocking(move || with_db(|db| put(db, &key, &value, now_ms()))).await.map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn cache_remove(key: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || with_db(|db| remove(db, &key))).await.map_err(|e| e.to_string())?
}

/// Empty the answer cache (Settings → Advanced). Returns the bytes freed.
#[tauri::command]
pub async fn cache_clear() -> Result<u64, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let before = file_size();
        with_db(clear)?;
        Ok(before.saturating_sub(file_size()))
    }).await.map_err(|e| e.to_string())?
}

/// Bytes the cache file takes on disk.
#[tauri::command]
pub async fn cache_size() -> u64 {
    file_size()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_db() -> (Database, PathBuf) {
        let path = std::env::temp_dir().join(format!("dokusho-cache-{}.redb", nanoid::nanoid!()));
        (open(&path).unwrap(), path)
    }

    #[test]
    fn put_get_remove_clear() {
        let (mut db, path) = temp_db();
        assert_eq!(get(&db, "a").unwrap(), None); // no table yet
        put(&db, "a", "{\"x\":1}", 1).unwrap();
        put(&db, "b", "2", 1).unwrap();
        assert_eq!(get(&db, "a").unwrap().as_deref(), Some("{\"x\":1}"));
        remove(&db, "a").unwrap();
        assert_eq!(get(&db, "a").unwrap(), None);
        clear(&mut db).unwrap();
        assert_eq!(get(&db, "b").unwrap(), None);
        put(&db, "c", "3", 1).unwrap(); // usable after a clear
        assert_eq!(get(&db, "c").unwrap().as_deref(), Some("3"));
        drop(db);
        std::fs::remove_file(path).unwrap();
    }

    #[test]
    fn trim_drops_old_entries() {
        let (mut db, path) = temp_db();
        let now = 100 * 86_400_000;
        put(&db, "old", "1", now - MAX_AGE_MS - 1).unwrap();
        put(&db, "new", "2", now - 1000).unwrap();
        trim(&mut db, now).unwrap();
        assert_eq!(get(&db, "old").unwrap(), None);
        assert_eq!(get(&db, "new").unwrap().as_deref(), Some("2"));
        drop(db);
        std::fs::remove_file(path).unwrap();
    }

    #[test]
    fn broken_file_is_replaced() {
        let path = std::env::temp_dir().join(format!("dokusho-cache-{}.redb", nanoid::nanoid!()));
        std::fs::write(&path, b"not a database").unwrap();
        let db = open(&path).unwrap();
        put(&db, "k", "v", 1).unwrap();
        drop(db);
        std::fs::remove_file(path).unwrap();
    }
}
