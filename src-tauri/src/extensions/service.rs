// src-tauri/src/extensions/service.rs
// Installed sources live in <app data>/extensions/<id>/: manifest.json plus source.js (Dokusho JS source)
// or main.wasm, source.json and settings.json (WASM source, unpacked from its .aix package).
use std::fs;
use std::path::{Path, PathBuf};

use serde_json::Value;
use tauri::{AppHandle, Manager, Runtime};
use reqwest::Url;

use crate::extensions::models::{Manifest, RepoIndex};
use crate::extensions::net_guard::public_url;
use crate::extensions::runtime::{self, HTTP, SOURCE_HTTP};
use crate::extensions::wasm;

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
    if m.domains.is_empty() && !m.is_wasm() {
        return Err(format!("Extension {}: domains cannot be empty", m.id));
    }
    Ok(())
}

pub fn extensions_dir<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    Ok(app.path().app_data_dir().map_err(|e| e.to_string())?.join("extensions"))
}

pub fn read_installed(dir: &Path, id: &str) -> Result<Manifest, String> {
    validate_id(id)?;
    let manifest = fs::read_to_string(dir.join(id).join("manifest.json")).map_err(|_| format!("Extension {id} is not installed"))?;
    serde_json::from_str(&manifest).map_err(|e| format!("Extension {id}: bad manifest: {e}"))
}

async fn get_bytes(url: &Url) -> Result<Vec<u8>, String> {
    let mut res = HTTP.get(url.clone()).send().await.map_err(|e| format!("Failed to fetch {url}: {e}"))?;
    if !res.status().is_success() {
        return Err(format!("Failed to fetch {url}: HTTP {}", res.status()));
    }
    let too_large = || format!("{url} is larger than {} MB", MAX_DOWNLOAD >> 20);
    if res.content_length().is_some_and(|n| n > MAX_DOWNLOAD as u64) {
        return Err(too_large());
    }
    // Read in chunks: a body bigger than the limit is refused before it fills memory.
    let mut bytes = Vec::new();
    while let Some(chunk) = res.chunk().await.map_err(|e| format!("Failed to read {url}: {e}"))? {
        if bytes.len() + chunk.len() > MAX_DOWNLOAD {
            return Err(too_large());
        }
        bytes.extend_from_slice(&chunk);
    }
    Ok(bytes)
}

async fn get_text(url: &Url) -> Result<String, String> {
    String::from_utf8(get_bytes(url).await?).map_err(|e| format!("{url}: {e}"))
}

const MAX_DOWNLOAD: usize = 32 << 20;

/// A WASM repo entry (`downloadURL` → .aix package) as a Manifest.
pub fn from_wasm_entry(v: &Value) -> Option<Manifest> {
    let langs: Vec<&str> = v["languages"].as_array()?.iter().filter_map(|l| l.as_str()).collect();
    let base = v["baseURL"].as_str().unwrap_or_default();
    Some(Manifest {
        id: v["id"].as_str()?.to_string(),
        name: v["name"].as_str()?.to_string(),
        version: v["version"].to_string().trim_matches('"').to_string(),
        lang: if langs.len() == 1 { langs[0].to_string() } else { "multi".into() },
        nsfw: v["contentRating"].as_i64() == Some(2),
        description: String::new(),
        icon: None,
        file: v["downloadURL"].as_str()?.to_string(),
        domains: Url::parse(base).ok().and_then(|u| u.host_str().map(String::from)).into_iter().collect(),
        referer: (!base.is_empty()).then(|| format!("{}/", base.trim_end_matches('/'))),
        repo: None,
        kind: Some("wasm".into()),
    })
}

