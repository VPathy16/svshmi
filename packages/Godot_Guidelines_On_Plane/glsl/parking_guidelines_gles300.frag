#version 300 es
// Pure OpenGL ES 3.0 / WebGL2 Luxury OEM Fragment Shader (NO Vulkan / NO SPIR-V extensions).
// Features Asphalt Contrast Shadow + Optical Bloom Halo + Laser-Etched Specular Core Spine + Edge-Lit Trajectory Ribbon.
precision highp float;

in vec3 v_local;
out vec4 frag_color;

uniform float u_steering_angle_deg;     // -540.0 .. +540.0
uniform int u_reverse_direction;        // 0 = forward (-Z), 1 = reverse (+Z)
uniform int u_show_static_guidelines;   // default 1
uniform int u_show_dynamic_guidelines;  // default 1
uniform int u_show_ground_plane;        // 0 = transparent overlay over camera image plane
uniform int u_show_meter_grid;          // default 0 when overlaying camera image
uniform float u_luxury_glow;            // 0.0 .. 1.5 (default 0.85)

uniform float u_plane_barrel_bow;       // -0.8 .. +0.8 (default 0.0)
uniform float u_plane_crossbar_curve;   // -0.8 .. +0.8 (default 0.0)
uniform float u_plane_far_taper;        // -0.6 .. +0.6 (default 0.0)

uniform float u_track_width_m;          // default 1.9
uniform float u_wheelbase_m;            // default 2.9
uniform float u_steering_ratio;         // default 15.0
uniform float u_guideline_length_m;     // default 3.0
uniform float u_origin_offset_z_m;      // default 1.4
uniform float u_rail_width_m;           // default 0.082

uniform vec4 u_plane_color;             // default vec4(0.035, 0.044, 0.062, 0.95)
uniform vec4 u_near_zone_color;         // default vec4(0.98, 0.28, 0.30, 0.96)
uniform vec4 u_mid_zone_color;          // default vec4(0.96, 0.75, 0.26, 0.96)
uniform vec4 u_far_zone_color;          // default vec4(0.22, 0.88, 0.58, 0.96)
uniform vec4 u_dynamic_path_color;      // default vec4(0.29, 0.66, 0.99, 1.00)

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

