mod library;
mod extensions;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .register_asynchronous_uri_scheme_protocol(extensions::image_proxy::SCHEME, extensions::image_proxy::handle)
        .invoke_handler(tauri::generate_handler![
            // Library Commands
            library::import_manga_folder,
            library::import_manga_cbz,
            library::delete_manga,

            // Extensions Commands
            extensions::fetch_repo,
            extensions::install_extension,
            extensions::remove_extension,
            extensions::get_all_extensions,
            extensions::source_call,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
