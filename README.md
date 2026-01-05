# Nonton Bareng
Simple server for local streaming videos

# Build
```sh
cargo build --release
```

# Run
```sh
nobar
```

- default ip is 0.0.0.0(localhost) and port is 8000
- for custom ip or port use --address <ip> --port <port>, use --help for more detail

# Configuarion
configuration file at **~/.config/nonton-bareng/Config.toml**

# Endpoint
```
/api/videos -> List all videos
/api/thumb/<id> -> Thumbnail image
/stream/video/<category>/<file..> -> Stream video
```

# Configuration Rocket.toml
For Configuration can read more [Rocket.toml](https://rocket.rs/guide/v0.5/configuration/#rocket-toml)

