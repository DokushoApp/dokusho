use tauri::{AppHandle, Runtime};
use tauri::Manager;
use std::fs;
use std::path::Path;
use nanoid::nanoid;
use zip::ZipArchive;
use crate::library::models::Imported;

/// Delete an imported series' folder. Only folders inside `library_root` (<app data>/library) can go:
/// the path comes from the webview, so anything else is refused.
pub fn delete_manga(library_root: &Path, path: &str) -> Result<(), String> {
    let root = library_root.canonicalize().map_err(|err| format!("Library folder missing: {err}"))?;
    let target = Path::new(path).canonicalize().map_err(|err| format!("Failed to delete manga: {err}"))?;
    if target == root || !target.starts_with(&root) {
        return Err("Refused: only folders inside Dokusho's library can be deleted".into());
    }
    fs::remove_dir_all(&target).map_err(|err| format!("Failed to delete manga: {err}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn delete_stays_inside_the_library() {
        let base = std::env::temp_dir().join(format!("dokusho-del-{}", nanoid!()));
        let root = base.join("library");
        let inside = root.join("series");
        let outside = base.join("elsewhere");
        fs::create_dir_all(&inside).unwrap();
        fs::create_dir_all(&outside).unwrap();
        assert!(delete_manga(&root, outside.to_str().unwrap()).is_err());
        assert!(delete_manga(&root, inside.join("../../elsewhere").to_str().unwrap()).is_err());
        assert!(delete_manga(&root, root.to_str().unwrap()).is_err());
        assert!(delete_manga(&root, inside.to_str().unwrap()).is_ok());
        assert!(!inside.exists() && outside.exists());
        fs::remove_dir_all(base).unwrap();
    }

    #[test]
    fn nested_pages_keep_apart() {
        use std::io::Write;
        let base = std::env::temp_dir().join(format!("dokusho-imp-{}", nanoid!()));
        let (src, out_cbz, out_dir) = (base.join("src"), base.join("cbz"), base.join("dir"));
        for d in [src.join("v1"), src.join("v2"), out_cbz.clone(), out_dir.clone()] {
            fs::create_dir_all(d).unwrap();
        }
        fs::write(src.join("v1/001.jpg"), b"one").unwrap();
        fs::write(src.join("v2/001.jpg"), b"two").unwrap();
        fs::write(src.join("notes.txt"), b"skip").unwrap();
        let cbz = base.join("book.cbz");
        let mut zip = zip::ZipWriter::new(fs::File::create(&cbz).unwrap());
        for (name, data) in [("v1/001.jpg", "one"), ("v2/001.jpg", "two"), ("../evil.jpg", "x")] {
            zip.start_file(name, zip::write::SimpleFileOptions::default()).unwrap();
            zip.write_all(data.as_bytes()).unwrap();
        }
        zip.finish().unwrap();

        copy_folder_images(&src, &out_dir).unwrap();
        extract_cbz_file(&cbz, &out_cbz).unwrap();
        for out in [&out_dir, &out_cbz] {
            let mut names: Vec<String> = fs::read_dir(out).unwrap().map(|e| e.unwrap().file_name().to_string_lossy().into()).collect();
            names.sort();
            assert_eq!(names, ["v1_001.jpg", "v2_001.jpg"]);
            assert_eq!(fs::read(out.join("v2_001.jpg")).unwrap(), b"two");
        }
        assert!(!base.join("evil.jpg").exists());
        assert!(find_cover_image(&out_dir).unwrap().ends_with("v1_001.jpg"));
        fs::write(out_dir.join("zz_cover.png"), b"c").unwrap();
        assert!(find_cover_image(&out_dir).unwrap().ends_with("zz_cover.png"));
        assert_eq!(find_cover_image(&src.join("v1").join("missing")), None);
        fs::remove_file(src.join("v1/001.jpg")).unwrap();
        assert_eq!(find_cover_image(&src.join("v1")), None); // folder with no images
        fs::remove_dir_all(base).unwrap();
    }
}

const IMAGE_EXTENSIONS: [&str; 5] = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

fn is_image(name: &str) -> bool {
    let name = name.to_lowercase();
    IMAGE_EXTENSIONS.iter().any(|ext| name.ends_with(ext))
}

/// One file name for a page found at `rel` inside a folder or archive: `v1/001.jpg` → `v1_001.jpg`,
/// so pages from different subfolders neither collide nor lose their order.
fn flat_name(rel: &Path) -> String {
    rel.components().map(|c| c.as_os_str().to_string_lossy()).collect::<Vec<_>>().join("_")
}

/// Copy a folder's images, or unpack a CBZ's, into a new `<app data>/library/<id>/`.
/// The webview adds the library entry: library.json has one writer.
pub fn import<R: Runtime>(app: &AppHandle<R>, source: &Path, cbz: bool) -> Result<Imported, String> {
    let id = nanoid!();
    let dir = app.path().app_data_dir().map_err(|err| err.to_string())?.join("library").join(&id);
    fs::create_dir_all(&dir).map_err(|err| err.to_string())?;
    let copied = if cbz { extract_cbz_file(source, &dir) } else { copy_folder_images(source, &dir) };
    let cover = copied.and_then(|()| find_cover_image(&dir).ok_or("No JPG, PNG, WebP or GIF pages found".to_string()));
    let cover = match cover {
        Ok(cover) => cover,
        Err(err) => {
            let _ = fs::remove_dir_all(&dir); // no half-copied or empty folders left behind
            return Err(err);
        }
    };
    Ok(Imported { id, path: dir.to_str().ok_or("Library path is not valid UTF-8")?.to_string(), cover })
}

fn extract_cbz_file(cbz_path: &Path, destination: &Path) -> Result<(), String> {
    let file = fs::File::open(cbz_path).map_err(|e| format!("Failed to open CBZ file: {e}"))?;
    let mut archive = ZipArchive::new(file).map_err(|e| format!("Failed to read CBZ as ZIP archive: {e}"))?;
    for i in 0..archive.len() {
        let mut file = archive.by_index(i).map_err(|e| format!("Failed to access file in archive: {e}"))?;
        let Some(rel) = file.enclosed_name() else { continue }; // skip unsafe names
        if file.is_dir() || !is_image(&rel.to_string_lossy()) {
            continue;
        }
        let mut out = fs::File::create(destination.join(flat_name(&rel))).map_err(|e| format!("Failed to create output file: {e}"))?;
        std::io::copy(&mut file, &mut out).map_err(|e| format!("Failed to write file data: {e}"))?;
    }
    Ok(())
}

/// Images from `source` and its subfolders. Symlinked folders are not followed (no loops).
fn copy_folder_images(source: &Path, destination: &Path) -> Result<(), String> {
    fn walk(dir: &Path, root: &Path, destination: &Path) -> std::io::Result<()> {
        for entry in fs::read_dir(dir)? {
            let entry = entry?;
            let path = entry.path();
            let kind = entry.file_type()?;
            if kind.is_dir() {
                walk(&path, root, destination)?;
            } else if kind.is_file() && is_image(&entry.file_name().to_string_lossy()) {
                let rel = path.strip_prefix(root).unwrap_or(&path);
                fs::copy(&path, destination.join(flat_name(rel)))?;
            }
        }
        Ok(())
    }
    walk(source, source, destination).map_err(|err| err.to_string())
}

/// The cover: the first image named like "cover", else the first image by name. None when there are no images.
fn find_cover_image(manga_dir: &Path) -> Option<String> {
    let mut names: Vec<String> = fs::read_dir(manga_dir).ok()?.flatten()
        .map(|e| e.file_name().to_string_lossy().into_owned())
        .filter(|n| is_image(n))
        .collect();
    names.sort(); // read_dir has no fixed order
    let cover = names.iter().find(|n| n.to_lowercase().contains("cover")).or(names.first())?;
    manga_dir.join(cover).to_str().map(String::from)
}
