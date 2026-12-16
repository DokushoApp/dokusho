// src-tauri/src/extensions/models.rs
use serde::{Deserialize, Serialize};

/// One source as listed in a repo's index.json and stored as manifest.json once installed.
#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
pub struct Manifest {
    pub id: String,
    pub name: String,
    pub version: String,
    #[serde(default)]
    pub lang: String,
    #[serde(default)]
    pub nsfw: bool,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub icon: Option<String>,
    /// Path of the plugin script, relative to index.json.
    pub file: String,
    /// Hosts the plugin may contact (subdomains included). Requests anywhere else are refused.
    pub domains: Vec<String>,
    /// Sent as Referer when loading this source's images.
    #[serde(default)]
    pub referer: Option<String>,
    /// URL of the index.json this was installed from. Set by the app, not the repo.
    #[serde(default)]
    pub repo: Option<String>,
}

/// A repo's index.json.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct RepoIndex {
    pub name: String,
    pub sources: Vec<Manifest>,
}
