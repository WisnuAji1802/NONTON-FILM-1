#[macro_use] extern crate rocket;

mod model;
mod helper;
mod video;
mod audio;

use clap::Parser;
use std::fs;
use model::{Video, Audio, AppConfig, Args};
use video::scan_videos;
use audio::scan_audios;
use helper::resolv_path;
use std::path::{Path, PathBuf};
use rocket::fs::NamedFile;
use rocket::serde::json::Json;
use rocket::Config;

use rocket_seek_stream::SeekStream;


#[get("/music")]
fn music_list(config: &rocket::State<AppConfig>) -> Json<Vec<Audio>> {
    let music = scan_audios(config);
    Json(music)
}

#[get("/audio/<category>/<file..>")]
async fn stream_audio(category: &str, file: PathBuf, config: &rocket::State<AppConfig>) -> Option<SeekStream<'static>> {
    let root = Path::new(&config.audio_path);
    let audio_path = if category == "Uncategorized" {
        root.join(file)
    } else {
        root.join(category).join(file)
    };
    SeekStream::from_path(audio_path).ok()
}


#[get("/videos")]
fn video_list(config: &rocket::State<AppConfig>) -> Json<Vec<Video>> {
    // scan_videos(config);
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
    let args = Args::parse();

    let home_dir = home::home_dir().expect("Home directory not found");
    let config_dir = home_dir.join(".config/nobar");
    let config_path = config_dir.join("Config.toml");

    // Jika folder atau file tidak ada, buat secara otomatis
    if !config_path.exists() {
        fs::create_dir_all(&config_dir).expect("Failed to create config dir");
        
        let default_config = format!(
            "audio_path = \"{}/Music\"\nvideo_path = \"{}/Videos/Film\"\nthumbnail_cache = \"{}/Videos/thumbnails\"",
            home_dir.display(),
            home_dir.display(),
            home_dir.display()
        );
        
        fs::write(&config_path, default_config).expect("Failed to load Config.toml default");
        println!("New Config created at: {:?}", config_path);
    }

    let config_content = fs::read_to_string(&config_path)
        .expect("Failed to read Config.toml");
        
    let mut app_config: AppConfig = toml::from_str(&config_content)
        .expect("Config is not valid");

    let resolved_video = resolv_path(&app_config.video_path);
    app_config.video_path = resolved_video.to_string_lossy().to_string();

    let rocket_config = Config {
        cli_colors: false,
        workers: args.workers,
        keep_alive: 2,
        max_blocking: 200,
        port: args.port,
        address: args.address.parse().expect("IP Address is not valid"),
        ..if cfg!(debug_assertions) {
            Config::debug_default()
        } else {
            Config::release_default()
        }
    };

    let cors = rocket_cors::CorsOptions::default()
        .allowed_origins(rocket_cors::AllowedOrigins::all())
        .to_cors()
        .expect("CORS init failed");

    rocket::custom(rocket_config)
        .manage(app_config)
        .attach(cors)
        .mount("/api", routes![music_list, video_list, thumbnail])
        .mount("/stream", routes![stream_audio, stream_video])
}