/// Fetch a repo's index.json. Entries that fail validation are dropped, not fatal.
pub async fn fetch_repo(url: &str) -> Result<RepoIndex, String> {
    let url = Url::parse(url).map_err(|e| format!("Invalid repo URL: {e}"))?;
    if !matches!(url.scheme(), "http" | "https") {
        return Err("Repo URL must be http(s)".into());
    }
    let json: Value = serde_json::from_str(&get_text(&url).await?).map_err(|e| format!("Invalid index.json: {e}"))?;
    let is_wasm_repo = json["sources"].as_array().and_then(|s| s.first()).is_some_and(|s| s.get("downloadURL").is_some());
    let mut index = if is_wasm_repo {
        let sources = json["sources"].as_array().into_iter().flatten().filter_map(from_wasm_entry).collect();
        RepoIndex { name: json["name"].as_str().unwrap_or("Source repo").to_string(), sources }
    } else {
        serde_json::from_value::<RepoIndex>(json).map_err(|e| format!("Invalid index.json: {e}"))?
    };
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
    let repo = Url::parse(repo_url).map_err(|e| e.to_string())?;
    let code_url = repo.join(&manifest.file).map_err(|e| e.to_string())?;
    // A repo may live on this computer (a dev repo), but a public repo can't send installs into the local network.
    if !public_url(&code_url) && public_url(&repo) {
        return Err(format!("{id}: refused to download from {code_url}: it points to this computer or the local network"));
    }
    let files = if manifest.is_wasm() {
        unpack_package(&get_bytes(&code_url).await?)?
    } else {
        vec![("source.js", get_text(&code_url).await?.into_bytes())]
    };
    manifest.repo = Some(repo_url.to_string());

    let dir = extensions_dir(&app)?.join(&manifest.id);
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    if manifest.is_wasm() && !files.iter().any(|(name, _)| *name == "settings.json") {
        let _ = fs::remove_file(dir.join("settings.json")); // an update that dropped it must not keep the old defaults
    }
    for (name, bytes) in files {
        fs::write(dir.join(name), bytes).map_err(|e| e.to_string())?;
    }
    // Manifest last: a source only counts as installed once both files exist.
    let json = serde_json::to_string_pretty(&manifest).map_err(|e| e.to_string())?;
    fs::write(dir.join("manifest.json"), json).map_err(|e| e.to_string())?;
    Ok(manifest)
}

/// The files Dokusho uses from an .aix package (a zip with a Payload/ folder), by fixed names only.
pub fn unpack_package(bytes: &[u8]) -> Result<Vec<(&'static str, Vec<u8>)>, String> {
    use std::io::Read;
    let mut zip = zip::ZipArchive::new(std::io::Cursor::new(bytes)).map_err(|e| format!("Invalid .aix: {e}"))?;
    let mut out = Vec::new();
    for name in ["main.wasm", "source.json", "settings.json"] {
        let Ok(mut file) = zip.by_name(&format!("Payload/{name}")) else {
            if name == "settings.json" { continue } // optional
            return Err(format!("Invalid .aix: no {name}"));
        };
        let mut data = Vec::new();
        file.by_ref().take(MAX_DOWNLOAD as u64 + 1).read_to_end(&mut data).map_err(|e| e.to_string())?;
        if data.len() > MAX_DOWNLOAD {
            return Err(format!("Invalid .aix: {name} is too large"));
        }
        out.push((name, data));
    }
    Ok(out)
}

/// Whether a source's site answers: one GET to its home page, no source code run.
#[derive(serde::Serialize)]
pub struct SiteStatus {
    pub url: String,
    /// False only for a definite HTTP error. No answer is unknown, not down: some sources use
    /// another host than their home page (e.g. an API domain).
    pub ok: bool,
    /// HTTP status, or none when the site didn't answer (DNS, TLS, timeout).
    pub status: Option<u16>,
}

/// Checks sites 16 at a time. Down: status 400 or above, except 429 (rate limited means it's there).
pub async fn check_sites(urls: Vec<String>) -> Vec<SiteStatus> {
    use futures_util::stream::{self, StreamExt};
    stream::iter(urls.into_iter().take(1000))
        .map(|url| async move {
            let status = match Url::parse(&url) {
                Ok(u) if public_url(&u) => SOURCE_HTTP
                    .get(u)
                    .timeout(std::time::Duration::from_secs(8))
                    .send()
                    .await
                    .ok()
                    .map(|r| r.status().as_u16()),
                _ => None,
            };
            let ok = !status.is_some_and(|s| s >= 400 && s != 429);
            SiteStatus { url, ok, status }
        })
        .buffer_unordered(16)
        .collect()
        .await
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
            read_installed(&dir, &id).map_err(|err| eprintln!("{err}")).ok()
        })
        .collect();
    out.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(out)
}

pub async fn source_call<R: Runtime>(app: AppHandle<R>, id: String, method: String, args: Vec<Value>) -> Result<Value, String> {
    let dir = extensions_dir(&app)?;
    tauri::async_runtime::spawn_blocking(move || {
        let manifest = read_installed(&dir, &id)?;
        if manifest.is_wasm() {
            return wasm::call(&dir.join(&id), &method, &args).map_err(|e| format!("{id} {method} failed: {e}"));
        }
        let code = fs::read_to_string(dir.join(&id).join("source.js")).map_err(|e| format!("Extension {id}: {e}"))?;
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
