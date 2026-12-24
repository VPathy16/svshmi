# ASPICE Requirements Traceability Matrix — SurroundView_Demo

- **Project / Package**: `SurroundView_Demo` (`com.oem.svshmi` v1.0.0+1)
- **Generator**: SVS HMI Studio 5.0.0 (Godot 4.8 .NET / net10.0)
- **Active Requirements Traced**: **15** (100% mapped to automated verification)
- **Automated Verification Cases**: **19** (`tools/RunVerificationSuite.cs` + C++17 `svs_hwbuffer_tests`)

## Bidirectional Traceability (`SWE.1 <-> SWE.3 <-> SWE.6`)

| Req ID | ASPICE | Requirement Specification | Source Spec / PRD | Implementation Artifact (SWE.3) | Automated Test ID (SWE.4-SWE.6) |
| --- | --- | --- | --- | --- | --- |
| `REQ-ARCH-001` | SWE.2 | **Feature-Slice Architectural Isolation** — Each feature under res://features/<id>/ shall reference only its own directory and res://common/, with zero cross-feature or res://shell/ dependencies. | `SurroundView_Demo.spec.json` | `tools/CheckDependencies.cs`<br>`features/view_2d/view_2d.tscn`<br>`features/view_3d/view_3d.tscn`<br>`features/around_mirror/around_mirror.tscn`<br>`features/blind_mirror/blind_mirror.tscn`<br>`features/settings/settings.tscn` | `TC-ARCH-001` |
| `REQ-SIG-001` | SWE.1 / SWE.3 | **Typed Signal Contracts & Freshness Tracking** — SignalHub autoload shall expose typed signal groups (VehicleSignals, CameraSignals, SensorSignals) with monotonic LastUpdatedMsec timestamps and SignalQuality state recovery via Touch(). | `SurroundView_Demo.spec.json` | `common/signals/SignalHub.cs`<br>`common/signals/SignalQuality.cs`<br>`common/signals/VehicleSignals.cs`<br>`common/signals/CameraSignals.cs`<br>`common/signals/SensorSignals.cs` | `TC-SIG-001` |
| `REQ-SAF-001` | SWE.1 / SWE.4 | **NaN/Infinity Rejection, Physical Clamping & Bounds Safety** — All enabled floating-point signal setters shall reject NaN and +/-Infinity and clamp inputs to physical limits; indexed array getters/setters shall guard out-of-bounds indices. | `SurroundView_Demo.spec.json` | `common/signals/VehicleSignals.cs`<br>`common/signals/CameraSignals.cs`<br>`common/signals/SensorSignals.cs` | `TC-SIG-002` |
| `REQ-IPC-001` | SWE.2 / SWE.4 | **Lock-Free Background Middleware Marshaling** — SignalHub.Post() and PlatformBridge (android_vhal) shall marshal concurrent background thread updates onto Godot's main loop with a bounded 128-operation/frame drain budget. | `SurroundView_Demo.spec.json` | `common/signals/SignalHub.cs`<br>`common/signals/PlatformBridge.cs` | `TC-THR-001` |
| `REQ-LCM-001` | SWE.1 / SWE.5 | **Automotive HMI Lifecycle State Machine** — ViewState shall enforce deterministic Standby/Open transitions, automatic Reverse gear activation, 4s reverse-exit hold countdown, speed lockout above 15 km/h with <= 12 km/h Schmitt-trigger hysteresis. | `SurroundView_Demo.spec.json` | `common/state/ViewState.cs`<br>`common/state/HmiMode.cs`<br>`common/state/PanelState.cs` | `TC-SM-001` |
| `REQ-SAF-002` | SWE.1 / SWE.6 | **Early Boot Rear-View Camera Preemption** — While Camera.EarlyRvc is active, ViewState shall enter HmiMode.EarlyRvc and display the rear feed (fill) while suppressing all non-essential shell chrome. | `SurroundView_Demo.spec.json` | `features/early_rvc/EarlyRvc.cs`<br>`features/early_rvc/early_rvc.tscn`<br>`common/state/ViewState.cs` | `TC-SM-002` |
| `REQ-SAF-003` | SWE.1 / SWE.5 | **Safety Degradation & Bounded Fault Ring Buffer** — SignalHub shall cap fault history at MaxFaultHistory=32, transition open HMI to HmiMode.Degraded on active camera fault, and detect vehicle bus staleness (1000 ms timeout). | `SurroundView_Demo.spec.json` | `common/signals/SignalHub.cs`<br>`common/state/ViewState.cs`<br>`shell/Main.cs` | `TC-WDG-001` |
| `REQ-CAL-001` | SWE.3 / SWE.4 | **Per-Camera Extrinsic & Optical Distortion Calibration** — CameraCalibration shall load validated 4-camera extrinsics, FOV (138 deg / 138 deg / 142 deg / 142 deg), and radial distortion k1 with user://camera_calibration.json runtime override. | `SurroundView_Demo.spec.json` | `common/camera/CameraCalibration.cs`<br>`common/camera/calibration.json` | `TC-CAL-001` |
| `REQ-HAL-001` | SWE.2 / SWE.4 | **Zero-Copy C++17 HardwareBuffer / DMA-BUF Video Ingestion & Frozen-Stream Watchdog** — svs::CameraBufferHub (dual_hal, NV12, 1280x800@30fps) shall support lock-safe multi-threaded latest-frame overwrite, ITU-R BT.709 NV12/YUYV conversion, CRC64 frozen-stream detection, and zero DMA-BUF file-descriptor leaks. | `SurroundView_Demo.spec.json` | `native/hwbuffer_camera/include/svs_camera_buffer_api.h`<br>`native/hwbuffer_camera/include/svs_vehicle_bus_api.h`<br>`native/hwbuffer_camera/src/camera_buffer_hub.cpp`<br>`native/hwbuffer_camera/src/hwbuffer_camera_server.cpp`<br>`native/hwbuffer_camera/tests/test_camera_buffer_hub.cpp` | `TC-CPP-001`, `TC-CPP-002`, `TC-CPP-003`, `TC-CPP-004`, `TC-CPP-005` |
| `REQ-FEAT-VIEW_2D` | SWE.1 / SWE.6 | **2D view Standalone Scene & Runtime Execution** — 2D view (features/view_2d/view_2d.tscn) shall instantiate cleanly against SignalHub/ViewState autoloads, process render frames without errors, and release cleanly. | `SurroundView_Demo.spec.json` | `features/view_2d/view_2d.tscn`<br>`features/view_2d/View2D.cs` | `TC-UI-VIEW_2D` |
| `REQ-FEAT-VIEW_3D` | SWE.1 / SWE.6 | **3D view Standalone Scene & Runtime Execution** — 3D view (features/view_3d/view_3d.tscn) shall instantiate cleanly against SignalHub/ViewState autoloads, process render frames without errors, and release cleanly. | `SurroundView_Demo.spec.json` | `features/view_3d/view_3d.tscn`<br>`features/view_3d/View3D.cs` | `TC-UI-VIEW_3D` |
| `REQ-FEAT-AROUND_MIRROR` | SWE.1 / SWE.6 | **Around view mirror Standalone Scene & Runtime Execution** — Around view mirror (features/around_mirror/around_mirror.tscn) shall instantiate cleanly against SignalHub/ViewState autoloads, process render frames without errors, and release cleanly. | `SurroundView_Demo.spec.json` | `features/around_mirror/around_mirror.tscn`<br>`features/around_mirror/AroundMirror.cs` | `TC-UI-AROUND_MIRROR` |
| `REQ-FEAT-BLIND_MIRROR` | SWE.1 / SWE.6 | **Blind view mirror Standalone Scene & Runtime Execution** — Blind view mirror (features/blind_mirror/blind_mirror.tscn) shall instantiate cleanly against SignalHub/ViewState autoloads, process render frames without errors, and release cleanly. | `SurroundView_Demo.spec.json` | `features/blind_mirror/blind_mirror.tscn`<br>`features/blind_mirror/BlindMirror.cs` | `TC-UI-BLIND_MIRROR` |
| `REQ-FEAT-SETTINGS` | SWE.1 / SWE.6 | **Settings Standalone Scene & Runtime Execution** — Settings (features/settings/settings.tscn) shall instantiate cleanly against SignalHub/ViewState autoloads, process render frames without errors, and release cleanly. | `SurroundView_Demo.spec.json` | `features/settings/settings.tscn`<br>`features/settings/SettingsView.cs` | `TC-UI-SETTINGS` |
| `REQ-UI-SHELL` | SWE.5 / SWE.6 | **Full Cockpit HMI Shell Integration** — Main shell (1920x720, left dock, night theme) shall integrate all enabled views, overlays, standby screen, and safety indicators. | `SurroundView_Demo.spec.json` | `shell/main.tscn`<br>`shell/Main.cs` | `TC-UI-SHELL` |

## Automated Evidence Reproduction

```sh
bash tools/deliver.sh
```

Produces:
- `build/reports/junit_results.xml` — Standard JUnit XML test report for CI/ALM ingestion
- `build/reports/verification_report.md` — Timestamped runtime verification evidence report
- `build/reports/delivery_summary.md` — End-to-end delivery gate status & artifact inventory
- `build/reports/SHA256SUMS.txt` — Cryptographic SHA-256 release manifest