vec4 composite_luxury_rail(vec4 dst, float d_edge, float d_spine, float half_w, float aa, vec4 col, float glow_k, float fade) {
    if (fade <= 0.001) {
        return dst;
    }
    float pos_d = max(0.0, d_edge);
    float shadow_a = exp(-pos_d / max(0.015, half_w * 1.45)) * 0.34 * glow_k * fade;
    if (shadow_a > 0.002) {
        dst = over(dst, vec4(0.012, 0.018, 0.030, shadow_a));
    }
    float bloom_a = exp(-pos_d / max(0.012, half_w * 1.10)) * 0.28 * glow_k * fade;
    if (bloom_a > 0.002) {
        dst = over(dst, vec4(col.rgb, bloom_a));
    }
    float body_mask = 1.0 - smoothstep(-aa, aa, d_edge);
    if (body_mask > 0.001) {
        dst = over(dst, vec4(col.rgb, col.a * body_mask * fade));
        float core_mask = (1.0 - smoothstep(half_w * 0.24 - aa * 0.7, half_w * 0.24 + aa * 0.7, d_spine)) * body_mask;
        vec3 core_rgb = mix(col.rgb, vec3(1.0), 0.72);
        dst = over(dst, vec4(core_rgb, 0.88 * core_mask * fade));
    }
    return dst;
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
        float rad = length(v_local.xz) / 6.5;
        vec3 studio_floor = mix(u_plane_color.rgb * 1.18, u_plane_color.rgb * 0.72, clamp(rad, 0.0, 1.0));
        acc = vec4(studio_floor, u_plane_color.a);
        if (u_show_meter_grid != 0) {
            vec2 g = abs(fract(v_local.xz + 0.5) - 0.5);
            float grid_dist = min(g.x, g.y);
            float grid_mask = 1.0 - smoothstep(0.005 - aa, 0.005 + aa, grid_dist);
            float axis_dist = min(abs(v_local.x), abs(v_local.z));
            float axis_mask = 1.0 - smoothstep(0.009 - aa, 0.009 + aa, axis_dist);
            float grid_fade = 1.0 - smoothstep(2.2, 5.2, length(v_local.xz));
            acc = over(acc, vec4(0.76, 0.86, 1.0, max(grid_mask * 0.065, axis_mask * 0.14) * grid_fade));
        }
    }

    float half_dyn = (u_show_static_guidelines != 0)
        ? max(0.25, half_track - u_rail_width_m * 1.18)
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

    if (u_show_dynamic_guidelines != 0) {
        float fill_d = max(abs(lateral_offset) - half_dyn, max(-arc_s, arc_s - reach));
        float fill_mask = 1.0 - smoothstep(-aa, aa, fill_d);
        if (fill_mask > 0.001) {
            float t = clamp(arc_s / reach, 0.0, 1.0);
            float edge_sheen = mix(0.62, 1.28, pow(clamp(abs(lateral_offset) / max(0.1, half_dyn), 0.0, 1.0), 1.65));
            float wave = 0.92 + 0.08 * cos(arc_s * 10.0);
            float fill_a = mix(0.28, 0.035, t) * edge_sheen * wave * fill_mask;
            acc = over(acc, vec4(u_dynamic_path_color.rgb, clamp(fill_a, 0.0, 0.55)));
        }
    }

    if (u_show_static_guidelines != 0) {
        float d1 = reach / 3.0;
        float d2 = reach * (2.0 / 3.0);

        float spine_static = abs(abs(x) - half_track);
        float end_clip = max(-fwd, fwd - reach);
        float d_rail = max(spine_static - half_rail, end_clip);
        float b1 = smoothstep(d1 - aa * 1.5, d1 + aa * 1.5, fwd);
        float b2 = smoothstep(d2 - aa * 1.5, d2 + aa * 1.5, fwd);
        vec4 zcol = mix(u_near_zone_color, u_mid_zone_color, b1);
        zcol = mix(zcol, u_far_zone_color, b2);
        float static_span_fade = 1.0 - smoothstep(0.0, 0.14, end_clip);
        acc = composite_luxury_rail(acc, d_rail, max(spine_static, end_clip), half_rail, aa, zcol, u_luxury_glow, static_span_fade);

        if (abs(x) <= half_track + aa * 2.0) {
            float u = clamp((x + half_track) / max(0.01, u_track_width_m), 0.0, 1.0);
            float dash_phase = fract(u * 7.0);
            float dash_mask = (1.0 - smoothstep(0.56, 0.63, dash_phase)) * smoothstep(0.0, 0.06, dash_phase);
            float span_mask = 1.0 - smoothstep(half_track - aa, half_track + aa, abs(x));

            float rung_d = min(
                min(abs(fwd), abs(fwd - d1)),
                min(abs(fwd - d2), abs(fwd - reach))
            );
            float rung_shadow = (1.0 - smoothstep(half_rail * 0.85 - aa, half_rail * 0.85 + aa, rung_d)) * dash_mask * span_mask;
            acc = over(acc, vec4(0.012, 0.018, 0.030, rung_shadow * 0.32 * u_luxury_glow));
            float rung_alpha = (1.0 - smoothstep(half_rail * 0.42 - aa, half_rail * 0.42 + aa, rung_d)) * dash_mask * span_mask;
            float base_fade = smoothstep(-0.02, 0.12, fwd) * 0.45 + 0.42;
            acc = over(acc, vec4(0.94, 0.97, 1.0, rung_alpha * base_fade));
        }
    }

    if (u_show_dynamic_guidelines != 0) {
        float t_arc = clamp(arc_s / reach, 0.0, 1.0);
        float dist_fade = mix(1.0, 0.44, t_arc);
        float dyn_rail_half = half_rail * 0.88;
        float dyn_spine = abs(abs(lateral_offset) - half_dyn);
        float dyn_clip = max(-arc_s, arc_s - reach);
        float dyn_rail_d = max(dyn_spine - dyn_rail_half, dyn_clip);
        float dyn_window = 1.0 - smoothstep(0.0, 0.14, dyn_clip);
        acc = composite_luxury_rail(acc, dyn_rail_d, max(dyn_spine, dyn_clip), dyn_rail_half, aa, u_dynamic_path_color, u_luxury_glow, dist_fade * dyn_window);

        float center_tick = (1.0 - smoothstep(0.46, 0.54, fract(max(0.0, arc_s) * 2.5))) * smoothstep(0.0, 0.08, fract(max(0.0, arc_s) * 2.5));
        float center_d = max(abs(lateral_offset) - half_rail * 0.28, dyn_clip);
        float center_mask = (1.0 - smoothstep(-aa, aa, center_d)) * center_tick;
        vec3 tick_rgb = mix(u_dynamic_path_color.rgb, vec3(1.0), 0.55);
        acc = over(acc, vec4(tick_rgb, 0.58 * dist_fade * center_mask));

        float cap_d = sd_box2d(vec2(lateral_offset, arc_s - reach), vec2(half_dyn + dyn_rail_half, half_rail * 0.48));
        acc = composite_luxury_rail(acc, cap_d, abs(arc_s - reach), half_rail * 0.48, aa, u_dynamic_path_color, u_luxury_glow * 0.8, 0.62);
    }

    frag_color = acc;
}
