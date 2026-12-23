# SVS HMI Studio — Production 2D Surround View HMI & C++ HardwareBuffer Builder

A production-grade desktop engineering studio (**Vite + TypeScript + React + Electron**) and **Godot 4.8 .NET + C++17** project generator for automotive Surround View Systems (SVS): real 2D camera video feeds via **HardwareBuffer / DMA-BUF**, mirror overlays (AVM/BVM), Early RVC, safety watchdogs, thread-safe platform bridges, and one-command target deployment (with optional 3D bowl disabled by default).

Everything runs **100% offline** with bundled assets, JSZip, and Manrope typography.

## What is in this repository

| Path | Description |
| --- | --- |
| `src/` | React + TypeScript Studio UI: HardwareBuffer C++ inspector, live 2D video/webcam HMI preview, scenario & fault simulator, C++/C#/GDScript diff browser, and readiness/build console |
| `electron/` | Electron desktop main & preload processes: native local folder export, `.spec.json` dialogs, `dotnet`/`godot` toolchain detection, and streaming build runner |
| `builder/generator.js` | Shared v5.0.0 UMD generator core (spec in → complete Godot 4.8 .NET + C++17 HardwareBuffer project out) |
| `assets/` | Mock surround camera frames and bundled Manrope typeface (SIL OFL) |
| `tools/` | Node and shell CLI tools (`gen_cli.js`, `fuzz_cli.js`, `zip_cli.js`, `verify.sh`, `shoot.sh`) |
| `tests/` | Automated Node test suite verifying presets, validation, feature isolation, C# bridge contracts, and CMake C++17 compilation |
| `example/SurroundView_Demo/` | Reference Godot 4.8 .NET + C++17 HardwareBuffer project generated from the default v5.0.0 spec |

## Run the Desktop Studio

```sh
npm install
npm run desktop:dev       # Launches the Electron desktop app (Linux / macOS / Windows)
```

Or run in local browser mode:

```sh
npm run dev               # Vite dev server on http://localhost:5173
```

Package standalone desktop installers (`AppImage`/`.deb`, `.dmg`, `.exe`):

```sh
npm run desktop:dist
```

## Real Video Feed via C++17 HardwareBuffer (`native/hwbuffer_camera/`)

Every generated project includes a standalone C++17 library (`libsvs_hwbuffer_core`) + `extern "C"` C ABI + Godot 4 GDExtension (`HardwareBufferCameraServer`) that **any external C++ class** (Android Automotive EVS / Camera2 NDK `AHardwareBuffer*`, Linux V4L2/GStreamer `DMA-BUF fd`, or raw CPU pixel frames) can call from any thread with zero Godot header dependency:

```cpp
#include "svs_camera_buffer_api.h"

svs::CameraBufferHub::instance().push_hardware_buffer(
    svs::CameraId::Rear, ahwb_ptr, 1280, 800,
    svs::PixelFormat::NV12, timestamp_ns);

svs::CameraBufferHub::instance().push_dmabuf(
    svs::CameraId::Front, dmabuf_fd, 1280, 800, stride_bytes, drm_fourcc,
    svs::PixelFormat::NV12, timestamp_ns);
```

## Production Capabilities Generated (v5.0.0)

- **Real Video HardwareBuffer Pipeline (`native/hwbuffer_camera/`, `camera_pipeline.gd`)**: Thread-safe latest-frame ring slots with zero-copy Godot `ExternalTexture` binding (and automatic CPU `ImageTexture` fallback), `extern "C"` C ABI for FFI/JNI/dlopen, and automatic `MockPlayer` handoff on first real frame.
- **Per-Camera Calibration (`common/camera/calibration.json`, `camera_calibration.gd`)**: Independent height, pitch, FOV, outset, and radial lens distortion (`k1`) per camera, with optional runtime override from `user://camera_calibration.json` without recompiling.
- **Safety Watchdogs & Thread-Safe Ingestion (`SignalHub.cs`, `SignalQuality.cs`, `PlatformBridge.cs`)**:
  - `ConcurrentQueue<Action>` (`SignalHub.Post(...)`) for thread-safe ingestion from native Android VHAL, Linux SOME/IP, or SocketCAN threads.
  - Physical range clamping and `NaN`/`Infinity` rejection on numeric setters.
  - Configurable vehicle bus staleness watchdog (`SignalTimeoutMs`) and camera frame-freeze watchdog (`CameraPipeline`, `FRAME_TIMEOUT_MS`), plus a bounded diagnostic fault ring buffer.
- **Hardened HMI State Machine (`ViewState`)**: Explicit `HmiMode` (`STANDBY`, `OPEN`, `REVERSE_HOLD`, `EARLY_RVC`, `DEGRADED`), speed-lockout hysteresis (`CLOSE_SPEED_KMH` / `REOPEN_SPEED_KMH`), reverse-exit hold countdown, and high-contrast Safety Degraded Banner.
- **Ready-to-Export Deployment**: Generates `export_presets.cfg` (Android Automotive AAOS, Linux IVI, Windows, macOS), `deploy/deployment_manifest.json`, and `tools/build_and_export.sh` (including CMake native build).

## Verification & Checks

```sh
npm test                  # Run automated generator, isolation & C++17 CMake compile-and-run test suite
npm run typecheck         # TypeScript check for Studio + Electron
npm run build             # Production Vite bundle
npm run sync:example      # Regenerate example/SurroundView_Demo from default spec
```

To verify generated variants end-to-end with `.NET 10` and `Godot 4.8 .NET`:

```sh
export GODOT=/path/to/Godot_v4.8-stable_mono_linux.x86_64
node tools/gen_cli.js /tmp/gb_out
node tools/fuzz_cli.js /tmp/gb_fuzz 10
bash tools/verify.sh /tmp/gb_out
```

## Licence of bundled material

The Manrope typeface is under the SIL Open Font License (`assets/fonts/OFL.txt`). The mock camera frames were rendered for this project.
