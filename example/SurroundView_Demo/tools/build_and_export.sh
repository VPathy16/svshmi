#!/usr/bin/env bash
set -euo pipefail

# Production build, verification, and export pipeline for SurroundView_Demo (1.0.0)
GODOT_BIN="${GODOT:-godot}"

echo "[1/6] Building & testing C++17 HardwareBuffer camera library..."
if command -v cmake >/dev/null 2>&1; then
  CMAKE_ARGS=(-DCMAKE_BUILD_TYPE=Release)
  if [ -n "${GODOT_CPP_DIR:-}" ]; then CMAKE_ARGS+=(-DGODOT_CPP_DIR="$GODOT_CPP_DIR"); fi
  cmake -S native/hwbuffer_camera -B native/hwbuffer_camera/build "${CMAKE_ARGS[@]}"
  cmake --build native/hwbuffer_camera/build --parallel
  ctest --test-dir native/hwbuffer_camera/build --output-on-failure
else
  echo "cmake not found; skipping native/hwbuffer_camera build."
fi

echo "[2/6] Building C# assembly (-p:TreatWarningsAsErrors=true)..."
dotnet build -nologo -p:TreatWarningsAsErrors=true

echo "[3/6] Running automated runtime verification suite (JUnit XML)..."
"$GODOT_BIN" --headless --path . --import >/dev/null 2>&1 || true
"$GODOT_BIN" --headless --path . res://tools/verification_suite.tscn

echo "[4/6] Verifying feature dependency isolation..."
"$GODOT_BIN" --headless --path . --script tools/CheckDependencies.cs

echo "[5/6] Exporting modular feature packs (.pck)..."
"$GODOT_BIN" --headless --path . --script tools/ExportFeaturePacks.cs

echo "[6/6] Exporting configured deployment targets..."
dotnet build -c ExportRelease -nologo -p:TreatWarningsAsErrors=true
mkdir -p build/android && "$GODOT_BIN" --headless --path . --export-release "Android Automotive" "build/android/SurroundView_Demo-1.0.0.apk"
mkdir -p build/linux && "$GODOT_BIN" --headless --path . --export-release "Linux IVI" "build/linux/SurroundView_Demo.x86_64"

echo "Done. Artifacts and JUnit verification evidence written under build/"
