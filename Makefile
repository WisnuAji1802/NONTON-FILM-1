PROJECT_NAME := $(shell grep -m 1 '^name =' Cargo.toml | sed 's/.*= "\(.*\)"/\1/')

TARGET_DIR := target/release

BINARY := $(TARGET_DIR)/$(PROJECT_NAME)

INSTALL_DIR := $(HOME)/.local/bin

.DEFAULT_GOAL := build

.PHONY: all build install uninstall clean

all: build

build:
	@echo "Building $(PROJECT_NAME) in release mode..."
	@cargo build --release
	@echo "Build finished: $(BINARY)"

install: build
	@echo "Stopping any running instance of $(PROJECT_NAME)..."
	-@pkill -f $(PROJECT_NAME)
	@echo "Installing $(BINARY) to $(INSTALL_DIR)..."
	@install -D -m 755 $(BINARY) $(INSTALL_DIR)/$(PROJECT_NAME)
	@echo "$(PROJECT_NAME) installed successfully!"
	@echo "Restarting $(PROJECT_NAME) in the background..."
	@nohup $(INSTALL_DIR)/$(PROJECT_NAME) >/dev/null 2>&1 &

uninstall:
	@echo "Stopping any running instance of $(PROJECT_NAME)..."
	-@pkill -f $(PROJECT_NAME)
	@echo "Uninstalling $(PROJECT_NAME) from $(INSTALL_DIR)..."
	@rm -f $(INSTALL_DIR)/$(PROJECT_NAME)
	@echo "Uninstallation complete."

clean:
	@echo "Cleaning up build artifacts..."
	@cargo clean
	@echo "Clean complete."
