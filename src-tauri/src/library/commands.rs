use std::path::Path;
use tauri::{AppHandle, Runtime};
use crate::library::models::Imported;
use crate::library::service;

#[tauri::command]
pub fn delete_manga<R: Runtime>(app: AppHandle<R>, path: &str) -> Result<(), String> {
    use tauri::Manager;
    let root = app.path().app_data_dir().map_err(|err| err.to_string())?.join("library");
    service::delete_manga(&root, path)
}

#[tauri::command]
pub async fn import_manga_folder<R: Runtime>(app: AppHandle<R>, path: String) -> Result<Imported, String> {
    service::import(&app, Path::new(&path), false)
}

#[tauri::command]
pub async fn import_manga_cbz<R: Runtime>(app: AppHandle<R>, path: String) -> Result<Imported, String> {
    service::import(&app, Path::new(&path), true)
}
