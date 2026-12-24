#version 300 es
// Pure OpenGL ES 3.0 / WebGL2 Fragment Shader (NO Vulkan / NO SPIR-V extensions).
// Enable standard alpha blending: glEnable(GL_BLEND); glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);
precision highp float;

in vec3 v_local;
out vec4 frag_color;

// Live controls (0 = false, 1 = true for integer booleans in GLES 3.0)
uniform float u_steering_angle_deg;     // -540.0 .. +540.0
uniform int u_reverse_direction;        // 0 = forward (-Z), 1 = reverse (+Z)
uniform int u_show_static_guidelines;   // default 1
uniform int u_show_dynamic_guidelines;  // default 1
uniform int u_show_ground_plane;        // 0 = transparent overlay over camera image plane
uniform int u_show_meter_grid;          // default 0 when overlaying camera image

// Optional plane-local curvature trim (works even without vertex subdivision)
uniform float u_plane_barrel_bow;       // -0.8 .. +0.8 (default 0.0)
uniform float u_plane_crossbar_curve;   // -0.8 .. +0.8 (default 0.0)
uniform float u_plane_far_taper;        // -0.6 .. +0.6 (default 0.0)

// Vehicle geometry in meters
uniform float u_track_width_m;          // default 1.9
uniform float u_wheelbase_m;            // default 2.9
uniform float u_steering_ratio;         // default 15.0
uniform float u_guideline_length_m;     // default 3.0
uniform float u_origin_offset_z_m;      // default 1.4
uniform float u_rail_width_m;           // default 0.085

// RGBA colors
uniform vec4 u_plane_color;             // default vec4(0.075, 0.088, 0.112, 0.94)
uniform vec4 u_near_zone_color;         // default vec4(0.96, 0.30, 0.28, 0.96)
uniform vec4 u_mid_zone_color;          // default vec4(0.98, 0.74, 0.22, 0.96)
uniform vec4 u_far_zone_color;          // default vec4(0.28, 0.86, 0.56, 0.96)
uniform vec4 u_dynamic_path_color;      // default vec4(0.23, 0.56, 1.00, 1.00)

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

void main() {
    float reach = max(0.5, u_guideline_length_m);
    float half_track = u_track_width_m * 0.5;
    float half_rail = u_rail_width_m * 0.5;

    float raw_x = v_local.x;
    float raw_fwd = (u_reverse_direction != 0)
        ? (v_local.z + u_origin_offset_z_m)
        : (u_origin_offset_z_m - v_local.z);

    float u_norm = clamp(raw_fwd / reach, 0.0, 1.0);
    float bow_profile = 4.0 * u_norm * (1.0 - u_norm);
    float local_width_scale = max(0.25, 1.0 + u_plane_barrel_bow * bow_profile + u_plane_far_taper * u_norm);
    float x = raw_x / local_width_scale;

    float x_norm = clamp(raw_x / max(0.1, half_track), -1.5, 1.5);
    float fwd = raw_fwd + u_plane_crossbar_curve * (x_norm * x_norm) * 0.45;

    float aa = clamp(max(fwidth(x), fwidth(fwd)) * 0.9, 0.002, 0.04);

    vec4 acc = vec4(0.0);

    if (u_show_ground_plane != 0) {
        acc = u_plane_color;
        if (u_show_meter_grid != 0) {
            vec2 g = abs(fract(v_local.xz + 0.5) - 0.5);
            float grid_dist = min(g.x, g.y);
            float grid_mask = 1.0 - smoothstep(0.006 - aa, 0.006 + aa, grid_dist);
            float axis_dist = min(abs(v_local.x), abs(v_local.z));
            float axis_mask = 1.0 - smoothstep(0.011 - aa, 0.011 + aa, axis_dist);
            acc = over(acc, vec4(1.0, 1.0, 1.0, max(grid_mask * 0.075, axis_mask * 0.16)));
        }
    }

    if (u_show_static_guidelines != 0) {
        float d1 = reach / 3.0;
        float d2 = reach * (2.0 / 3.0);

        float d_rail = max(abs(abs(x) - half_track) - half_rail, max(-fwd, fwd - reach));
        float rail_alpha = 1.0 - smoothstep(-aa, aa, d_rail);
        if (rail_alpha > 0.001) {
            float b1 = smoothstep(d1 - aa, d1 + aa, fwd);
            float b2 = smoothstep(d2 - aa, d2 + aa, fwd);
            vec4 zcol = mix(u_near_zone_color, u_mid_zone_color, b1);
            zcol = mix(zcol, u_far_zone_color, b2);
            acc = over(acc, vec4(zcol.rgb, zcol.a * rail_alpha));
        }

        if (abs(x) <= half_track + aa) {
            float u = clamp((x + half_track) / max(0.01, u_track_width_m), 0.0, 1.0);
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

    if (u_show_dynamic_guidelines != 0) {
        float half_dyn = (u_show_static_guidelines != 0)
            ? max(0.25, half_track - u_rail_width_m * 1.15)
            : half_track;
        float wheel_rad = clamp(radians(u_steering_angle_deg / max(1.0, u_steering_ratio)), -0.733, 0.733);
        float sx = (wheel_rad >= 0.0) ? x : -x;
        float w_abs = abs(wheel_rad);

        float lateral_offset = sx;
        float arc_s = fwd;

        if (w_abs >= 0.004) {
            float turn_r = u_wheelbase_m / tan(w_abs);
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
            acc = over(acc, vec4(u_dynamic_path_color.rgb, fill_a));
        }

        float dyn_rail_half = half_rail * 0.88;
        float dyn_rail_d = max(abs(abs(lateral_offset) - half_dyn) - dyn_rail_half, max(-arc_s, arc_s - reach));
        float dyn_rail_mask = 1.0 - smoothstep(-aa, aa, dyn_rail_d);
        acc = over(acc, vec4(u_dynamic_path_color.rgb, u_dynamic_path_color.a * 0.96 * dyn_rail_mask));

        float center_tick = 1.0 - smoothstep(0.50, 0.56, fract(max(0.0, arc_s) * 3.0));
        float center_d = max(abs(lateral_offset) - half_rail * 0.34, max(-arc_s, arc_s - reach));
        float center_mask = (1.0 - smoothstep(-aa, aa, center_d)) * center_tick;
        acc = over(acc, vec4(u_dynamic_path_color.rgb, 0.52 * center_mask));

        float cap_d = sd_box2d(vec2(lateral_offset, arc_s - reach), vec2(half_dyn + dyn_rail_half, half_rail * 0.55));
        float cap_mask = 1.0 - smoothstep(-aa, aa, cap_d);
        acc = over(acc, vec4(u_dynamic_path_color.rgb, 0.88 * cap_mask));
    }

    frag_color = acc;
}
