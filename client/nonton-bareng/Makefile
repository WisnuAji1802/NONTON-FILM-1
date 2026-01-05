APP_NAME=nonton-bareng
DISPLAY_NAME=Nonton Bareng
INSTALL_DIR=$(HOME)/.local/bin
APP_DIR=$(HOME)/.local/share/applications
ICON_DIR=$(HOME)/.local/share/icons/hicolor/512x512/apps
BINARY_PATH=src-tauri/target/release/$(APP_NAME)
ICON_SOURCE=src-tauri/icons/icon.png 

.PHONY: all build install uninstall clean

all: build

build:
	@echo "Building $(APP_NAME) in release mode..."
	@cargo tauri build --no-bundle
	@echo "Build finished: $(BINARY_PATH)"

install: build
	@echo "Installing $(APP_NAME) to $(INSTALL_DIR)..."
	@mkdir -p $(INSTALL_DIR)
	@mkdir -p $(APP_DIR)
	@mkdir -p $(ICON_DIR)
	
	@cp $(BINARY_PATH) $(INSTALL_DIR)/$(APP_NAME)
	@chmod +x $(INSTALL_DIR)/$(APP_NAME)
	
	@if [ -f $(ICON_SOURCE) ]; then \
		cp $(ICON_SOURCE) $(ICON_DIR)/$(APP_NAME).png; \
		echo "Icon installed."; \
	fi

	@echo "[Desktop Entry]" > $(APP_DIR)/$(APP_NAME).desktop
	@echo "Version=1.0" >> $(APP_DIR)/$(APP_NAME).desktop
	@echo "Type=Application" >> $(APP_DIR)/$(APP_NAME).desktop
	@echo "Name=$(DISPLAY_NAME)" >> $(APP_DIR)/$(APP_NAME).desktop
	@echo "Comment=Streaming Video Lokal" >> $(APP_DIR)/$(APP_NAME).desktop
	@echo "Exec=$(INSTALL_DIR)/$(APP_NAME)" >> $(APP_DIR)/$(APP_NAME).desktop
	@echo "Icon=$(APP_NAME)" >> $(APP_DIR)/$(APP_NAME).desktop
	@echo "Categories=Video;AudioVideo;Player;" >> $(APP_DIR)/$(APP_NAME).desktop
	@echo "Terminal=false" >> $(APP_DIR)/$(APP_NAME).desktop
	
	@echo "$(APP_NAME) Installed successfully with Desktop Entry"

uninstall:
	@echo "Uninstalling $(APP_NAME)..."
	@rm -f $(INSTALL_DIR)/$(APP_NAME)
	@rm -f $(APP_DIR)/$(APP_NAME).desktop
	@rm -f $(ICON_DIR)/$(APP_NAME).png
	@echo "Uninstallation complete."

clean:
	@echo "Cleaning up build artifacts..."
	@rm -rf src-tauri/target
	@echo "Clean complete."
