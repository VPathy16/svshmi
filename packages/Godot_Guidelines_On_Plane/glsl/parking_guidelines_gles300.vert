#version 300 es
// Pure OpenGL ES 3.0 / WebGL2 Vertex Shader (NO Vulkan / NO SPIR-V extensions).
// Compatible with embedded automotive GPUs (Adreno, Mali, PowerVR, Vivante) & Godot GL Compatibility.
precision highp float;

layout(location = 0) in vec3 a_position;

uniform mat4 u_model_view;
uniform mat4 u_projection;

// Fisheye camera-space vertex warp uniforms (leave u_fisheye_enabled = 0 for rectilinear)
uniform int u_fisheye_enabled;          // 0 = false, 1 = true
uniform float u_fisheye_equidistant;    // 0.0 = pinhole, 1.0 = equidistant (r = f * theta)
uniform float u_fisheye_k1;             // radial barrel (< 0, e.g. -0.18) or pincushion (> 0)
uniform float u_fisheye_k2;             // outer-corner radial trim (e.g. 0.03)
uniform vec2 u_fisheye_principal_offset;// optical center shift in NDC (-0.5 .. +0.5)
uniform float u_fisheye_vertical_scale; // anamorphic vertical scale (default 1.0)

out vec3 v_local;

void main() {
    // Preserve physical meter coordinates on the guideline plane for fragment SDF evaluation
    v_local = a_position;

    if (u_fisheye_enabled != 0) {
        vec3 view_pos = (u_model_view * vec4(a_position, 1.0)).xyz;
        // Clamp behind-camera vertices in front of near plane to avoid w <= 0 flips
        view_pos.z = min(view_pos.z, -0.05);

        vec4 clip = u_projection * vec4(view_pos, 1.0);
        float inv_w = 1.0 / max(0.0001, abs(clip.w));
        vec2 ndc = clip.xy * inv_w;

        float proj_x = max(0.0001, abs(u_projection[0][0]));
        float proj_y = max(0.0001, abs(u_projection[1][1]));
        float aspect = proj_y / proj_x;

        vec2 p = ndc - u_fisheye_principal_offset;
        vec2 p_iso = vec2(p.x * aspect, p.y);
        float r_pin = length(p_iso);

        float theta = atan(length(view_pos.xy), -view_pos.z);
        float r_equi = proj_y * theta;
        float r_base = mix(r_pin, r_equi, u_fisheye_equidistant);

        float r2 = r_base * r_base;
        float barrel = (u_fisheye_k1 < 0.0)
            ? (1.0 / (1.0 - u_fisheye_k1 * r2))
            : (1.0 + u_fisheye_k1 * r2);
        float poly = max(0.08, barrel + u_fisheye_k2 * r2 * r2);
        float scale = (r_pin > 0.0001) ? (r_base * poly) / r_pin : poly;

        vec2 warped_iso = p_iso * scale;
        vec2 warped_ndc = vec2(warped_iso.x / aspect, warped_iso.y * u_fisheye_vertical_scale) + u_fisheye_principal_offset;
        gl_Position = vec4(warped_ndc * clip.w, clip.z, clip.w);
    } else {
        gl_Position = u_projection * u_model_view * vec4(a_position, 1.0);
    }
}
