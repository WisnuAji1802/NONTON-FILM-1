use std::path::PathBuf;
use std::env;
use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};

pub fn resolv_path(path_str: &str) -> PathBuf {
    if path_str.starts_with("~/") || path_str == "~" {
        if let Ok(home) = env::var("HOME") {
            let path_without_tilde = &path_str[2..];
            return PathBuf::from(home).join(path_without_tilde);
        }
    }
    PathBuf::from(path_str)
}

pub fn generate_id(val: &str) -> String {
    let mut hasher = DefaultHasher::new();
    val.hash(&mut hasher);
    hasher.finish().to_string()
}
