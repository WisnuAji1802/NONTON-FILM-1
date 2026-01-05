// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/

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
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![ play_with_mpv ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
