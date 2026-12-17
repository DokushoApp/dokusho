mod library;
mod extensions;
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
            let _ = app;
            Ok(())
        })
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
            extensions::check_sites,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
