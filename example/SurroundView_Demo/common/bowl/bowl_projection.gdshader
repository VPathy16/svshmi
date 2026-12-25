shader_type spatial;
render_mode unshaded, cull_back;
// Projects the four camera feeds onto the 3D surround-view bowl using wide Hermite
// angular-sector seam feathering, photometric 4-camera auto-exposure equalization,
// continuous nadir continuation, four-wheel tire contact-patch AO, sculpted luxury
// obsidian chassis plinth, and true temporal ClearSight underbody ground memory.
//
// Every fragment is a point in car space (metres, Y up, -Z to the front).

uniform sampler2D feed_front : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_rear : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_left : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_right : source_color, filter_linear, repeat_disable;
uniform sampler2D underbody_tex : source_color, filter_linear, repeat_disable;
// Pose of each camera, in Cam order.
uniform vec3 cam_origin[4];
uniform vec3 cam_right[4];
uniform vec3 cam_up[4];
uniform vec3 cam_forward[4];
// Tangent of half the horizontal and half the vertical field of view.
uniform vec2 cam_lens[4];
// Per-camera radial distortion coefficients k1, k2 (0 = pinhole).
uniform float cam_distortion[4];
uniform float cam_k2[4];
// 0 leaves a camera out: no frame yet, or a fault.
uniform float cam_live[4];
// Per-camera RGB exposure & white-balance equalization gain (defaults to unity if unset).
uniform vec3 cam_exposure_gain[4];
// Half the width and half the length of the car, in metres.
uniform vec2 car_half = vec2(0.95, 2.3);
uniform vec3 blind_color : source_color = vec3(0.018, 0.022, 0.030);
uniform vec3 fade_color : source_color = vec3(0.020, 0.026, 0.038);
uniform float fade_from = 1.4;
uniform float fade_to = 3.2;
// Brightness of the camera images, from the settings.
uniform float brightness = 1.0;
// Transparent chassis Ground View (0 = solid obsidian plinth, 1 = ClearSight X-ray ground + wheel tracks).
uniform float transparent_chassis = 0.0;
uniform float underbody_tex_ready = 0.0;
uniform float odometry_scroll = 0.0;

varying vec3 car_point;

void vertex() {
    car_point = VERTEX;
}

vec3 cam_gain(int cam) {
    vec3 g = cam_exposure_gain[cam];
    return dot(g, g) > 0.001 ? g : vec3(1.0);
}

vec4 tap_raw(sampler2D feed, int cam, vec3 point) {
    vec3 ray = point - cam_origin[cam];
    float depth = dot(ray, cam_forward[cam]);
    vec2 fwd_xz = cam_forward[cam].xz;
    float horiz_depth = dot(ray.xz, fwd_xz / max(0.001, length(fwd_xz)));
    if (depth <= 0.05 || horiz_depth <= 0.02) {
        return vec4(0.0);
    }
    vec2 plane = vec2(dot(ray, cam_right[cam]), dot(ray, cam_up[cam])) / (depth * cam_lens[cam]);
    float r2 = min(dot(plane, plane), 2.5);
    plane *= 1.0 + cam_distortion[cam] * r2 + cam_k2[cam] * r2 * r2;
    float inside = min(1.0 - abs(plane.x), 1.0 - abs(plane.y));
    float frame_w = smoothstep(0.0, 0.16, inside) * smoothstep(0.02, 0.24, horiz_depth);
    if (frame_w <= 0.0) {
        return vec4(0.0);
    }
    float view_w = pow(clamp(depth / length(ray), 0.0, 1.0), 1.25);
    return vec4(texture(feed, plane * vec2(0.5, -0.5) + 0.5).rgb * cam_gain(cam), frame_w * view_w);
}

