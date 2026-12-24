# Godot 4 Package — Static & Dynamic Parking Guidelines on a Plane (Shader + C#)

Standalone, zero-dependency **GPU SDF Shader (`parking_guidelines_plane.gdshader`) + C# Controller (`ParkingGuidelinesOnPlane.cs`) + Godot Scene (`guidelines_on_plane.tscn`)** rendering automotive **Static (Red / Amber / Green distance rails + dashed cross-rungs)** and **Dynamic (Ackermann circular-arc trajectory ribbon, outer rails & center ticks)** flat on a 2-triangle `PlaneMesh`.

---

## Files to Copy Into Any Godot 4 Project

Copy **`addons/parking_guidelines/`** into your Godot 4 project:

| File | Role |
| --- | --- |
| `addons/parking_guidelines/parking_guidelines_plane.gdshader` | Analytical GPU SDF spatial shader (razor-sharp `fwidth` anti-aliasing, zero CPU mesh rebuilds, works in **any** Godot 4 project even without C#) |
| `addons/parking_guidelines/ParkingGuidelinesOnPlane.cs` | Strongly-typed C# `[Tool]` `MeshInstance3D` controller exposing Inspector sliders & runtime properties |
| `addons/parking_guidelines/guidelines_on_plane.tscn` | Ready-to-instance single-node `MeshInstance3D` (`PlaneMesh` + `ShaderMaterial` + `ParkingGuidelinesOnPlane.cs`) |

---

## Quick Usage in C#

1. Drag **`res://addons/parking_guidelines/guidelines_on_plane.tscn`** into your 3D vehicle or camera scene at `Y = 0` (or `0.01 m` above your ground/bowl mesh).
2. Update steering angle and direction at runtime:

```csharp
var guidelines = GetNode<ParkingGuidelinesOnPlane>("GuidelinesOnPlane");
guidelines.SteeringAngleDeg = steeringWheelDeg; // -540..+540 (+ = left turn)
guidelines.ReverseDirection = isReverseGear;    // false = -Z forward, true = +Z reverse

// Optional: hide the dark plane fill so ONLY the glowing guidelines float over your own 3D floor/bowl:
guidelines.ShowGroundPlane = false;
```

### Using the Shader Directly Without C#

Attach `parking_guidelines_plane.gdshader` to a `ShaderMaterial` on any `MeshInstance3D` (`PlaneMesh`) and set shader uniforms from any script or animation:

```gdscript
material_override.set_shader_parameter("steering_angle_deg", 240.0)
material_override.set_shader_parameter("show_ground_plane", false)
```

---

## Run This Package Standalone

```sh
cd packages/Godot_Guidelines_On_Plane
dotnet build
godot --path .
```
