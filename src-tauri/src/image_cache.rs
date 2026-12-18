// src-tauri/src/image_cache.rs
// Covers and reader pages on disk (<app cache>/images), so a cover never loads from the network twice and a
// page read again opens at once. WebKit doesn't keep custom-scheme responses, so this sits in the image proxy.
// Least recently used files go once the folder passes CAP. Each file starts with its key, so a hash collision
// is a miss, never a wrong image.
use std::collections::hash_map::DefaultHasher;
use std::fs;
use std::hash::{Hash, Hasher};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::OnceLock;
use std::time::SystemTime;

const CAP: u64 = 512 * 1024 * 1024;
const MAX_ITEM: usize = 20 * 1024 * 1024;
const TRIM_EVERY: usize = 200; // puts between trims

static DIR: OnceLock<PathBuf> = OnceLock::new();
static PUTS: AtomicUsize = AtomicUsize::new(0);

/// Use `dir` and trim it once in the background.
pub fn init(dir: PathBuf) {
    let _ = fs::create_dir_all(&dir);
    if DIR.set(dir.clone()).is_ok() {
        std::thread::spawn(move || trim(&dir, CAP));
    }
}

fn key(source: &str, url: &str) -> String {
    format!("{source}\n{url}")
}

fn file(dir: &Path, key: &str) -> PathBuf {
    let mut h = DefaultHasher::new();
    key.hash(&mut h);
    let name = format!("{:016x}", h.finish());
    dir.join(&name[..2]).join(name)
}

/// (content type, bytes) when cached. A hit counts as a use (the file's time moves to now).
pub fn get(source: &str, url: &str) -> Option<(String, Vec<u8>)> {
    let dir = DIR.get()?;
    read(dir, &key(source, url))
}

fn read(dir: &Path, key: &str) -> Option<(String, Vec<u8>)> {
    let path = file(dir, key);
    let data = fs::read(&path).ok()?;
    // Layout: key \0 content type \0 bytes
    let k = data.iter().position(|b| *b == 0)?;
    if &data[..k] != key.as_bytes() {
        return None;
    }
    let c = k + 1 + data[k + 1..].iter().position(|b| *b == 0)?;
    let content_type = String::from_utf8_lossy(&data[k + 1..c]).into_owned();
    let _ = fs::File::options().append(true).open(&path).and_then(|f| f.set_modified(SystemTime::now()));
    Some((content_type, data[c + 1..].to_vec()))
}

/// Keep an image (written to a temp file, then renamed, so a reader never sees half a file).
pub fn put(source: &str, url: &str, content_type: &str, bytes: &[u8]) {
    let Some(dir) = DIR.get() else { return };
    if bytes.is_empty() || bytes.len() > MAX_ITEM {
        return;
    }
    if content_type.contains("png") {
        // Re-encoding takes a moment: off the request path, so the page shows first.
        let (dir, key, bytes) = (dir.clone(), key(source, url), bytes.to_vec());
        std::thread::spawn(move || {
            let (content_type, bytes) = shrink("image/png", bytes);
            write(&dir, &key, &content_type, &bytes);
        });
    } else {
        write(dir, &key(source, url), content_type, bytes);
    }
    if PUTS.fetch_add(1, Ordering::Relaxed) % TRIM_EVERY == TRIM_EVERY - 1 {
        let dir = dir.clone();
        std::thread::spawn(move || trim(&dir, CAP));
    }
}

fn write(dir: &Path, key: &str, content_type: &str, bytes: &[u8]) {
    let path = file(dir, key);
    let Some(parent) = path.parent() else { return };
    let _ = fs::create_dir_all(parent);
    let tmp = path.with_extension(format!("tmp{}", std::process::id()));
    let mut data = Vec::with_capacity(key.len() + content_type.len() + 2 + bytes.len());
    data.extend_from_slice(key.as_bytes());
    data.push(0);
    data.extend_from_slice(content_type.as_bytes());
    data.push(0);
    data.extend_from_slice(bytes);
    if fs::write(&tmp, data).is_ok() {
        let _ = fs::rename(&tmp, &path);
    }
}

/// PNG → lossless WebP when that is smaller (same pixels, often 20–40% fewer bytes). Anything else, a 16-bit PNG
/// (WebP holds 8 bits) or a PNG that won't decode comes back as it was: JPEG and others are never re-encoded.
pub fn shrink(content_type: &str, bytes: Vec<u8>) -> (String, Vec<u8>) {
    use image::{ColorType, DynamicImage, ImageFormat};
    let original = || (content_type.to_string(), bytes.clone());
    if !content_type.contains("png") {
        return original();
    }
    let Ok(img) = image::load_from_memory_with_format(&bytes, ImageFormat::Png) else { return original() };
    let img = match img.color() {
        ColorType::Rgb8 | ColorType::Rgba8 => img,
        ColorType::L8 => DynamicImage::ImageRgb8(img.to_rgb8()),
        ColorType::La8 => DynamicImage::ImageRgba8(img.to_rgba8()),
        _ => return original(),
    };
    let mut out = Vec::new();
    let encoder = image::codecs::webp::WebPEncoder::new_lossless(&mut out);
    if img.write_with_encoder(encoder).is_err() || out.len() >= bytes.len() {
        return original();
    }
    ("image/webp".into(), out)
}

