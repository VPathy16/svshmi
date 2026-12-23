class_name GuidelineOverlay
extends Control
## Calibrated parking guidelines drawn over a camera view.
##
## Ground points are projected through the active camera calibration profile
## (CameraCalibration) with safe depth clamping and optional distance labels.

@export_group("Vehicle")
@export var track_width_m := 1.9
@export var wheelbase_m := 2.9
@export var steering_ratio := 15.0
@export_group("Camera")
@export var camera_height_m := 0.9
@export var camera_pitch_deg := 22.0
@export var horizontal_fov_deg := 130.0
@export var active_cam: SignalEnums.Cam = SignalEnums.Cam.FRONT:
	set(value):
		active_cam = value
		_sync_calibration()
		queue_redraw()
@export_group("Range")
@export var near_m := 0.5
@export var far_m := 3.0
## Writes the distance beside each cross bar.
@export var show_distance_labels := true

const RED := Color(1.0, 0.33, 0.33)
const AMBER := Color(1.0, 0.78, 0.28)
const GREEN := Color(0.3, 0.86, 0.56)
const PATH := Color(0.23, 0.51, 0.98, 1)


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_sync_calibration()
	resized.connect(queue_redraw)
	ViewState.settings.changed.connect(queue_redraw)
	SignalHub.Vehicle.SteeringAngleChanged.connect(_on_steering_changed)


func _sync_calibration() -> void:
	var cal := CameraCalibration.get_camera(active_cam)
	camera_height_m = float(cal.get("height_m", camera_height_m))
	camera_pitch_deg = float(cal.get("pitch_deg", camera_pitch_deg))
	horizontal_fov_deg = float(cal.get("fov_deg", horizontal_fov_deg))


func _on_steering_changed(_value: float) -> void:
	queue_redraw()


## Ground point in metres (x to the right, y ahead of the camera) to view pixels.
## Guards against near-zero depth to prevent inverted projections under extreme pitch.
func project(ground: Vector2) -> Vector2:
	var pitch := deg_to_rad(camera_pitch_deg)
	var cover := maxf(size.x, size.y * 1.7778)
	var focal := cover * 0.5 / tan(deg_to_rad(clampf(horizontal_fov_deg, 40.0, 175.0)) * 0.5)
	var depth := maxf(0.05, ground.y * cos(pitch) + camera_height_m * sin(pitch))
	var down := camera_height_m * cos(pitch) - ground.y * sin(pitch)
	return Vector2(size.x * 0.5 + focal * ground.x / depth, size.y * 0.5 + focal * down / depth)


func _draw() -> void:
	var settings: ViewSettings = ViewState.settings
	if settings.static_guidelines:
		_draw_static()
	if settings.dynamic_guidelines:
		_draw_dynamic()


func _stroke(from: Vector2, to: Vector2, color: Color, width: float) -> void:
	draw_line(from, to, color, width, true)
	draw_circle(from, width * 0.5, color)
	draw_circle(to, width * 0.5, color)


## Vehicle width as two rails, banded by distance, with a labelled bar at each metre.
func _draw_static() -> void:
	var half := track_width_m * 0.5
	var width := maxf(3.0, size.y * 0.009)
	var font := get_theme_default_font()
	var font_size := maxi(12, int(size.y * 0.034))
	var bands := [[near_m, 1.0, RED], [1.0, 2.0, AMBER], [2.0, far_m, GREEN]]
	for band: Array in bands:
		for side: float in [-1.0, 1.0]:
			_stroke(project(Vector2(side * half, band[0])), project(Vector2(side * half, band[1])), band[2], width)
		var left := project(Vector2(-half, band[1]))
		var right := project(Vector2(half, band[1]))
		draw_dashed_line(left, right, Color(1.0, 1.0, 1.0, 0.85), width * 0.45, width * 1.8)
		if show_distance_labels:
			var label := "%d m" % int(band[1])
			draw_string_outline(font, right + Vector2(width * 2.0, font_size * 0.35), label, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, 4, Color(0.0, 0.0, 0.0, 0.55))
			draw_string(font, right + Vector2(width * 2.0, font_size * 0.35), label, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, Color.WHITE)


## Predicted path of both vehicle edges for the current steering angle, fading with distance.
func _draw_dynamic() -> void:
	var wheel_angle := deg_to_rad(SignalHub.Vehicle.SteeringAngle / steering_ratio)
	var half := track_width_m * 0.5
	var width := maxf(2.0, size.y * 0.007)
	for side: float in [-1.0, 1.0]:
		var previous := project(_path_point(wheel_angle, side * half, near_m))
		for step in range(1, 25):
			var point := project(_path_point(wheel_angle, side * half, near_m + (far_m - near_m) * step / 24.0))
			draw_line(previous, point, Color(PATH, lerpf(1.0, 0.2, step / 24.0)), width, true)
			previous = point


func _path_point(wheel_angle: float, offset: float, travelled: float) -> Vector2:
	if absf(wheel_angle) < 0.004:
		return Vector2(offset, travelled)
	var radius := wheelbase_m / tan(wheel_angle)
	var swept := travelled / radius
	return Vector2(-radius + (radius + offset) * cos(swept), (radius + offset) * sin(swept))
