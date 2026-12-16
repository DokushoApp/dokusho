// src-tauri/src/extensions/service.rs
// Installed sources live in <app data>/extensions/<id>/{manifest.json, source.js}.
use std::fs;
use std::path::{Path, PathBuf};

use serde_json::Value;
use tauri::{AppHandle, Manager, Runtime};
use tauri_plugin_http::reqwest::Url;

use crate::extensions::models::{Manifest, RepoIndex};
use crate::extensions::runtime::{self, HTTP};

/// Ids become directory names, so only allow a safe character set.
pub fn validate_id(id: &str) -> Result<(), String> {
    let ok = !id.is_empty()
        && id.len() <= 64
        && id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-' || c == '_' || c == '.')
        && !id.starts_with('.');
    if ok { Ok(()) } else { Err(format!("Invalid extension id {id:?}: use a-z, 0-9, '-', '_' or '.'")) }
}

fn validate_manifest(m: &Manifest) -> Result<(), String> {
    validate_id(&m.id)?;
    if m.name.trim().is_empty() || m.version.trim().is_empty() || m.file.trim().is_empty() {
        return Err(format!("Extension {}: name, version and file are required", m.id));
    }
    if m.domains.is_empty() {
        return Err(format!("Extension {}: domains cannot be empty", m.id));
    }
    Ok(())
}

pub fn extensions_dir<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    Ok(app.path().app_data_dir().map_err(|e| e.to_string())?.join("extensions"))
}

pub fn read_installed(dir: &Path, id: &str) -> Result<(Manifest, String), String> {
    validate_id(id)?;
    let dir = dir.join(id);
    let manifest = fs::read_to_string(dir.join("manifest.json")).map_err(|_| format!("Extension {id} is not installed"))?;
    let manifest: Manifest = serde_json::from_str(&manifest).map_err(|e| format!("Extension {id}: bad manifest: {e}"))?;
    let code = fs::read_to_string(dir.join("source.js")).map_err(|e| format!("Extension {id}: {e}"))?;
    Ok((manifest, code))
}

async fn get_text(url: &Url) -> Result<String, String> {
    let res = HTTP.get(url.clone()).send().await.map_err(|e| format!("Failed to fetch {url}: {e}"))?;
    if !res.status().is_success() {
        return Err(format!("Failed to fetch {url}: HTTP {}", res.status()));
    }
    res.text().await.map_err(|e| format!("Failed to read {url}: {e}"))
}

/// Fetch a repo's index.json. Entries that fail validation are dropped, not fatal.
pub async fn fetch_repo(url: &str) -> Result<RepoIndex, String> {
    let url = Url::parse(url).map_err(|e| format!("Invalid repo URL: {e}"))?;
    if !matches!(url.scheme(), "http" | "https") {
        return Err("Repo URL must be http(s)".into());
    }
    let mut index: RepoIndex = serde_json::from_str(&get_text(&url).await?).map_err(|e| format!("Invalid index.json: {e}"))?;
    index.sources.retain(|m| match validate_manifest(m) {
        Ok(()) => true,
        Err(e) => {
            eprintln!("Skipping repo entry: {e}");
            false
        }
    });
    Ok(index)
}

/// Install (or update) source `id` from the repo at `repo_url`. The manifest is re-read
/// from the repo, never taken from the UI.
pub async fn install_extension<R: Runtime>(app: AppHandle<R>, repo_url: &str, id: &str) -> Result<Manifest, String> {
    let index = fetch_repo(repo_url).await?;
    let mut manifest = index.sources.into_iter().find(|m| m.id == id).ok_or(format!("{id} not found in repo"))?;
    let code_url = Url::parse(repo_url).and_then(|u| u.join(&manifest.file)).map_err(|e| e.to_string())?;
    let code = get_text(&code_url).await?;
    manifest.repo = Some(repo_url.to_string());

    let dir = extensions_dir(&app)?.join(&manifest.id);
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    fs::write(dir.join("source.js"), code).map_err(|e| e.to_string())?;
    // Manifest last: a source only counts as installed once both files exist.
    let json = serde_json::to_string_pretty(&manifest).map_err(|e| e.to_string())?;
    fs::write(dir.join("manifest.json"), json).map_err(|e| e.to_string())?;
    Ok(manifest)
}

pub async fn remove_extension<R: Runtime>(app: AppHandle<R>, id: &str) -> Result<(), String> {
    validate_id(id)?;
    let dir = extensions_dir(&app)?.join(id);
    if !dir.join("manifest.json").exists() {
        return Err(format!("Extension {id} is not installed"));
    }
    fs::remove_dir_all(dir).map_err(|e| format!("Failed to remove {id}: {e}"))
}

pub async fn get_all_extensions<R: Runtime>(app: AppHandle<R>) -> Result<Vec<Manifest>, String> {
    let dir = extensions_dir(&app)?;
    let Ok(entries) = fs::read_dir(&dir) else { return Ok(Vec::new()) };
    let mut out: Vec<Manifest> = entries
        .flatten()
        .filter_map(|e| {
            let id = e.file_name().to_string_lossy().to_string();
            read_installed(&dir, &id).map_err(|err| eprintln!("{err}")).ok().map(|(m, _)| m)
        })
        .collect();
    out.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(out)
}

pub async fn source_call<R: Runtime>(app: AppHandle<R>, id: String, method: String, args: Vec<Value>) -> Result<Value, String> {
    let dir = extensions_dir(&app)?;
    tauri::async_runtime::spawn_blocking(move || {
        let (manifest, code) = read_installed(&dir, &id)?;
        runtime::call(&manifest, &code, &method, &args)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_path_like_ids() {
        for bad in ["", "../x", "a/b", "a\\b", ".hidden", "UPPER", "x y"] {
            assert!(validate_id(bad).is_err(), "{bad:?} should be rejected");
        }
        for good in ["mangadex", "en.mangadex", "my_source-2"] {
            assert!(validate_id(good).is_ok(), "{good:?} should be accepted");
        }
    }
}
