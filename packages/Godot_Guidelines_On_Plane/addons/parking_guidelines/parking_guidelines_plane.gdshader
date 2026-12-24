shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled;

// Standalone GPU SDF Static & Dynamic Ackermann Parking Guidelines on a 3D PlaneMesh.
// Includes built-in Fisheye Lens Vertex Warp + Local Plane Curvature Trim so you can
// match any raw fisheye-distorted background/reference image WITHOUT touching the image plane.

group_uniforms Live_Controls;
uniform float steering_angle_deg : hint_range(-540.0, 540.0, 1.0) = 0.0;
uniform bool reverse_direction = false;
uniform bool show_static_guidelines = true;
uniform bool show_dynamic_guidelines = true;
uniform bool show_ground_plane = true;
uniform bool show_meter_grid = true;

group_uniforms Fisheye_Distortion;
// Warps this subdivided PlaneMesh (64x64) in camera space to match a fisheye camera lens.
uniform bool fisheye_enabled = false;
// 0.0 = pinhole base, 1.0 = equidistant fisheye base (r = f * theta)
uniform float fisheye_equidistant : hint_range(0.0, 1.0, 0.01) = 0.65;
// Primary radial barrel (-) / pincushion (+) coefficient
uniform float fisheye_k1 : hint_range(-0.65, 0.65, 0.005) = -0.18;
// Secondary outer-corner radial coefficient
uniform float fisheye_k2 : hint_range(-0.50, 0.50, 0.005) = 0.03;
// Optical center shift in normalized screen coordinates (-0.5..+0.5)
uniform vec2 fisheye_principal_offset = vec2(0.0, 0.0);
// Anamorphic vertical stretch/squash trim
uniform float fisheye_vertical_scale : hint_range(0.5, 1.5, 0.01) = 1.0;

group_uniforms Plane_Curve_Trim;
// Optional direct local-plane trim knobs (work even without fisheye_enabled):
// Bows left/right rails outward (+) or inward (-) along mid-range
uniform float plane_barrel_bow : hint_range(-0.8, 0.8, 0.01) = 0.0;
// Curves horizontal distance crossbars downward (+) or upward (-)
uniform float plane_crossbar_curve : hint_range(-0.8, 0.8, 0.01) = 0.0;
// Widens (+) or narrows (-) far end of the corridor
uniform float plane_far_taper : hint_range(-0.6, 0.6, 0.01) = 0.0;

group_uniforms Vehicle_Geometry;
uniform float track_width_m : hint_range(0.8, 3.5, 0.05) = 1.9;
uniform float wheelbase_m : hint_range(1.2, 6.0, 0.05) = 2.9;
uniform float steering_ratio : hint_range(8.0, 24.0, 0.5) = 15.0;
uniform float guideline_length_m : hint_range(1.0, 10.0, 0.1) = 3.0;
uniform float origin_offset_z_m : hint_range(-5.0, 5.0, 0.05) = 1.4;
uniform float rail_width_m : hint_range(0.03, 0.25, 0.005) = 0.085;

group_uniforms Colors;
uniform vec4 plane_color : source_color = vec4(0.075, 0.088, 0.112, 0.94);
uniform vec4 near_zone_color : source_color = vec4(0.96, 0.30, 0.28, 0.96);
uniform vec4 mid_zone_color : source_color = vec4(0.98, 0.74, 0.22, 0.96);
uniform vec4 far_zone_color : source_color = vec4(0.28, 0.86, 0.56, 0.96);
uniform vec4 dynamic_path_color : source_color = vec4(0.23, 0.56, 1.00, 1.00);

varying vec3 v_local;

