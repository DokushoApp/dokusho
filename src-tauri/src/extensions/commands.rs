// src-tauri/src/extensions/commands.rs
use serde_json::Value;
use tauri::{AppHandle, Runtime};

use crate::extensions::models::{Manifest, RepoIndex};
use crate::extensions::service;

#[tauri::command]
pub async fn fetch_repo(url: String) -> Result<RepoIndex, String> {
    service::fetch_repo(&url).await
}

#[tauri::command]
pub async fn install_extension<R: Runtime>(app: AppHandle<R>, repo_url: String, id: String) -> Result<Manifest, String> {
    service::install_extension(app, &repo_url, &id).await
}

#[tauri::command]
pub async fn check_sites(urls: Vec<String>) -> Vec<service::SiteStatus> {
    service::check_sites(urls).await
}

#[tauri::command]
pub async fn remove_extension<R: Runtime>(app: AppHandle<R>, extension_id: String) -> Result<(), String> {
    service::remove_extension(app, &extension_id).await
}

#[tauri::command]
pub async fn get_all_extensions<R: Runtime>(app: AppHandle<R>) -> Result<Vec<Manifest>, String> {
    service::get_all_extensions(app).await
}

#[tauri::command]
pub async fn source_call<R: Runtime>(app: AppHandle<R>, id: String, method: String, args: Vec<Value>) -> Result<Value, String> {
    service::source_call(app, id, method, args).await
}
