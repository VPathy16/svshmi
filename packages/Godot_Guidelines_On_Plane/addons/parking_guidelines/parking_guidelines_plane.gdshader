shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled;

// Standalone GPU SDF Static & Dynamic Ackermann Parking Guidelines on a 3D PlaneMesh.
// Attach to any MeshInstance3D with a PlaneMesh (e.g. 10m x 10m) at Y = 0.

group_uniforms Live_Controls;
uniform float steering_angle_deg : hint_range(-540.0, 540.0, 1.0) = 0.0;
uniform bool reverse_direction = false;
uniform bool show_static_guidelines = true;
uniform bool show_dynamic_guidelines = true;
uniform bool show_ground_plane = true;
uniform bool show_meter_grid = true;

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
	v_local = VERTEX;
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
	// Local plane coordinates in meters:
	// x = lateral (+right, -left), fwd = distance forward along active travel direction
	float x = v_local.x;
	float fwd = reverse_direction ? (v_local.z + origin_offset_z_m) : (origin_offset_z_m - v_local.z);
	float aa = clamp(max(fwidth(x), fwidth(fwd)) * 0.85, 0.002, 0.035);

	vec4 acc = vec4(0.0);

	// 1. Optional Ground Plane & 1-Meter Reference Grid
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

	float half_track = track_width_m * 0.5;
	float reach = max(0.5, guideline_length_m);
	float half_rail = rail_width_m * 0.5;

	// 2. Static Guidelines (Red / Amber / Green rails + dashed distance cross-rungs)
	if (show_static_guidelines) {
		float d1 = reach / 3.0;
		float d2 = reach * (2.0 / 3.0);

		// Left & right static rails
		float d_rail = max(abs(abs(x) - half_track) - half_rail, max(-fwd, fwd - reach));
		float rail_alpha = 1.0 - smoothstep(-aa, aa, d_rail);
		if (rail_alpha > 0.001) {
			float b1 = smoothstep(d1 - aa, d1 + aa, fwd);
			float b2 = smoothstep(d2 - aa, d2 + aa, fwd);
			vec4 zcol = mix(near_zone_color, mid_zone_color, b1);
			zcol = mix(zcol, far_zone_color, b2);
			acc = over(acc, vec4(zcol.rgb, zcol.a * rail_alpha));
		}

		// Dashed distance cross-rungs at 0, 1/3, 2/3, and full reach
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
		// Inset slightly when static rails are also active so both remain clearly readable at 0 deg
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

		// Translucent swept corridor fill fading gently with distance
		float fill_d = max(abs(lateral_offset) - half_dyn, max(-arc_s, arc_s - reach));
		float fill_mask = 1.0 - smoothstep(-aa, aa, fill_d);
		if (fill_mask > 0.001) {
			float t = clamp(arc_s / reach, 0.0, 1.0);
			float fill_a = mix(0.30, 0.06, t) * fill_mask;
			acc = over(acc, vec4(dynamic_path_color.rgb, fill_a));
		}

		// Left & right curved trajectory rails
		float dyn_rail_half = half_rail * 0.88;
		float dyn_rail_d = max(abs(abs(lateral_offset) - half_dyn) - dyn_rail_half, max(-arc_s, arc_s - reach));
		float dyn_rail_mask = 1.0 - smoothstep(-aa, aa, dyn_rail_d);
		acc = over(acc, vec4(dynamic_path_color.rgb, dynamic_path_color.a * 0.96 * dyn_rail_mask));

		// Dashed centerline trajectory ticks
		float center_tick = 1.0 - smoothstep(0.50, 0.56, fract(max(0.0, arc_s) * 3.0));
		float center_d = max(abs(lateral_offset) - half_rail * 0.34, max(-arc_s, arc_s - reach));
		float center_mask = (1.0 - smoothstep(-aa, aa, center_d)) * center_tick;
		acc = over(acc, vec4(dynamic_path_color.rgb, 0.52 * center_mask));

		// End-of-corridor cap bar
		float cap_d = sd_box2d(vec2(lateral_offset, arc_s - reach), vec2(half_dyn + dyn_rail_half, half_rail * 0.55));
		float cap_mask = 1.0 - smoothstep(-aa, aa, cap_d);
		acc = over(acc, vec4(dynamic_path_color.rgb, 0.88 * cap_mask));
	}

	ALBEDO = acc.rgb;
	ALPHA = acc.a;
}
