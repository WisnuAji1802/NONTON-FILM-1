use crate::model::{AppConfig, Audio};
use crate::helper::{resolv_path, generate_id};
use std::path::Path;
use std::fs;

fn process_audio(path: &Path, category: &str, list: &mut Vec<Audio>) {
    let filename = path.file_name().unwrap().to_string_lossy().to_string();
    
    let relative_path = if category == "Uncategorized" {
        filename.clone()
    } else {
        format!("{}/{}", category, filename)
    };

    let id = generate_id(&relative_path); 

    list.push(Audio { 
        id,
        title: path.file_stem().unwrap().to_string_lossy().to_string(),
        category: category.to_string(),
        filename,
        path_id: relative_path,
    });
}

fn is_audio_file(path: &Path) -> bool {
    path.extension()
        .map(|e| {
            [
                "mp3", "flac", "wav", "m4a", "ogg", "aac", "wma"
            ].contains(&e.to_string_lossy().to_lowercase().as_str())
        })
        .unwrap_or(false)
}

pub fn scan_audios(config: &AppConfig) -> Vec<Audio> {
    let mut audios = Vec::new();
    
    let root_path = resolv_path(&config.audio_path); 
    
    if let Ok(entries) = fs::read_dir(&root_path) {
        for entry in entries.flatten() {
            let path = entry.path();

            if path.is_dir() {
                let cat_name = path.file_name().unwrap().to_string_lossy().to_string();
                
                if let Ok(subs) = fs::read_dir(&path) {
                    for sub in subs.flatten() {
                        if is_audio_file(&sub.path()) {
                            process_audio(&sub.path(), &cat_name, &mut audios);
                        }
                    }
                }
            } else {
                if is_audio_file(&path) {
                    process_audio(&path, "Uncategorized", &mut audios);
                }
            }
        }
    }
    audios
}