vec4 tap_clamped(sampler2D feed, int cam, vec3 point) {
    vec3 ray = point - cam_origin[cam];
    vec2 fwd_xz = cam_forward[cam].xz;
    float horiz_depth = dot(ray.xz, fwd_xz / max(0.001, length(fwd_xz)));
    float depth = max(0.12, dot(ray, cam_forward[cam]));
    vec2 plane = vec2(dot(ray, cam_right[cam]), dot(ray, cam_up[cam])) / (depth * cam_lens[cam]);
    float r2 = min(dot(plane, plane), 2.5);
    plane *= 1.0 + cam_distortion[cam] * r2 + cam_k2[cam] * r2 * r2;
    float max_y = mix(-0.42, 0.992, smoothstep(0.05, 0.45, point.y));
    vec2 clamped = vec2(clamp(plane.x, -0.992, 0.992), clamp(plane.y, -0.992, max_y));
    float out_x = max(0.0, abs(plane.x) - 0.96);
    float fwd_w = smoothstep(-0.08, 0.26, horiz_depth) * exp(-3.2 * out_x);
    return vec4(texture(feed, clamped * vec2(0.5, -0.5) + 0.5).rgb * cam_gain(cam), cam_live[cam] * fwd_w);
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
    float seam_w = 0.46 + 0.14 * max(0.0, length(car_point.xz) - 2.0);

    float s0 = smoothstep(-seam_w, 0.0, d0 - d_max) + 0.002;
    float s1 = smoothstep(-seam_w, 0.0, d1 - d_max) + 0.002;
    float s2 = smoothstep(-seam_w, 0.0, d2 - d_max) + 0.002;
    float s3 = smoothstep(-seam_w, 0.0, d3 - d_max) + 0.002;

    vec4 t0 = tap_raw(feed_front, 0, car_point);
    vec4 t1 = tap_raw(feed_rear,  1, car_point);
    vec4 t2 = tap_raw(feed_left,  2, car_point);
    vec4 t3 = tap_raw(feed_right, 3, car_point);

    float w0 = t0.a * cam_live[0] * s0;
    float w1 = t1.a * cam_live[1] * s1;
    float w2 = t2.a * cam_live[2] * s2;
    float w3 = t3.a * cam_live[3] * s3;
    float w_sum = w0 + w1 + w2 + w3;

    vec4 c0 = tap_clamped(feed_front, 0, car_point) * s0;
    vec4 c1 = tap_clamped(feed_rear,  1, car_point) * s1;
    vec4 c2 = tap_clamped(feed_left,  2, car_point) * s2;
    vec4 c3 = tap_clamped(feed_right, 3, car_point) * s3;
    float c_sum = c0.a + c1.a + c2.a + c3.a;
    vec3 clamped_col = c_sum > 0.0001
        ? mix(blind_color, (c0.rgb * c0.a + c1.rgb * c1.a + c2.rgb * c2.a + c3.rgb * c3.a) / c_sum * brightness, 0.45)
        : blind_color;
    vec3 raw_col = w_sum > 0.0001
        ? (t0.rgb * w0 + t1.rgb * w1 + t2.rgb * w2 + t3.rgb * w3) / w_sum * brightness
        : clamped_col;
    vec3 color = mix(clamped_col, raw_col, smoothstep(0.0, 0.18, w_sum));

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
            float seam_edge = smoothstep(0.10, 0.0, abs(d_max - d_sec));
            color = mix(color, vec3(0.92, 0.26, 0.26), seam_edge * 0.88);
        }
    }

    // True normalized superellipse stadium chassis plinth + four-tire contact AO
    float floor_mask = 1.0 - smoothstep(0.04, 0.24, car_point.y);
    vec2 nd = max(abs(car_point.xz) / (car_half * vec2(1.12, 1.07)), vec2(0.0001));
    float super_r = pow(pow(nd.x, 3.6) + pow(nd.y, 3.6), 1.0 / 3.6);
    float under_mask = smoothstep(1.02, 0.94, super_r) * floor_mask;

    // ClearSight Transparent Chassis temporal ground-history memory & sapphire wheel-track blueprint
    if (transparent_chassis > 0.01 && under_mask > 0.005) {
        vec3 under_col;
        if (underbody_tex_ready > 0.5) {
            vec2 u_uv = clamp(car_point.xz / (car_half * vec2(1.12, 1.07)) * 0.5 + 0.5, vec2(0.005), vec2(0.995));
            under_col = texture(underbody_tex, u_uv).rgb * brightness * 0.86;
        } else {
            float adv_z = -car_half.y - 0.65 - mod(car_point.z + car_half.y + odometry_scroll, 2.2);
            vec3 adv_pt = vec3(car_point.x * 0.92, 0.0, adv_z);
            vec4 under_f = tap_clamped(feed_front, 0, adv_pt);
            under_col = under_f.a > 0.01 ? under_f.rgb * brightness * 0.78 : color;
        }

        float track_x = abs(abs(car_point.x) - car_half.x * 0.82);
        float track_band = smoothstep(0.13, 0.10, track_x);
        float track_edge = exp(-pow((track_x - 0.115) / 0.014, 2.0));
        float dash = step(0.35, fract((car_point.z + odometry_scroll) * 2.5));
        float axle = exp(-pow((abs(car_point.z) - car_half.y * 0.62) / 0.022, 2.0)) * step(abs(car_point.x), car_half.x * 0.84);
        float spine = exp(-pow(abs(car_point.x) / 0.018, 2.0)) * step(abs(car_point.z), car_half.y * 0.62);

        vec3 sapphire = vec3(0.38, 0.74, 1.0);
        under_col = mix(under_col, sapphire * 0.35, track_band * 0.28);
        under_col = mix(under_col, sapphire, clamp(track_edge * dash * 0.82 + (axle + spine) * 0.52, 0.0, 1.0));
        color = mix(color, under_col, under_mask * transparent_chassis);
    }

    // Individual tire contact-patch occlusion
    vec2 tire_d = (abs(car_point.xz) - vec2(car_half.x * 0.84, car_half.y * 0.62)) / vec2(0.24, 0.42);
    float tire_ao = mix(0.28, 1.0, smoothstep(0.35, 1.35, length(tire_d)));

    // Soft radial ambient occlusion halo onto surrounding asphalt
    float chassis_ao = mix(mix(0.18, 0.68, transparent_chassis), 1.0, smoothstep(0.94, 1.46, super_r));
    color *= mix(1.0, min(chassis_ao, tire_ao), floor_mask);

    // Satin obsidian chassis plinth covering camera nadir blind zone + brushed titanium rim
    float plinth_mask = under_mask * (1.0 - transparent_chassis * 0.90);
    float sheen = 0.5 + 0.5 * cos(nd.x * 2.4);
    vec3 plinth_col = mix(vec3(0.013, 0.016, 0.022), vec3(0.026, 0.033, 0.046), sheen * 0.55);
    color = mix(color, plinth_col, plinth_mask);

    float rim = exp(-pow((super_r - 1.005) / 0.022, 2.0)) * floor_mask;
    color = mix(color, vec3(0.48, 0.70, 0.96), rim * mix(0.28, 0.62, transparent_chassis));

    // Studio showroom horizon vignette + atmospheric rim fade
    float wall_t = smoothstep(fade_from * 0.65, fade_to, car_point.y);
    float horizon_band = sin(clamp((car_point.y - fade_from * 0.45) / max(0.2, fade_to - fade_from * 0.45), 0.0, 1.0) * 3.14159);
    vec3 horizon_tint = fade_color + vec3(0.018, 0.026, 0.040) * horizon_band;
    ALBEDO = mix(color, horizon_tint, wall_t);
}
