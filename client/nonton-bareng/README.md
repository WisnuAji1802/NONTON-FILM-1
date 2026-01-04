# Setup
## Seting IP server
**src/main.js**

```js
const API_BASE = 'http://192.168.100.106:8000'; 
```


# Android
- [Setup Android](https://nesstero.gitlab.io/catatan/setup-android-dev-for-tauri/)
## allow ip server
**gen/android/app/src/main/res/xml/network_security_config.xml**

```
<domain includeSubdomains="false">192.168.100.106</domain>
```

# Build
```sh
cargo install tauri-cli
```

## Desktop
```sh
cargo tauri build --no-bundle
```

## Android
```sh
cargo tauri android build --apk
```