void vertex() {
	// Keep physical meter coordinates intact for fragment SDF evaluation
	v_local = VERTEX;

	if (fisheye_enabled) {
		vec3 view_pos = (MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
		// Clamp behind-camera vertices safely in front of near plane to prevent w <= 0 flips
		view_pos.z = min(view_pos.z, -0.05);

		vec4 clip = PROJECTION_MATRIX * vec4(view_pos, 1.0);
		float inv_w = 1.0 / max(0.0001, abs(clip.w));
		vec2 ndc = clip.xy * inv_w;

		float proj_x = max(0.0001, abs(PROJECTION_MATRIX[0][0]));
		float proj_y = max(0.0001, abs(PROJECTION_MATRIX[1][1]));
		float aspect = proj_y / proj_x;

		vec2 p = ndc - fisheye_principal_offset;
		vec2 p_iso = vec2(p.x * aspect, p.y);
		float r_pin = length(p_iso);

		// True 3D off-axis ray angle theta from camera optical axis
		float theta = atan(length(view_pos.xy), -view_pos.z);
		float r_equi = proj_y * theta;
		float r_base = mix(r_pin, r_equi, fisheye_equidistant);

		float r2 = r_base * r_base;
		float barrel = (fisheye_k1 < 0.0)
			? (1.0 / (1.0 - fisheye_k1 * r2))
			: (1.0 + fisheye_k1 * r2);
		float poly = max(0.08, barrel + fisheye_k2 * r2 * r2);
		float scale = (r_pin > 0.0001) ? (r_base * poly) / r_pin : poly;

		vec2 warped_iso = p_iso * scale;
		vec2 warped_ndc = vec2(warped_iso.x / aspect, warped_iso.y * fisheye_vertical_scale) + fisheye_principal_offset;
		POSITION = vec4(warped_ndc * clip.w, clip.z, clip.w);
	} else {
		POSITION = PROJECTION_MATRIX * MODELVIEW_MATRIX * vec4(VERTEX, 1.0);
	}
}

float sd_box2d(vec2 p, vec2 half_extents) {
	vec2 d = abs(p) - half_extents;
	return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0);
}

vec4 over(vec4 dst, vec4 src) {
	float out_a = src.a + dst.a * (1.0 - src.a);
	if (out_a < 0.0001) {
		return vec4(0.0);
	}
	vec3 out_rgb = (src.rgb * src.a + dst.rgb * dst.a * (1.0 - src.a)) / out_a;
	return vec4(out_rgb, out_a);
}

