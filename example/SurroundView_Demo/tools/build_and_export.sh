#!/usr/bin/env bash
set -euo pipefail

# Production build, verification, and export pipeline for SurroundView_Demo (1.0.0)
GODOT_BIN="${GODOT:-godot}"

echo "[1/5] Building C++17 HardwareBuffer camera library..."
if command -v cmake >/dev/null 2>&1; then
  CMAKE_ARGS=(-DCMAKE_BUILD_TYPE=Release)
  if [ -n "${GODOT_CPP_DIR:-}" ]; then CMAKE_ARGS+=(-DGODOT_CPP_DIR="$GODOT_CPP_DIR"); fi
  cmake -S native/hwbuffer_camera -B native/hwbuffer_camera/build "${CMAKE_ARGS[@]}"
  cmake --build native/hwbuffer_camera/build --parallel
else
  echo "cmake not found; skipping native/hwbuffer_camera build."
fi

echo "[2/5] Building C# signal & bridge assembly..."
dotnet build -c ExportRelease -nologo

echo "[3/5] Verifying feature dependency isolation..."
"$GODOT_BIN" --headless --path . --script tools/check_dependencies.gd

echo "[4/5] Exporting modular feature packs (.pck)..."
"$GODOT_BIN" --headless --path . --script tools/export_feature_packs.gd

echo "[5/5] Exporting configured deployment targets..."
mkdir -p build/android && "$GODOT_BIN" --headless --path . --export-release "Android Automotive" "build/android/SurroundView_Demo-1.0.0.apk"
mkdir -p build/linux && "$GODOT_BIN" --headless --path . --export-release "Linux IVI" "build/linux/SurroundView_Demo.x86_64"

echo "Done. Artifacts written under build/"
