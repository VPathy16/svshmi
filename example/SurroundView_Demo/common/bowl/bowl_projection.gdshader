shader_type spatial;
render_mode unshaded, cull_back;
// Projects the four camera feeds onto the bowl with per-camera radial distortion.
//
// Every fragment is a point in car space (metres, Y up, -Z to the front). Each
// camera that sees the point contributes its pixel, weighted so that frames
// blend where they overlap. The rim fades into the background.

uniform sampler2D feed_front : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_rear : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_left : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_right : source_color, filter_linear, repeat_disable;
// Pose of each camera, in SignalEnums.Cam order.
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
uniform vec3 blind_color : source_color = vec3(0.07, 0.08, 0.1);
uniform vec3 fade_color : source_color = vec3(0.04, 0.05, 0.07);
uniform float fade_from = 0.9;
uniform float fade_to = 2.6;
// Brightness of the camera images, from the settings.
uniform float brightness = 1.0;

varying vec3 car_point;


void vertex() {
	car_point = VERTEX;
}


vec4 tap(sampler2D feed, int cam, vec3 point) {
	vec3 ray = point - cam_origin[cam];
	float depth = dot(ray, cam_forward[cam]);
	if (depth <= 0.05) {
		return vec4(0.0);
	}
	vec2 plane = vec2(dot(ray, cam_right[cam]), dot(ray, cam_up[cam])) / (depth * cam_lens[cam]);
	float r2 = dot(plane, plane);
	plane *= 1.0 + cam_distortion[cam] * min(r2, 2.5);
	float inside = min(1.0 - abs(plane.x), 1.0 - abs(plane.y));
	// Feather the frame edge. Just outside the frame the edge pixels carry on at
	// a very low weight, which closes the gaps between cameras that do not overlap.
	float weight = smoothstep(0.0, 0.12, inside) + 0.003 * smoothstep(-0.7, 0.0, inside);
	// Prefer the camera that looks straight at the point.
	weight *= cam_live[cam] * depth / length(ray);
	if (weight <= 0.0) {
		return vec4(0.0);
	}
	return vec4(texture(feed, clamp(plane, -1.0, 1.0) * vec2(0.5, -0.5) + 0.5).rgb, 1.0) * weight;
}


// The camera whose quarter a point lies in. The quarters meet on the diagonals
// through the corners of the car.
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
	vec4 sum = tap(feed_front, 0, car_point) + tap(feed_rear, 1, car_point) + tap(feed_left, 2, car_point) + tap(feed_right, 3, car_point);
	vec3 color = sum.a > 0.0 ? sum.rgb / sum.a * brightness : blind_color;
	// a camera that is out blanks its whole quarter of the bowl
	if (cam_live[quarter(car_point)] < 0.5) {
		color = blind_color;
	}
	ALBEDO = mix(color, fade_color, smoothstep(fade_from, fade_to, car_point.y));
}
