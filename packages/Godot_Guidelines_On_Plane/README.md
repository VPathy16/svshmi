# Godot 4 Package — Static & Dynamic Parking Guidelines on a Plane (Shader + C# + Fisheye Warp)

Standalone, zero-dependency **GPU SDF Shader (`parking_guidelines_plane.gdshader`) + C# Controller (`ParkingGuidelinesOnPlane.cs`) + Godot Scene (`guidelines_on_plane.tscn`)** rendering automotive **Static (Red / Amber / Green distance rails + dashed cross-rungs)** and **Dynamic (Ackermann circular-arc trajectory ribbon, outer rails & center ticks)** on a `64×64` subdivided `PlaneMesh`.

**All fisheye & curvature controls live 100% on `GuidelinesOnPlane` (`parking_guidelines_plane.gdshader`) — your background/reference camera image plane stays completely untouched.**

---

## Files to Copy Into Any Godot 4 Project

Copy **`addons/parking_guidelines/`** into your Godot 4 project:

| File | Role |
| --- | --- |
| `addons/parking_guidelines/parking_guidelines_plane.gdshader` | Analytical GPU SDF spatial shader with built-in **Fisheye Vertex Warp (`vertex()`)** + **Local Plane Curve Trim (`fragment()`)** |
| `addons/parking_guidelines/ParkingGuidelinesOnPlane.cs` | Strongly-typed C# `[Tool]` `MeshInstance3D` controller exposing Inspector sliders & runtime properties |
| `addons/parking_guidelines/guidelines_on_plane.tscn` | Ready-to-instance single-node `MeshInstance3D` (`64×64` `PlaneMesh` + `ShaderMaterial` + `ParkingGuidelinesOnPlane.cs`) |

---

## Matching a Fisheye-Distorted Camera Image (Without Touching the Image Plane)

1. Instance **`res://addons/parking_guidelines/guidelines_on_plane.tscn`** in your 3D scene in front of / over your untouched camera image plane.
2. Turn off the dark plane background so **only the floating guidelines** draw over your image:
   - `ShowGroundPlane = false` (`shader_parameter/show_ground_plane = false`)
3. Enable fisheye bending on **`GuidelinesOnPlane`** in the Inspector:
   - **Optical Fisheye Vertex Warp (`Fisheye Distortion` group):**
     - `FisheyeEnabled = true`
     - `FisheyeEquidistant` (`0.0 .. 1.0`, default `0.65`) — blends from pinhole to equidistant fisheye (`r = f · θ`)
     - `FisheyeK1` (`-0.65 .. +0.65`, default `-0.18`) — primary barrel (`< 0`) / pincushion (`> 0`) curvature
     - `FisheyeK2` (`-0.50 .. +0.50`, default `0.03`) — outer-corner curl fine-tuning
     - `FisheyePrincipalOffset` (`Vector2`) — shifts optical distortion center `(cx, cy)` on screen
     - `FisheyeVerticalScale` (`0.5 .. 1.5`) — vertical stretch/squash trim
   - **Direct Plane-Local Curve Trim (`Plane Curve Trim` group — optional manual trim even if camera is orthographic/fixed):**
     - `PlaneBarrelBow` (`-0.8 .. +0.8`) — bows left/right rails outward (`+`) or inward (`-`)
     - `PlaneCrossbarCurve` (`-0.8 .. +0.8`) — curves horizontal distance crossbars
     - `PlaneFarTaper` (`-0.6 .. +0.6`) — widens or narrows the far end of the corridor

---

## Run Interactive Preview Standalone

```sh
cd packages/Godot_Guidelines_On_Plane
dotnet build
godot --path .
```
