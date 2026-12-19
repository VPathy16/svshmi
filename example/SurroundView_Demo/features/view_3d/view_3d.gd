extends Control
## 3D view: the car on its carpet inside a bowl that the four camera feeds
## are projected onto. Drag to orbit, or tap one of the eight view angles on
## the shared vehicle panel to swing there from wherever the view was left.
## The guideline on the bowl floor follows the steering angle.

const PROJECTION := preload("res://common/bowl/bowl_projection.gdshader")
const FEEDS: Array[StringName] = [&"feed_front", &"feed_rear", &"feed_left", &"feed_right"]
## Seconds a tapped view angle takes to arrive.
const SNAP_SECONDS := 0.35

@export_group("Bowl")
@export var floor_radius_m := 3.6
@export var rim_radius_m := 5.4
@export var bowl_height_m := 2.6
## The rim of the bowl fades into this colour. Match the world background.
@export var fade_color := Color(0.043, 0.052, 0.07, 1)
@export_group("Orbit")
@export var yaw_deg := -28.0
@export_range(12.0, 85.0) var elevation_deg := 34.0
## Elevation every tapped view angle returns to.
@export_range(12.0, 85.0) var angle_elevation_deg := 34.0
@export var distance_m := 12.24
@export_group("Car")
@export var car_length_m := 4.6
@export var car_width_m := 1.9
@export var paint := Color(0.8, 0.83, 0.86)
@export_group("Guideline")
@export var wheelbase_m := 2.9
@export var steering_ratio := 15.0
@export var guideline_length_m := 1.1
@export var guideline_color := Color(0.2, 0.58, 1, 1)

@onready var _pivot: Node3D = %Pivot
@onready var _camera: Camera3D = %Camera
@onready var _bowl: MeshInstance3D = %Bowl
@onready var _car_body: MeshInstance3D = %Body
@onready var _safe: MarginContainer = %Safe
@onready var _guideline: MeshInstance3D = %Guidelines3D

var _material := ShaderMaterial.new()
var _snap: Tween
var _guide_mesh := ImmediateMesh.new()
var _guide_material := StandardMaterial3D.new()


func _ready() -> void:
	_material.shader = PROJECTION
	_material.set_shader_parameter(&"fade_color", fade_color)
	_material.set_shader_parameter(&"fade_from", bowl_height_m * 0.3)
	_material.set_shader_parameter(&"fade_to", bowl_height_m)
	_material.set_shader_parameter(&"car_half", Vector2(car_width_m, car_length_m) * 0.5)
	_bowl.mesh = BowlMeshBuilder.build(floor_radius_m, rim_radius_m, bowl_height_m)
	_bowl.material_override = _material
	_car_body.mesh = CarMeshBuilder.build(car_length_m, car_width_m, paint)
	_apply_cameras()
	SignalHub.Camera.FeedChanged.connect(_on_camera_changed)
	SignalHub.Camera.FaultChanged.connect(_on_camera_changed)
	_guide_material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_guide_material.cull_mode = BaseMaterial3D.CULL_DISABLED
	_guide_material.albedo_color = guideline_color
	_guideline.mesh = _guide_mesh
	_build_guideline()
	SignalHub.Vehicle.SteeringAngleChanged.connect(_on_drive_changed)
	SignalHub.Vehicle.GearChanged.connect(_on_drive_changed)
	ViewState.settings.changed.connect(_on_settings_changed)
	_on_settings_changed()
	ViewState.panel.angle_picked.connect(_on_angle_picked)
	visibility_changed.connect(_claim_panel)
	_claim_panel()
	_apply_orbit()


func _gui_input(event: InputEvent) -> void:
	var motion := event as InputEventMouseMotion
	if motion != null and (motion.button_mask & MOUSE_BUTTON_MASK_LEFT) != 0:
		if _snap != null:
			_snap.kill()
		yaw_deg = wrapf(yaw_deg - motion.relative.x * 0.3, -180.0, 180.0)
		elevation_deg = clampf(elevation_deg + motion.relative.y * 0.2, 12.0, 85.0)
		ViewState.panel.angle = -1
		_apply_orbit()


## Asks the shared vehicle panel for the eight view angle buttons while this view is in front.
func _claim_panel() -> void:
	if is_visible_in_tree():
		ViewState.panel.buttons = PanelState.Buttons.ANGLES


## Called by the shell: the room its floating dock takes from each edge of this
## view, in pixels. The buttons and labels of the view stay inside it.
func set_safe_margins(left: int, top: int, right: int, bottom: int) -> void:
	_safe.add_theme_constant_override(&"margin_left", left)
	_safe.add_theme_constant_override(&"margin_top", top)
	_safe.add_theme_constant_override(&"margin_right", right)
	_safe.add_theme_constant_override(&"margin_bottom", bottom)


