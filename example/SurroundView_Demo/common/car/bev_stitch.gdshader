shader_type canvas_item;
// Pure OpenGL / GLES 3.0 (gl_compatibility) live 4-camera orthographic 2D Bird's-Eye View (IPM) ground stitcher.

uniform sampler2D feed_front : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_rear : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_left : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_right : source_color, filter_linear, repeat_disable;
uniform vec3 cam_origin[4];
uniform vec3 cam_right[4];
uniform vec3 cam_up[4];
uniform vec3 cam_forward[4];
uniform vec2 cam_lens[4];
uniform float cam_distortion[4];
uniform float cam_k2[4];
uniform float cam_live[4];
uniform vec3 cam_exposure_gain[4];
uniform vec2 car_half = vec2(0.95, 2.3);
uniform vec2 world_half = vec2(3.05, 4.4);
uniform float brightness = 1.0;

vec4 tap_ground(sampler2D feed, int cam, vec3 point) {
    vec3 ray = point - cam_origin[cam];
    float depth = dot(ray, cam_forward[cam]);
    vec2 fwd_xz = cam_forward[cam].xz;
    float horiz_depth = dot(ray.xz, fwd_xz / max(0.001, length(fwd_xz)));
    if (depth <= 0.05 || horiz_depth <= 0.02) {
        return vec4(0.0);
    }
    vec2 plane = vec2(dot(ray, cam_right[cam]), dot(ray, cam_up[cam])) / (depth * cam_lens[cam]);
    float r2 = dot(plane, plane);
    plane *= 1.0 + cam_distortion[cam] * min(r2, 2.5) + cam_k2[cam] * min(r2 * r2, 6.25);
    float inside = min(1.0 - abs(plane.x), 1.0 - abs(plane.y));
    float frame_w = smoothstep(0.0, 0.16, inside) * smoothstep(0.02, 0.24, horiz_depth);
    if (frame_w <= 0.0) {
        return vec4(0.0);
    }
    float view_w = pow(clamp(depth / length(ray), 0.0, 1.0), 1.2);
    vec3 gain = dot(cam_exposure_gain[cam], cam_exposure_gain[cam]) > 0.001 ? cam_exposure_gain[cam] : vec3(1.0);
    return vec4(texture(feed, plane * vec2(0.5, -0.5) + 0.5).rgb * gain, frame_w * view_w);
}

void fragment() {
    vec3 pt = vec3((UV.x - 0.5) * 2.0 * world_half.x, 0.0, (UV.y - 0.5) * 2.0 * world_half.y);
    float d0 = -pt.z - car_half.y;
    float d1 =  pt.z - car_half.y;
    float d2 = -pt.x - car_half.x;
    float d3 =  pt.x - car_half.x;
    float d_max = max(max(d0, d1), max(d2, d3));
    float seam_w = 0.44 + 0.12 * max(0.0, length(pt.xz) - 2.0);

    float s0 = smoothstep(-seam_w, 0.0, d0 - d_max) + 0.002;
    float s1 = smoothstep(-seam_w, 0.0, d1 - d_max) + 0.002;
    float s2 = smoothstep(-seam_w, 0.0, d2 - d_max) + 0.002;
    float s3 = smoothstep(-seam_w, 0.0, d3 - d_max) + 0.002;

    vec4 t0 = tap_ground(feed_front, 0, pt);
    vec4 t1 = tap_ground(feed_rear,  1, pt);
    vec4 t2 = tap_ground(feed_left,  2, pt);
    vec4 t3 = tap_ground(feed_right, 3, pt);

    float w0 = t0.a * cam_live[0] * s0;
    float w1 = t1.a * cam_live[1] * s1;
    float w2 = t2.a * cam_live[2] * s2;
    float w3 = t3.a * cam_live[3] * s3;
    float w_sum = w0 + w1 + w2 + w3;

    vec3 base = vec3(0.020, 0.025, 0.035);
    vec3 color = w_sum > 0.0001
        ? mix(base, (t0.rgb * w0 + t1.rgb * w1 + t2.rgb * w2 + t3.rgb * w3) / w_sum * brightness, smoothstep(0.0, 0.16, w_sum))
        : base;

    vec2 nd = max(abs(pt.xz) / (car_half * vec2(1.08, 1.05)), vec2(0.0001));
    float super_r = pow(pow(nd.x, 3.6) + pow(nd.y, 3.6), 1.0 / 3.6);
    color *= mix(0.22, 1.0, smoothstep(0.92, 1.42, super_r));
    color = mix(color, vec3(0.015, 0.018, 0.026), smoothstep(1.02, 0.92, super_r));

    float edge_vig = 1.0 - 0.24 * smoothstep(0.72, 1.38, length((UV - 0.5) * 2.0));
    COLOR = vec4(color * edge_vig, 1.0);
}
