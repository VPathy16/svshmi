shader_type canvas_item;
// Pure OpenGL / GLES 3.0 (gl_compatibility) 2D automotive camera lens dewarp & 180-deg panorama shader.

uniform vec2 source_uv_pos = vec2(0.0);
uniform vec2 source_uv_size = vec2(1.0);
uniform float k1 = 0.0;
uniform float k2 = 0.0;
uniform vec2 principal_offset = vec2(0.0);
uniform float roll_rad = 0.0;
uniform int optic_mode = 0; // 0 = Dewarped Rectilinear, 1 = 180-deg Cylindrical Panorama
uniform float brightness = 1.0;
uniform float mirrored = 0.0;
uniform float alpha_mul = 1.0;

void fragment() {
    vec2 uv = UV;
    if (mirrored > 0.5) {
        uv.x = 1.0 - uv.x;
    }
    vec2 p = (uv - 0.5) * 2.0 - principal_offset;

    if (abs(roll_rad) > 0.0001) {
        float cr = cos(roll_rad);
        float sr = sin(roll_rad);
        p = vec2(p.x * cr - p.y * sr, p.x * sr + p.y * cr);
    }

    if (optic_mode == 1) {
        // 180-deg wide cylindrical cross-traffic panorama projection
        float xNorm = p.x;
        p.x = atan(xNorm * 1.75) / 1.05165;
        p.y *= mix(0.84, 1.14, xNorm * xNorm * 0.62);
    }

    float r2 = dot(p, p);
    float radial = 1.0 + k1 * min(r2, 2.6) + k2 * min(r2 * r2, 6.5);
    vec2 warped = clamp(p * radial * 0.5 + 0.5, vec2(0.002), vec2(0.998));
    vec2 sample_uv = source_uv_pos + warped * source_uv_size;

    vec3 col = texture(TEXTURE, sample_uv).rgb * brightness;
    float vig = 1.0 - 0.10 * smoothstep(0.65, 1.45, length((UV - 0.5) * 2.0));
    COLOR = vec4(col * vig, alpha_mul * COLOR.a);
}
