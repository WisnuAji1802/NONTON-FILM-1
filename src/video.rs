use std::path::Path;
use std::{fs, process::Command};

use crate::model::{AppConfig, Video};
use crate::helper::{resolv_path, generate_id};

fn ensure_thumbnail(video_path: &Path, cache_dir: &Path, video_id: &str) {
    let thumb_path = cache_dir.join(format!("{}.jpg", video_id));

    if !thumb_path.exists() {
        println!("Generating thumbnail for: {:?}", video_path.file_name());

        let _ = Command::new("ffmpeg")
            .arg("-i").arg(video_path)
            .arg("-ss").arg("00:01:00.000") // ambil img di menit pertama
            .arg("-vframes").arg("1") // ambil 1 frame
            .arg("-vf").arg("scale=360:-1") // resize lebar ke 360px
            .arg(&thumb_path)
            .output();
    }
}

fn process_video(path: &Path, category: &str, list: &mut Vec<Video>, cache_dir: &Path) {
    let filename = path.file_name().unwrap().to_string_lossy().to_string();
    let relative_path = if category == "Uncategorized" {
        filename.clone()
    } else {
        format!("{}/{}", category, filename)
    };

    let id = generate_id(&relative_path);

    ensure_thumbnail(path, cache_dir, &id);

    list.push(Video { 
        id: id.clone(),
        title: path.file_stem().unwrap().to_string_lossy().to_string(),
        category: category.to_string(),
        filename: filename,
        path_id: relative_path,
        thumbnail_url: format!("/api/thumb/{}", id)
    });
}

fn is_video_file(path: &Path) -> bool {
    path.extension()
        .map(|e| ["mp4", "mkv", "webm", "mov", "avi"].contains(&e.to_string_lossy().to_lowercase().as_str()))
        .unwrap_or(false)

}

// pub fn scan_videos(config: &AppConfig) -> Vec<Video> {
//     let mut videos = Vec::new();
//     let root_path = resolv_path(&config.video_path);
//     let cache_path = resolv_path(&config.thumbnail_cache);
//     
//     if let Err(e) = fs::create_dir_all(&cache_path) {
//         println!("Failed to create cache thumb dir: {}", e);
//         return videos;
//     }
//     // let _ = fs::create_dir(&cache_path);
//
//     if let Ok(entires) = fs::read_dir(&root_path) {
//         for entry in entires.flatten() {
//             let path = entry.path();
//
//             let(category, file_path) = if path.is_dir() {
//                 let cat_name = path.file_name().unwrap().to_string_lossy().to_string();
//                 if let Ok(subs) = fs::read_dir(&path) {
//                     for sub in subs.flatten() {
//                         if is_video_file(&sub.path()) {
//                             process_video(&sub.path(), &cat_name, &mut videos, &cache_path);
//                         }
//                     }
//                 }
//                 continue;
//             } else {
//                 ("Uncategorized".to_string(), path)
//             };
//
//             if is_video_file(&file_path) {
//                 process_video(&file_path, &category, &mut videos, &cache_path);
//             }
//         }
//     }
//     videos
// }
pub fn scan_videos(config: &AppConfig) -> Vec<Video> {
    let mut videos = Vec::new();
    let root_path = resolv_path(&config.video_path);
    let cache_path = resolv_path(&config.thumbnail_cache);
    
    if let Err(e) = fs::create_dir_all(&cache_path) {
        println!("Failed to create cache thumb dir: {}", e);
        return videos;
    }

    if let Ok(entries) = fs::read_dir(&root_path) {
        for entry in entries.flatten() {
            let path = entry.path();

            if path.is_dir() {
                let cat_name = path.file_name().unwrap().to_string_lossy().to_string();
                
                if let Ok(subs) = fs::read_dir(&path) {
                    for sub in subs.flatten() {
                        if is_video_file(&sub.path()) {
                            process_video(&sub.path(), &cat_name, &mut videos, &cache_path);
                        }
                    }
                }
            } else {
                if is_video_file(&path) {
                    process_video(&path, "Uncategorized", &mut videos, &cache_path);
                }
            }
        }
    }
    videos
}
