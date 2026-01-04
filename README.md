# Nonton Bareng

Simple server for local streaming videos

# Build
```sh
cargo build --release
```

# Configuration
For Configuration can read more [Rocket.toml](https://rocket.rs/guide/v0.5/configuration/#rocket-toml)

# Endpoint
```
/api/videos -> List all videos
/api/thumb/<id> -> Thumbnail image
/stream/video/<category>/<file..> -> Stream video
```

# Note:
- for run as service use full path in Config.toml
