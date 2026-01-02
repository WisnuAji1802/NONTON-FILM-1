use rocket::serde::{Serialize, Deserialize};

#[derive(Deserialize, Clone)]
pub struct AppConfig {
    pub video_path: String,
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