void fragment() {
	float reach = max(0.5, guideline_length_m);
	float half_track = track_width_m * 0.5;
	float half_rail = rail_width_m * 0.5;

	// Raw local plane coordinates in meters
	float raw_x = v_local.x;
	float raw_fwd = reverse_direction ? (v_local.z + origin_offset_z_m) : (origin_offset_z_m - v_local.z);

	// Apply optional plane-local trim (bow, taper, crossbar arc)
	float u_norm = clamp(raw_fwd / reach, 0.0, 1.0);
	float bow_profile = 4.0 * u_norm * (1.0 - u_norm); // peaks at mid-distance
	float local_width_scale = max(0.25, 1.0 + plane_barrel_bow * bow_profile + plane_far_taper * u_norm);
	float x = raw_x / local_width_scale;

	float x_norm = clamp(raw_x / max(0.1, half_track), -1.5, 1.5);
	float fwd = raw_fwd + plane_crossbar_curve * (x_norm * x_norm) * 0.45;

	float aa = clamp(max(fwidth(x), fwidth(fwd)) * 0.9, 0.002, 0.04);

	vec4 acc = vec4(0.0);

	// 1. Optional Ground Plane & 1-Meter Reference Grid
	// Set show_ground_plane = false to overlay ONLY the curved guidelines onto your untouched image plane!
	if (show_ground_plane) {
		acc = plane_color;
		if (show_meter_grid) {
			vec2 g = abs(fract(v_local.xz + 0.5) - 0.5);
			float grid_dist = min(g.x, g.y);
			float grid_mask = 1.0 - smoothstep(0.006 - aa, 0.006 + aa, grid_dist);
			float axis_dist = min(abs(v_local.x), abs(v_local.z));
			float axis_mask = 1.0 - smoothstep(0.011 - aa, 0.011 + aa, axis_dist);
			acc = over(acc, vec4(1.0, 1.0, 1.0, max(grid_mask * 0.075, axis_mask * 0.16)));
		}
	}

	// 2. Static Guidelines (Red / Amber / Green rails + dashed distance cross-rungs)
	if (show_static_guidelines) {
		float d1 = reach / 3.0;
		float d2 = reach * (2.0 / 3.0);

		float d_rail = max(abs(abs(x) - half_track) - half_rail, max(-fwd, fwd - reach));
		float rail_alpha = 1.0 - smoothstep(-aa, aa, d_rail);
		if (rail_alpha > 0.001) {
			float b1 = smoothstep(d1 - aa, d1 + aa, fwd);
			float b2 = smoothstep(d2 - aa, d2 + aa, fwd);
			vec4 zcol = mix(near_zone_color, mid_zone_color, b1);
			zcol = mix(zcol, far_zone_color, b2);
			acc = over(acc, vec4(zcol.rgb, zcol.a * rail_alpha));
		}

		if (abs(x) <= half_track + aa) {
			float u = clamp((x + half_track) / max(0.01, track_width_m), 0.0, 1.0);
			float dash_phase = fract(u * 7.0);
			float dash_mask = 1.0 - smoothstep(0.58, 0.64, dash_phase);
			float span_mask = 1.0 - smoothstep(half_track - aa, half_track + aa, abs(x));

			float rung_d = min(
				min(abs(fwd), abs(fwd - d1)),
				min(abs(fwd - d2), abs(fwd - reach))
			);
			float rung_alpha = (1.0 - smoothstep(half_rail * 0.48 - aa, half_rail * 0.48 + aa, rung_d)) * dash_mask * span_mask;
			float base_fade = smoothstep(-0.02, 0.12, fwd) * 0.45 + 0.40;
			acc = over(acc, vec4(1.0, 1.0, 1.0, rung_alpha * base_fade));
		}
	}

	// 3. Dynamic Ackermann Steering Trajectory (exact circular-arc SDF)
	if (show_dynamic_guidelines) {
		float half_dyn = show_static_guidelines ? max(0.25, half_track - rail_width_m * 1.15) : half_track;
		float wheel_rad = clamp(radians(steering_angle_deg / max(1.0, steering_ratio)), -0.733, 0.733);
		float sx = wheel_rad >= 0.0 ? x : -x;
		float w_abs = abs(wheel_rad);

		float lateral_offset = sx;
		float arc_s = fwd;

		if (w_abs >= 0.004) {
			float turn_r = wheelbase_m / tan(w_abs);
			vec2 rel = vec2(sx + turn_r, fwd);
			float rad = length(rel);
			lateral_offset = rad - turn_r;
			float theta = atan(rel.y, rel.x);
			arc_s = theta * turn_r;
		}

		float fill_d = max(abs(lateral_offset) - half_dyn, max(-arc_s, arc_s - reach));
		float fill_mask = 1.0 - smoothstep(-aa, aa, fill_d);
		if (fill_mask > 0.001) {
			float t = clamp(arc_s / reach, 0.0, 1.0);
			float fill_a = mix(0.30, 0.06, t) * fill_mask;
			acc = over(acc, vec4(dynamic_path_color.rgb, fill_a));
		}

		float dyn_rail_half = half_rail * 0.88;
		float dyn_rail_d = max(abs(abs(lateral_offset) - half_dyn) - dyn_rail_half, max(-arc_s, arc_s - reach));
		float dyn_rail_mask = 1.0 - smoothstep(-aa, aa, dyn_rail_d);
		acc = over(acc, vec4(dynamic_path_color.rgb, dynamic_path_color.a * 0.96 * dyn_rail_mask));

		float center_tick = 1.0 - smoothstep(0.50, 0.56, fract(max(0.0, arc_s) * 3.0));
		float center_d = max(abs(lateral_offset) - half_rail * 0.34, max(-arc_s, arc_s - reach));
		float center_mask = (1.0 - smoothstep(-aa, aa, center_d)) * center_tick;
		acc = over(acc, vec4(dynamic_path_color.rgb, 0.52 * center_mask));

		float cap_d = sd_box2d(vec2(lateral_offset, arc_s - reach), vec2(half_dyn + dyn_rail_half, half_rail * 0.55));
		float cap_mask = 1.0 - smoothstep(-aa, aa, cap_d);
		acc = over(acc, vec4(dynamic_path_color.rgb, 0.88 * cap_mask));
	}

	ALBEDO = acc.rgb;
	ALPHA = acc.a;
}