## Swings to one of the eight view angles, from wherever the view was dragged
## to. Angle 0 looks at the car from the front, then clockwise in 45 degree steps.
func _on_angle_picked(index: int) -> void:
	if _snap != null:
		_snap.kill()
	# turn the short way round
	var turn := wrapf(180.0 - index * 360.0 / PanelState.ANGLE_COUNT - yaw_deg, -180.0, 180.0)
	_snap = create_tween().set_parallel().set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	_snap.tween_method(_set_yaw, yaw_deg, yaw_deg + turn, SNAP_SECONDS)
	_snap.tween_method(_set_elevation, elevation_deg, angle_elevation_deg, SNAP_SECONDS)


func _set_yaw(value: float) -> void:
	yaw_deg = wrapf(value, -180.0, 180.0)
	_apply_orbit()


func _set_elevation(value: float) -> void:
	elevation_deg = value
	_apply_orbit()


func _apply_orbit() -> void:
	_pivot.rotation_degrees = Vector3(-elevation_deg, yaw_deg, 0.0)
	_camera.position = Vector3(0.0, 0.0, distance_m)


func _on_camera_changed(_index: int, _value: Variant) -> void:
	_apply_cameras()


## Hands the projection every camera pose, lens and frame. A camera with a
## fault is switched off there, which blanks its quarter of the bowl.
func _apply_cameras() -> void:
	var origins := PackedVector3Array()
	var rights := PackedVector3Array()
	var ups := PackedVector3Array()
	var forwards := PackedVector3Array()
	var lenses := PackedVector2Array()
	var live := PackedFloat32Array()
	var tan_x := tan(deg_to_rad(CameraRig.FOV_DEG * 0.5))
	for cam in SignalEnums.CAM_COUNT:
		var mount := CameraRig.mount(cam, car_length_m, car_width_m)
		var feed: Texture2D = SignalHub.Camera.GetFeed(cam)
		var aspect := 1.7778
		if feed != null and feed.get_height() > 0:
			aspect = float(feed.get_width()) / feed.get_height()
		origins.append(mount.origin)
		rights.append(mount.basis.x)
		ups.append(mount.basis.y)
		forwards.append(-mount.basis.z)
		lenses.append(Vector2(tan_x, tan_x / aspect))
		live.append(0.0 if feed == null or SignalHub.Camera.GetFault(cam) else 1.0)
		_material.set_shader_parameter(FEEDS[cam], feed)
	_material.set_shader_parameter(&"cam_origin", origins)
	_material.set_shader_parameter(&"cam_right", rights)
	_material.set_shader_parameter(&"cam_up", ups)
	_material.set_shader_parameter(&"cam_forward", forwards)
	_material.set_shader_parameter(&"cam_lens", lenses)
	_material.set_shader_parameter(&"cam_live", live)


func _on_settings_changed() -> void:
	_material.set_shader_parameter(&"brightness", ViewState.settings.camera_brightness)
	_guideline.visible = ViewState.settings.guidelines_3d


func _on_drive_changed(_value: Variant) -> void:
	_build_guideline()


## The predicted path of both vehicle edges on the bowl floor: ahead of the
## car, or behind it in reverse. Rebuilt whenever the steering angle or the
## gear changes.
func _build_guideline() -> void:
	var wheel_angle := deg_to_rad(SignalHub.Vehicle.SteeringAngle / steering_ratio)
	var direction := 1.0 if SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE else -1.0
	var half := car_width_m * 0.5
	var bumper := car_length_m * 0.5
	var ends: Array[Vector3] = []
	_guide_mesh.clear_surfaces()
	_guide_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES, _guide_material)
	for side: float in [-1.0, 1.0]:
		var previous := Vector3(side * half, 0.03, direction * bumper)
		for step in range(1, 17):
			var point := _path_point(wheel_angle, side * half, guideline_length_m * step / 16.0)
			var next := Vector3(point.x, 0.03, direction * (bumper + point.y))
			_add_strip(previous, next, 0.07)
			previous = next
		ends.append(previous)
	_add_strip(ends[0], ends[1], 0.05)
	_guide_mesh.surface_end()


## Where a point beside the car is after travelling this far on the current steering angle.
func _path_point(wheel_angle: float, offset: float, travelled: float) -> Vector2:
	if absf(wheel_angle) < 0.004:
		return Vector2(offset, travelled)
	var radius := wheelbase_m / tan(wheel_angle)
	var swept := travelled / radius
	return Vector2(-radius + (radius + offset) * cos(swept), (radius + offset) * sin(swept))


func _add_strip(from: Vector3, to: Vector3, width: float) -> void:
	var across := (to - from).cross(Vector3.UP).normalized() * width * 0.5
	var corners: Array[Vector3] = [from - across, from + across, to + across, to - across]
	for index: int in [0, 1, 2, 0, 2, 3]:
		_guide_mesh.surface_add_vertex(corners[index])
