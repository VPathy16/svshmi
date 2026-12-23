shader_type spatial;
render_mode unshaded, cull_back;
// Projects the four camera feeds onto the bowl using angular-sector corner-diagonal
// feathering (zero border-pixel smearing) and a baked superellipse underbody AO shadow.
//
// Every fragment is a point in car space (metres, Y up, -Z to the front).

uniform sampler2D feed_front : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_rear : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_left : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_right : source_color, filter_linear, repeat_disable;
// Pose of each camera, in Cam order.
uniform vec3 cam_origin[4];
uniform vec3 cam_right[4];
uniform vec3 cam_up[4];
uniform vec3 cam_forward[4];
// Tangent of half the horizontal and half the vertical field of view.
uniform vec2 cam_lens[4];
// Per-camera radial distortion coefficient k1 (0 = pinhole).
uniform float cam_distortion[4];
// 0 leaves a camera out: no frame yet, or a fault.
uniform float cam_live[4];
// Half the width and half the length of the car, in metres.
uniform vec2 car_half = vec2(0.95, 2.3);
uniform vec3 blind_color : source_color = vec3(0.025, 0.028, 0.036);
uniform vec3 fade_color : source_color = vec3(0.0, 0.0, 0.0);
uniform float fade_from = 1.4;
uniform float fade_to = 3.2;
// Brightness of the camera images, from the settings.
uniform float brightness = 1.0;

varying vec3 car_point;

void vertex() {
    car_point = VERTEX;
}

vec4 tap_raw(sampler2D feed, int cam, vec3 point) {
    vec3 ray = point - cam_origin[cam];
    float depth = dot(ray, cam_forward[cam]);
    if (depth <= 0.05) {
        return vec4(0.0);
    }
    vec2 plane = vec2(dot(ray, cam_right[cam]), dot(ray, cam_up[cam])) / (depth * cam_lens[cam]);
    float r2 = dot(plane, plane);
    plane *= 1.0 + cam_distortion[cam] * min(r2, 2.5);
    float inside = min(1.0 - abs(plane.x), 1.0 - abs(plane.y));
    float frame_w = smoothstep(0.0, 0.07, inside);
    if (frame_w <= 0.0) {
        return vec4(0.0);
    }
    float view_w = pow(clamp(depth / length(ray), 0.0, 1.0), 1.5);
    return vec4(texture(feed, plane * vec2(0.5, -0.5) + 0.5).rgb, frame_w * view_w);
}

vec4 tap_clamped(sampler2D feed, int cam, vec3 point) {
    vec3 ray = point - cam_origin[cam];
    float depth = dot(ray, cam_forward[cam]);
    if (depth <= 0.05) {
        return vec4(0.0);
    }
    vec2 plane = vec2(dot(ray, cam_right[cam]), dot(ray, cam_up[cam])) / (depth * cam_lens[cam]);
    float r2 = dot(plane, plane);
    plane *= 1.0 + cam_distortion[cam] * min(r2, 2.5);
    vec2 clamped = clamp(plane, vec2(-0.995), vec2(0.995));
    return vec4(texture(feed, clamped * vec2(0.5, -0.5) + 0.5).rgb, cam_live[cam]);
}

// The camera whose quarter a point lies in. Quarters meet on the corner diagonals.
int quarter(vec3 point) {
    float ahead = -point.z - car_half.y;
    float behind = point.z - car_half.y;
    float beside = abs(point.x) - car_half.x;
    if (ahead >= beside && ahead >= behind) {
        return 0;
    }
    if (behind >= beside) {
        return 1;
    }
    return point.x < 0.0 ? 2 : 3;
}

void fragment() {
    float d0 = -car_point.z - car_half.y;
    float d1 =  car_point.z - car_half.y;
    float d2 = -car_point.x - car_half.x;
    float d3 =  car_point.x - car_half.x;
    float d_max = max(max(d0, d1), max(d2, d3));
    float seam_w = 0.30 + 0.06 * max(0.0, length(car_point.xz) - 2.5);

    float s0 = smoothstep(-seam_w, 0.0, d0 - d_max) + 0.005;
    float s1 = smoothstep(-seam_w, 0.0, d1 - d_max) + 0.005;
    float s2 = smoothstep(-seam_w, 0.0, d2 - d_max) + 0.005;
    float s3 = smoothstep(-seam_w, 0.0, d3 - d_max) + 0.005;

    vec4 t0 = tap_raw(feed_front, 0, car_point);
    vec4 t1 = tap_raw(feed_rear,  1, car_point);
    vec4 t2 = tap_raw(feed_left,  2, car_point);
    vec4 t3 = tap_raw(feed_right, 3, car_point);

    float w0 = t0.a * cam_live[0] * s0;
    float w1 = t1.a * cam_live[1] * s1;
    float w2 = t2.a * cam_live[2] * s2;
    float w3 = t3.a * cam_live[3] * s3;
    float w_sum = w0 + w1 + w2 + w3;
    vec3 color;
    if (w_sum > 0.0001) {
        color = (t0.rgb * w0 + t1.rgb * w1 + t2.rgb * w2 + t3.rgb * w3) / w_sum * brightness;
    } else {
        // Tiny bumper-corner wedges: smoothly fill with clamped live feeds instead of a sharp black triangle.
        vec4 c0 = tap_clamped(feed_front, 0, car_point) * s0;
        vec4 c1 = tap_clamped(feed_rear,  1, car_point) * s1;
        vec4 c2 = tap_clamped(feed_left,  2, car_point) * s2;
        vec4 c3 = tap_clamped(feed_right, 3, car_point) * s3;
        float c_sum = c0.a + c1.a + c2.a + c3.a;
        color = c_sum > 0.0001 ? (c0.rgb * c0.a + c1.rgb * c1.a + c2.rgb * c2.a + c3.rgb * c3.a) / c_sum * brightness * 0.28 : blind_color;
    }

    int q = quarter(car_point);
    if (cam_live[q] < 0.5) {
        color = blind_color;
        float d_sec = -1000000.0;
        if (q != 0) d_sec = max(d_sec, d0);
        if (q != 1) d_sec = max(d_sec, d1);
        if (q != 2) d_sec = max(d_sec, d2);
        if (q != 3) d_sec = max(d_sec, d3);
        int neighbor = (q != 0 && d0 >= d_sec) ? 0 : ((q != 1 && d1 >= d_sec) ? 1 : ((q != 2 && d2 >= d_sec) ? 2 : 3));
        if (cam_live[neighbor] >= 0.5) {
            float seam_edge = smoothstep(0.09, 0.0, abs(d_max - d_sec));
            color = mix(color, vec3(0.88, 0.22, 0.22), seam_edge * 0.85);
        }
    }

    // Soft superellipse underbody ambient-occlusion contact shadow hugging the Model 3 footprint
    vec2 nd = car_point.xz / (car_half * vec2(1.04, 1.01));
    float footprint = pow(abs(nd.x), 3.0) + pow(abs(nd.y), 3.0);
    float floor_mask = 1.0 - smoothstep(0.04, 0.25, car_point.y);
    float ao = mix(0.14, 1.0, smoothstep(0.45, 1.38, footprint));
    color *= mix(1.0, ao, floor_mask);
    float core_mask = smoothstep(0.75, 0.35, footprint) * floor_mask;
    color = mix(color, vec3(0.015, 0.018, 0.022), core_mask);

    ALBEDO = mix(color, fade_color, smoothstep(fade_from, fade_to, car_point.y));
}
