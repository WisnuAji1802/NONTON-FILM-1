// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[cfg(desktop)]
use tauri::menu::{MenuBuilder, MenuItemBuilder};
#[cfg(desktop)]
use tauri::tray::{TrayIconBuilder, TrayIconEvent, MouseButton};

use tauri::{Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent};
use std::process::Command;

#[tauri::command]
fn play_with_mpv(video: String) -> Result<(), String> {
    Command::new("mpv")
        .arg(video)
        .spawn()
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[allow(unused_mut)]
    let mut builder = tauri::Builder::default();

    #[cfg(not(debug_assertions))]
    {
        builder = builder.plugin(tauri_plugin_prevent_default::init());
    }

    builder
        .invoke_handler(tauri::generate_handler![ play_with_mpv ])
        .setup(|app| {
            let mut window_builder = WebviewWindowBuilder::new(
                app,
                "main",
                WebviewUrl::App("index.html".into())
            );

            #[cfg(desktop)]
            {
                window_builder = window_builder
                    .title("Nonton Bareng")
                    .inner_size(800.0, 600.0);
            }

            let _ = window_builder.build()?;

            #[cfg(desktop)]
            {
                // Menu Tray
                let show_app = MenuItemBuilder::with_id("show_app", "Nonton Bareng").build(app)?;
                let quit_app = MenuItemBuilder::with_id("quit", "Exit").build(app)?;

                let menu = MenuBuilder::new(app)
                    .item(&show_app)
                    .separator()
                    .item(&quit_app)
                    .build()?;

                // Set Icon
                let tray_icon = app.default_window_icon().cloned().unwrap_or_else(|| {
                     tauri::image::Image::new(&[0,0,0,0], 1, 1) 
                });

                // Build Tray System
                let _tray = TrayIconBuilder::new()
                    .icon(tray_icon)
                    .menu(&menu)
                    .tooltip("Nonton Bareng")
                    // Handle right click
                    .on_menu_event(move |app_handle, event| {
                        match event.id().as_ref() {
                            "quit" => app_handle.exit(0), // Exit App
                            "show_app" => {
                                if let Some(window) = app_handle.get_webview_window("main") {
                                    let _ = window.show();
                                    let _ = window.set_focus();
                                }
                            },
                            _ => {}
                        }
                    })
                    // Handle click 
                    .on_tray_icon_event(|tray, event| {
                        if let TrayIconEvent::Click { button: MouseButton::Left, .. } = event {
                            let app = tray.app_handle();
                            if let Some(window) = app.get_webview_window("main") {
                                if window.is_visible().unwrap_or(false) {
                                    let _ = window.hide();
                                } else {
                                    let _ = window.show();
                                    let _ = window.set_focus();
                                }
                            }
                        }
                    })
                    .build(app)?;
            }

            Ok(())
        })
        // Handle close to tray (Hanya Desktop)
        .on_window_event(|window, event| {
            #[cfg(desktop)]
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "main" {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error running app");
}
