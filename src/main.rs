#[macro_use] extern crate rocket;

mod model;
mod video;

use model::{Video, AppConfig};
use video::{resolv_path, scan_videos};
use std::path::{Path, PathBuf};
use rocket::fs::NamedFile;
use rocket::serde::json::Json;

use rocket_seek_stream::SeekStream;


#[get("/videos")]
fn video_list(config: &rocket::State<AppConfig>) -> Json<Vec<Video>> {
    scan_videos(config);
    let videos = scan_videos(config);
    Json(videos)
}

#[get("/thumb/<id>")]
async fn thumbnail(id: &str, config: &rocket::State<AppConfig>) -> Option<NamedFile> {
    let cache_root = resolv_path(&config.thumbnail_cache);
    let cache_path = cache_root.join(format!("{}.jpg", id));
    NamedFile::open(cache_path).await.ok()
}

#[get("/video/<category>/<file..>")]
async fn stream_video(category: &str, file: PathBuf, config: &rocket::State<AppConfig>) -> Option<SeekStream<'static>> {
    let root = Path::new(&config.video_path);
    let video_path = if category == "Uncategorized" {
        root.join(file)
    } else {
        root.join(category).join(file)
    };
    // NamedFile::open(video_path).await.ok()
    SeekStream::from_path(video_path).ok()
}

#[launch]
fn rocket() -> _ {
    let config_content = std::fs::read_to_string("Config.toml")
        .expect("Gagal membaca file Config.toml");
        
    let mut app_config: AppConfig = toml::from_str(&config_content)
        .expect("Format Config salah");

    let resolved_video = resolv_path(&app_config.video_path);
    app_config.video_path = resolved_video.to_string_lossy().to_string();

    let cors = rocket_cors::CorsOptions::default()
        .allowed_origins(rocket_cors::AllowedOrigins::all())
        .to_cors()
        .expect("CORS init failed");

    rocket::build()
        .manage(app_config)
        .attach(cors)
        .mount("/api", routes![video_list, thumbnail])
        .mount("/stream", routes![stream_video])
}
