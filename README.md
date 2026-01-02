# Nonton Bareng

Simple server untuk streaming video local menggunakan frameworks [Rocket](https://rocket.rs/)

# Build
```sh
cargo build --release
```

# Endpoint
## /api/videos -> List all videos
## /api/thumb/<id> -> Thumbnail image
## /stream/video/<category>/<file..> -> Stream video

### Note:
- untuk run as service gunakan full path di Config.toml
