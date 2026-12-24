# Godot 4 Package — Static & Dynamic Parking Guidelines on a Plane (OpenGL / GL Compatibility — No Vulkan)

Standalone, zero-dependency **OpenGL / GLES 3.0 (`gl_compatibility`)** parking guidelines package rendering automotive **Static (Red / Amber / Green distance rails + dashed cross-rungs)** and **Dynamic (Ackermann circular-arc trajectory ribbon, outer rails & center ticks)** on a `64×64` subdivided `PlaneMesh` — **zero Vulkan required**.

**All fisheye & curvature controls live 100% on the guideline plane — your background/reference camera image plane stays completely untouched.**

---

## Option A — Single-File `.tres` Drop-In (Zero C#, Zero External Paths, No Vulkan)

If you just want to drag-and-drop a `.tres` resource into **any** Godot 4 `gl_compatibility` (OpenGL 3.3 / OpenGL ES 3.0) project:

| Self-Contained `.tres` File | How to Use in Godot 4 Inspector |
| --- | --- |
| `addons/parking_guidelines/parking_guidelines_mesh.tres` | Drop directly onto **`MeshInstance3D → Mesh`**. Includes both the `64×64` subdivided `10m × 10m` `PlaneMesh` and the embedded `ShaderMaterial` (`show_ground_plane = false`, `fisheye_enabled = true`). |
| `addons/parking_guidelines/parking_guidelines_material.tres` | Drop directly onto **`Material Override`** (or `Surface Material Override / 0`) of your existing guideline `PlaneMesh` (set `Subdivide Width = 64`, `Subdivide Depth = 64` for smooth camera-space fisheye vertex warp, or use `plane_barrel_bow` / `plane_crossbar_curve` even on a 2-triangle plane). |

---

## Option B — Pure Standalone OpenGL ES 3.0 GLSL (`#version 300 es`, No Vulkan)

For raw OpenGL ES 3.0 / OpenGL 3.3 / WebGL2 pipelines outside Godot (embedded Linux, Android, QNX, Qt):

| Pure GLES 3.0 File | Stage |
| --- | --- |
| `glsl/parking_guidelines_gles300.vert` | `#version 300 es` vertex shader (`a_position`, `u_model_view`, `u_projection`, and camera-space fisheye warp) |
| `glsl/parking_guidelines_gles300.frag` | `#version 300 es` fragment shader (analytical SDF static Red/Amber/Green rails, Ackermann steering trajectory, and plane-local curvature trim) |

---

## Option C — Full Addon Folder (`.gdshader` + C# `[Tool]` Controller + `.tscn`)

Copy **`addons/parking_guidelines/`** into your Godot 4 project:

| File | Role |
| --- | --- |
| `addons/parking_guidelines/parking_guidelines_plane.gdshader` | Analytical GPU SDF spatial shader (`gl_compatibility` OpenGL — no Vulkan) with **Fisheye Vertex Warp (`vertex()`)** + **Local Plane Curve Trim (`fragment()`)** |
| `addons/parking_guidelines/ParkingGuidelinesOnPlane.cs` | Strongly-typed C# `[Tool]` `MeshInstance3D` controller exposing Inspector sliders & runtime properties |
| `addons/parking_guidelines/guidelines_on_plane.tscn` | Ready-to-instance single-node `MeshInstance3D` (`64×64` `PlaneMesh` + `ShaderMaterial` + `ParkingGuidelinesOnPlane.cs`) |

---

## Matching a Fisheye-Distorted Camera Image (Without Touching the Image Plane)

1. Turn off the dark plane background so **only the floating guidelines** draw over your image:
   - `show_ground_plane = false` (`ShowGroundPlane = false` — already `false` by default in both `.tres` files)
2. Enable fisheye bending on the guideline material / node:
   - **Optical Fisheye Vertex Warp (`Fisheye Distortion` group):**
     - `fisheye_enabled = true`
     - `fisheye_equidistant` (`0.0 .. 1.0`, default `0.65`) — blends from pinhole to equidistant fisheye (`r = f · θ`)
     - `fisheye_k1` (`-0.65 .. +0.65`, default `-0.18`) — primary barrel (`< 0`) / pincushion (`> 0`) curvature
     - `fisheye_k2` (`-0.50 .. +0.50`, default `0.03`) — outer-corner curl fine-tuning
     - `fisheye_principal_offset` (`Vector2`) — shifts optical distortion center `(cx, cy)` on screen
     - `fisheye_vertical_scale` (`0.5 .. 1.5`) — vertical stretch/squash trim
   - **Direct Plane-Local Curve Trim (`Plane Curve Trim` group — works even on an un-subdivided 2-triangle plane or orthographic camera):**
     - `plane_barrel_bow` (`-0.8 .. +0.8`) — bows left/right rails outward (`+`) or inward (`-`)
     - `plane_crossbar_curve` (`-0.8 .. +0.8`) — curves horizontal distance crossbars
     - `plane_far_taper` (`-0.6 .. +0.6`) — widens or narrows the far end of the corridor

---

## Run Interactive Preview Standalone (OpenGL3 Compatibility)

```sh
cd packages/Godot_Guidelines_On_Plane
dotnet build
godot --rendering-driver opengl3 --path .
```
