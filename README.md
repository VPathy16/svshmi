# SVS HMI Studio — Automotive Surround View HMI & C++17 HardwareBuffer Builder

A production-grade desktop engineering studio (**Vite + TypeScript + React + Electron + Three.js**) and **100% C# (.NET 10) Godot 4.8 + C++17** project generator for automotive Surround View Systems (SVS) — zero GDScript. Built with real camera video ingestion via **HardwareBuffer / DMA-BUF**, a **3D orbital surround view bowl** enabled by default alongside 2D feeds, AVM/BVM mirror overlays, Early RVC, safety watchdogs, thread-safe platform bridges, and Tesla-inspired OLED night/day themes.

![3D Orbital Surround View HMI in Godot 4.8 C#](docs/images/hmi_3d_surround.png)

Everything runs **100% offline** with bundled assets, JSZip, Three.js, and Manrope typography.

## Live HMI Walkthrough

24-second recording of the generated pure-C# Godot 4.8 HMI (`example/SurroundView_Demo/`): Standby → Open HMI → 2D camera ring selection → 3D orbital bowl presets & drag orbit with live wheel steering → BVM blind-spot mirror & turn indicator → Reverse AVM + left camera fault degradation → Settings toggles & brightness slider.

![SVS HMI Live Demo — 2D/3D Orbit, Camera Selection, BVM/AVM, Fault & Settings](docs/media/svs_hmi_demo.gif)

[Download full-resolution 1920×720 30 fps MP4](docs/media/svs_hmi_demo.mp4)

## Visual Showcase

Captured directly from the generated pure-C# Godot 4.8 project (`example/SurroundView_Demo/`) at `1920×720`:

| 2D Front Camera & 360° Top View | Rear Reverse + AVM Overlay + Left Camera Fault |
| --- | --- |
| ![2D Front Camera and 360° Top View](docs/images/hmi_2d_front.png) | ![Rear Camera with AVM Overlay and Left Camera Fault](docs/images/hmi_camera_fault.png) |
| Live front view with `1 m / 2 m / 3 m` guidelines, ultrasonic `Obstacle 1.2 m` chip, `4/4 CAM` health badge, and matched 360° Top View arcs. | Active reverse (`R`) state with Around View Mirror overlay, `▲ 3/4 FAULT` chip, red `LEFT FAULT` BEV sector blackout, and `DEGRADED` safety banner. |

## What is in this repository

| Path | Description |
| --- | --- |
| `src/` | React + TypeScript Studio UI: Three.js 3D orbital surround view & live 2D video/webcam HMI preview (`src/lib/hmiRenderer.ts`), HardwareBuffer C++ inspector, scenario & fault simulator, C++/C# diff browser, and readiness/build console |
| `electron/` | Electron desktop main & preload processes: native local folder export, `.spec.json` dialogs, `dotnet`/`godot` toolchain detection, and streaming build runner |
| `builder/generator.js` | Shared v5.0.0 UMD generator core (spec in → 100% C# Godot 4.8 `.NET` + C++17 HardwareBuffer project out) |
| `assets/feeds/` | Matched courtyard surround camera frames (`front.jpg`, `rear.jpg`, `left.jpg`, `right.jpg`, `bev_top.jpg`) |
| `assets/env/` | Equirectangular studio softbox IBL (`studio_ibl.jpg`) for PBR clearcoat and glass reflections |
| `assets/vehicle/` | Standardized 2024 Tesla Model 3 Highland PBR GLB (`car_suv.glb`), matched top-down sprite (`car_top_suv.png`), and CC-BY-4.0 attribution (`ATTRIBUTION.md`) |
| `assets/fonts/` | Bundled Manrope typeface (SIL Open Font License, `OFL.txt`) |
| `docs/images/` | Showcase screenshots captured from the generated Godot 4.8 C# project |
| `docs/media/` | Animated walkthrough GIF and full-res `1920×720` MP4 demo video of the Godot 4.8 C# HMI |
| `tools/` | Node, C#, and shell CLI tools (`gen_cli.js`, `fuzz_cli.js`, `zip_cli.js`, `CaptureDriver.cs`, `capture.tscn`, `shoot.sh`, `verify.sh`) |
| `tests/` | Automated Node test suite verifying presets, validation, feature isolation, zero `.gd` output, multi-variant `dotnet build`, and C++17 CMake compilation |
| `example/SurroundView_Demo/` | Reference pure-C# Godot 4.8 .NET + C++17 HardwareBuffer project generated from the default v5.0.0 spec |
| `packages/Godot_Guidelines_On_Plane/` | Standalone zero-dependency Godot 4 package (`parking_guidelines_plane.gdshader` + `ParkingGuidelinesOnPlane.cs` + `guidelines_on_plane.tscn`) rendering static & dynamic Ackermann parking guidelines on a 3D `PlaneMesh` |

## Run the Desktop Studio

```sh
npm install
npm run desktop:dev       # Launches the Electron desktop app (Linux / macOS / Windows)
```

Or run in Vite dev mode:

```sh
npm run dev               # Vite dev server
```

Package standalone desktop installers (`AppImage`/`.deb`, `.dmg`, `.exe`):

```sh
npm run desktop:dist
```

## 3D Orbital Bowl & Vehicle Visualization

- **C² Bowl Geometry (`BowlMeshBuilder.cs`)**: Procedural `48×128` radial ring mesh with a flat parking floor (`FloorRadiusM = 5.0 m`) that transitions smoothly into a curved rim wall (`RimRadiusM = 10.5 m`, `BowlHeightM = 3.4 m`, `pow(climb, 2.2)` profile).
- **Seamless Angular-Sector Shader (`bowl_projection.gdshader`)**: Projects all four camera feeds in car space with corner-diagonal feathering, per-camera radial lens distortion (`k1`), faulted-sector blackout with highlighted live neighbor seam edges, and a superellipse underbody ambient-occlusion contact shadow.
- **Studio Softbox IBL (`assets/env/studio_ibl.jpg`)**: Equirectangular studio lighting drives crisp clearcoat paint, obsidian tinted glass, and metallic alloy reflections in both Godot 4.8 and the Studio's Three.js preview.
- **2024 Model 3 Highland PBR Vehicle (`car_suv.glb`)**: Runtime-tuned Pearl White Multi-Coat clearcoat, tinted glass, DRL headlamps, taillights, live front-wheel steering synced to `VehicleSignals.SteeringAngle`, and `1.5 Hz` blinking turn indicators synced to `VehicleSignals.TurnIndicator`.
- **Flat Static & Dynamic 3D Guidelines (`View3D.cs`)**: Ground-hugging Red/Amber/Green distance rails with dashed rungs paired with a curved Ackermann steering corridor that flips automatically between `Drive` and `Reverse`.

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

## Pure C# (.NET 10) Generated Architecture & Production Capabilities

All generated runtime, feature, shell, and tool scripts are **100% C# (`GodotSharp 4.8.0`)** with zero GDScript:

- **Autoload Singletons (`project.godot`)**:
  - `HmiTheme` (`ThemeFonts.cs`) — Bundled Manrope fonts and OLED-first night/day HMI theme tokens.
  - `SignalHub` (`SignalHub.cs`) — Typed `VehicleSignals`, `CameraSignals`, and `SensorSignals`, `ConcurrentQueue<Action>` thread-safe ingestion (`SignalHub.Instance.Post(...)`), range clamping / `NaN`/`Infinity` rejection, vehicle bus staleness watchdog (`SignalTimeoutMs = 1000`), and bounded diagnostic fault ring buffer (`MaxFaultHistory = 32`).
  - `CameraPipeline` (`CameraPipeline.cs`) — HardwareBuffer / GDExtension frame binding (zero-copy `ExternalTexture` with automatic CPU `ImageTexture` fallback), camera freeze watchdog, and automatic `MockPlayer` handoff on first real frame.
  - `ViewState` (`ViewState.cs`) — Hardened HMI lifecycle state machine with explicit `HmiMode` (`Standby`, `Open`, `ReverseHold`, `EarlyRvc`, `Degraded`), speed-lockout hysteresis (`15 km/h` close / `12 km/h` reopen), `4.0 s` reverse-exit hold timer, and degraded safety banner coordination.
  - `MockPlayer` (`MockPlayer.cs`) — Built-in telemetry and courtyard video playback driver for offline simulation.
- **Isolated Feature Modules (`features/`)**: `View2D`, `View3D`, `AroundMirror`, `BlindMirror`, `EarlyRvc`, and `SettingsView` — addressed strictly by scene path so each feature can ship as its own `.pck` pack.
- **Per-Camera JSON Calibration (`common/camera/calibration.json`, `CameraCalibration.cs`)**: Independent height, pitch, FOV, outset, and radial lens distortion (`k1`) per camera, with optional runtime override via `user://camera_calibration.json`.
- **Diagnostics HUD (`common/diagnostics/`)**: Press `F12` at runtime to toggle the live engineering diagnostics overlay and fault history log.
- **Headless C# Tooling, Automated Verification & Delivery (`tools/`, `deploy/`)**: `RunVerificationSuite.cs` + `verification_suite.tscn` (spec-aware headless Godot 4.8 C# verification runner emitting JUnit XML & Markdown evidence reports), `CheckDependencies.cs` (verifies zero cross-feature coupling), `ExportFeaturePacks.cs` (exports isolated `.pck` feature packs), `deliver.sh` (one-command C++17 CTest + `.NET` `-warnaserror` + Godot JUnit + SHA-256 release gate), `build_and_export.sh`, `export_presets.cfg`, `deploy/deployment_manifest.json`, and `deploy/traceability_matrix.md` / `.json`.

## Automated Verification, ASPICE Traceability & One-Command Delivery

Every specification change in SVS HMI Studio automatically generates self-verifying tests, bidirectional traceability, and CI delivery gates:

- **ASPICE `SWE.1–SWE.6` Requirements Traceability Matrix** ([`example/SurroundView_Demo/deploy/traceability_matrix.md`](example/SurroundView_Demo/deploy/traceability_matrix.md)): Maps `100%` of active requirements and attached PRDs (`docs/<feature>/*`) to generated C#/C++/shader source files and automated test IDs (`TC-*`).
- **Headless Godot 4.8 C# Runtime Verification Suite** ([`example/SurroundView_Demo/tools/RunVerificationSuite.cs`](example/SurroundView_Demo/tools/RunVerificationSuite.cs)): Exercises architectural isolation (`TC-ARCH-001`), signal freshness contracts (`TC-SIG-001`), `NaN`/`±Infinity`/range clamping & OOB guards (`TC-SIG-002`), 4-thread `SignalHub.Post` concurrent queue draining & exact `128-op/frame` budget (`TC-THR-001`), `ViewState` speed hysteresis / reverse hold / `EarlyRvc` state machine (`TC-SM-001..002`), fault ring-buffer cap & bus timeout watchdog (`TC-WDG-001`), 4-camera optical calibration (`TC-CAL-001`), and live `SceneTree` rendering of every enabled feature and `shell/main.tscn` (`TC-UI-*`), outputting **`build/reports/junit_results.xml`** and **`build/reports/verification_report.md`**.
- **Native C++17 Multi-Threaded & Zero-FD-Leak Test Suite** ([`example/SurroundView_Demo/native/hwbuffer_camera/tests/test_camera_buffer_hub.cpp`](example/SurroundView_Demo/native/hwbuffer_camera/tests/test_camera_buffer_hub.cpp)): Runs via `ctest` (`-Wall -Wextra -Werror`), verifying `20,000` concurrent 4-camera frames (`AHardwareBuffer*`, `DMA-BUF fd`, `RGBA8888`, `extern "C"` ABI) and `0` file-descriptor leaks across `2,000` `dup`/`close` overwrites.
- **19-Variant Torture Matrix**: Verified across `9` named specification presets + `10` randomized fuzz variants (`19/19` passing `-p:TreatWarningsAsErrors=true` and `1,624` live Godot 4.8 runtime assertions with `0` failures).

```sh
# Studio & generator test suite (zero-.gd, C++17 CTest, 4-preset dotnet -warnaserror, traceability, drift & live deliver.sh gate)
npm test
npm run typecheck
npm run build
npm run build:electron
npm run sync:example

# Run the one-command automated delivery gate on any exported project
cd example/SurroundView_Demo
export GODOT=/path/to/Godot_v4.8-stable_mono_linux.x86_64
bash tools/deliver.sh

# Full 19-variant generator & headless Godot 4.8 verification matrix
cd ../..
node tools/gen_cli.js /tmp/gb_out
node tools/fuzz_cli.js /tmp/gb_fuzz 10
bash tools/verify.sh /tmp/gb_out 30
bash tools/verify.sh /tmp/gb_fuzz 20
```

## Licences & Attribution

- **Typography**: The Manrope typeface is licensed under the SIL Open Font License (`assets/fonts/OFL.txt`).
- **3D Vehicle Asset (`assets/vehicle/car_suv.glb`)**: *"2024 Tesla Model 3"* by **RBLXSupercars** (https://sketchfab.com/3d-models/2024-tesla-model-3-fd22be415215453693d67e33aa7812d0), licensed under [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). See [`assets/vehicle/ATTRIBUTION.md`](assets/vehicle/ATTRIBUTION.md) for modifications and attribution details. *Tesla and Model 3 are trademarks of Tesla, Inc. This project is not affiliated with or endorsed by Tesla, Inc.*
- **Environment & Surround Feeds**: The studio softbox IBL (`assets/env/studio_ibl.jpg`), matched courtyard surround camera frames (`assets/feeds/`), and top-down vehicle sprite (`assets/vehicle/car_top_suv.png`) were generated and rendered for this project.