/// Delete least recently used files until the folder is under 80% of `cap`.
fn trim(dir: &Path, cap: u64) {
    let mut files: Vec<(SystemTime, u64, PathBuf)> = fs::read_dir(dir).into_iter().flatten().flatten()
        .flat_map(|d| fs::read_dir(d.path()).into_iter().flatten().flatten())
        .filter_map(|f| {
            let m = f.metadata().ok()?;
            Some((m.modified().ok()?, m.len(), f.path()))
        })
        .collect();
    let mut total: u64 = files.iter().map(|f| f.1).sum();
    if total <= cap {
        return;
    }
    files.sort_by_key(|f| f.0);
    for (_, len, path) in files {
        if total <= cap / 10 * 8 {
            break;
        }
        if fs::remove_file(&path).is_ok() {
            total -= len;
        }
    }
}

/// Empty the cache (Settings → Advanced). Returns the bytes freed.
#[tauri::command]
pub async fn image_cache_clear() -> u64 {
    let Some(dir) = DIR.get() else { return 0 };
    let size = image_cache_size_of(dir);
    let _ = fs::remove_dir_all(dir);
    let _ = fs::create_dir_all(dir);
    size
}

/// Bytes the cache holds.
#[tauri::command]
pub async fn image_cache_size() -> u64 {
    DIR.get().map(|d| image_cache_size_of(d)).unwrap_or(0)
}

fn image_cache_size_of(dir: &Path) -> u64 {
    fs::read_dir(dir).into_iter().flatten().flatten()
        .flat_map(|d| fs::read_dir(d.path()).into_iter().flatten().flatten())
        .filter_map(|f| f.metadata().ok().map(|m| m.len()))
        .sum()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir() -> PathBuf {
        let dir = std::env::temp_dir().join(format!("dokusho-img-{}", nanoid::nanoid!()));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn round_trip_and_key_check() {
        let dir = temp_dir();
        write(&dir, "src\nhttps://a/1.jpg", "image/jpeg", b"\x00\xffjpeg");
        assert_eq!(read(&dir, "src\nhttps://a/1.jpg"), Some(("image/jpeg".into(), b"\x00\xffjpeg".to_vec())));
        assert_eq!(read(&dir, "src\nhttps://a/2.jpg"), None);
        // same file name, different key (a collision) → miss
        let path = file(&dir, "src\nhttps://a/1.jpg");
        fs::write(&path, b"other\0image/png\0x").unwrap();
        assert_eq!(read(&dir, "src\nhttps://a/1.jpg"), None);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn png_becomes_identical_webp() {
        let img = image::RgbImage::from_fn(64, 64, |x, y| image::Rgb([(x * 4) as u8, (y * 4) as u8, 128]));
        let mut png = Vec::new();
        image::DynamicImage::ImageRgb8(img.clone()).write_to(&mut std::io::Cursor::new(&mut png), image::ImageFormat::Png).unwrap();
        let (ct, webp) = shrink("image/png", png.clone());
        if ct == "image/webp" {
            assert!(webp.len() < png.len());
            assert_eq!(image::load_from_memory(&webp).unwrap().to_rgb8(), img); // lossless: same pixels
        } else {
            assert_eq!(webp, png); // not smaller: kept as is
        }
        assert_eq!(shrink("image/jpeg", vec![1, 2, 3]), ("image/jpeg".into(), vec![1, 2, 3]));
        assert_eq!(shrink("image/png", vec![1, 2, 3]), ("image/png".into(), vec![1, 2, 3])); // broken png: as is
    }

    #[test]
    fn trim_drops_least_recently_used() {
        let dir = temp_dir();
        for i in 0..5 {
            write(&dir, &format!("k{i}"), "image/jpeg", &[7u8; 1000]);
            let old = SystemTime::now() - std::time::Duration::from_secs(100 - i);
            fs::File::options().append(true).open(file(&dir, &format!("k{i}"))).unwrap().set_modified(old).unwrap();
        }
        assert!(read(&dir, "k0").is_some()); // used now: the newest
        trim(&dir, 3100);
        assert!(read(&dir, "k0").is_some());
        assert!(read(&dir, "k1").is_none() && read(&dir, "k2").is_none());
        assert!(read(&dir, "k4").is_some());
        fs::remove_dir_all(dir).unwrap();
    }
}
