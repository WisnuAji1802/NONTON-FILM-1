use serde::{Serialize, Deserialize};
use clap::Parser;

#[derive(Deserialize, Clone)]
pub struct AppConfig {
    pub video_path: String,
    pub audio_path: String,
    pub thumbnail_cache: String,
}

#[derive(Serialize)]
pub struct Video {
    pub id: String,
    pub title: String,
    pub category: String,
    pub filename: String,
    pub path_id: String,
    pub thumbnail_url: String,
}

#[derive(Serialize)]
pub struct Audio {
    pub id: String,
    pub title: String,
    pub category: String,
    pub filename: String,
    pub path_id: String,
}

#[derive(Parser)]
#[command(author, version, about, long_about = None)]
pub struct Args {
    // Workers
    #[arg(short, long, default_value_t = 1)]
    pub workers: usize,
    
    // Port
    #[arg(short, long, default_value_t = 8000)]
    pub port: u16,

    // IP Address
    #[arg(short, long, default_value = "0.0.0.0")]
    pub address: String,
}
