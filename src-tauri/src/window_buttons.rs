//! macOS: puts the window buttons (close, minimise, zoom) on the app's own top strip, vertically centred and 20px
//! from the left, measured from the real buttons. AppKit lays them out again on resize, focus and full-screen
//! changes, so this runs after each of those (lib.rs).

/// Height of the top strip in the web UI (TopStrip.jsx, `h-13`).
const STRIP: f64 = 52.0;
/// Left edge of the close button; the web UI puts the sidebar toggle after the three buttons (`--toggle-x`).
const LEFT: f64 = 20.0;

pub fn center(window: &tauri::WebviewWindow) {
    if window.is_fullscreen().unwrap_or(false) {
        return; // in full screen the buttons live in the menu-bar reveal; leave them alone
    }
    let w = window.clone();
    let _ = window.run_on_main_thread(move || {
        let Ok(ptr) = w.ns_window() else { return };
        // SAFETY: Tauri hands out the live NSWindow pointer; we only touch it on the main thread.
        let ns = unsafe { &*(ptr as *const objc2_app_kit::NSWindow) };
        use objc2_app_kit::NSWindowButton as B;
        let (Some(close), Some(mini), Some(zoom)) = (
            ns.standardWindowButton(B::CloseButton),
            ns.standardWindowButton(B::MiniaturizeButton),
            ns.standardWindowButton(B::ZoomButton),
        ) else { return };
        // SAFETY: plain view-hierarchy reads on the main thread.
        let Some(bar) = (unsafe { close.superview() }) else { return };
        let Some(container) = (unsafe { bar.superview() }) else { return };
        // The title bar container (and the bar inside it) becomes the strip's height, pinned to the window top.
        let mut c = container.frame();
        c.size.height = STRIP;
        c.origin.y = ns.frame().size.height - STRIP;
        let mut b = bar.frame();
        b.origin.y = 0.0;
        b.size.height = STRIP;
        let space = mini.frame().origin.x - close.frame().origin.x;
        unsafe {
            container.setFrame(c);
            bar.setFrame(b);
            for (i, button) in [&close, &mini, &zoom].into_iter().enumerate() {
                let f = button.frame();
                button.setFrameOrigin(objc2_foundation::NSPoint::new(LEFT + i as f64 * space, ((STRIP - f.size.height) / 2.0).round()));
            }
        }
    });
}
