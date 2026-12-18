mod db;
mod library;
mod extensions;
mod open_data;
mod image_cache;
mod cache_db;
mod downloads;
#[cfg(target_os = "macos")]
mod window_buttons;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            #[cfg(target_os = "macos")]
            {
                use tauri::Manager;
                if let Some(window) = app.get_webview_window("main") {
                    window_buttons::center(&window);
                    let w = window.clone();
                    window.on_window_event(move |event| match event {
                        tauri::WindowEvent::Resized(_) | tauri::WindowEvent::Focused(_)
                        | tauri::WindowEvent::ScaleFactorChanged { .. } | tauri::WindowEvent::ThemeChanged(_) => window_buttons::center(&w),
                        _ => {}
                    });
                }
            }
            db::init(app.handle())?;
            downloads::init(app.handle())?;
            {
                use tauri::Manager;
                if let Ok(cache) = app.path().app_cache_dir() {
                    image_cache::init(cache.join("images"));
                    cache_db::init(cache.join("cache.redb"));
                }
            }
            Ok(())
        })
        .register_asynchronous_uri_scheme_protocol(extensions::image_proxy::SCHEME, extensions::image_proxy::handle)
        .invoke_handler(tauri::generate_handler![
            db::store_read,
            db::store_write,
            db::series_put,
            db::series_all,
            db::event_add,
            db::events_by_series,
            db::session_put,
            db::sessions_all,
            db::session_events_add,
            db::sessions_remove,
            open_data::open_data,
            open_data::tracker_login,
            open_data::tracker_logout,
            image_cache::image_cache_size,
            image_cache::image_cache_clear,
            cache_db::cache_get,
            cache_db::cache_set,
            cache_db::cache_remove,
            cache_db::cache_clear,
            cache_db::cache_size,
            downloads::download_add,
            downloads::download_cancel,
            downloads::download_remove,
            downloads::download_pause,
            downloads::download_set_limit,
            downloads::download_remove_all,
            downloads::downloads_list,
            downloads::download_pages,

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
            extensions::check_sites,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
