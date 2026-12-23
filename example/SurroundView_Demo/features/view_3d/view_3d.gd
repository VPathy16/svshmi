extends Control
## 3D view: the car on its carpet inside a bowl that the four camera feeds
## are projected onto. Drag to orbit, pinch or scroll to zoom, or tap one of
## the eight view angles on the shared vehicle panel.
## The guideline on the bowl floor follows the steering angle.

const PROJECTION := preload("res://common/bowl/bowl_projection.gdshader")
const FEEDS: Array[StringName] = [&"feed_front", &"feed_rear", &"feed_left", &"feed_right"]
## Seconds a tapped view angle takes to arrive.
const SNAP_SECONDS := 0.35

@export_group("Bowl")
@export var floor_radius_m := 4.8
@export var rim_radius_m := 7.2
@export var bowl_height_m := 2.6
## The rim of the bowl fades into this colour. Match the world background.
@export var fade_color := Color(0.03, 0.035, 0.045, 1)
@export_group("Orbit")
@export var yaw_deg := -28.0
@export_range(12.0, 85.0) var elevation_deg := 34.0
## Elevation every tapped view angle returns to.
@export_range(12.0, 85.0) var angle_elevation_deg := 34.0
@export var distance_m := 11.52
@export var min_distance_m := 6.48
@export var max_distance_m := 18.24
@export_group("Car")
@export var car_length_m := 4.6
@export var car_width_m := 1.9
@export var paint := Color(0.85, 0.87, 0.9)
@export_group("Guideline")
@export var wheelbase_m := 2.9
@export var steering_ratio := 15.0
@export var guideline_length_m := 2.1
@export var guideline_color := Color(0.23, 0.51, 0.98, 1)

@onready var _pivot: Node3D = %Pivot
@onready var _camera: Camera3D = %Camera
@onready var _bowl: MeshInstance3D = %Bowl
@onready var _car_root: Node3D = %Car
@onready var _car_body: MeshInstance3D = %Body
@onready var _safe: MarginContainer = %Safe
@onready var _guideline: MeshInstance3D = %Guidelines3D

const CAR_GLB_PATH := "res://common/car/car_suv.glb"

var _material := ShaderMaterial.new()
var _snap: Tween
var _cameras_dirty := false
var _guide_dirty := false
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
	if not _setup_car_model():
		_car_body.mesh = CarMeshBuilder.build(car_length_m, car_width_m, paint)
	_apply_cameras()
	SignalHub.Camera.FeedChanged.connect(_on_camera_changed)
	SignalHub.Camera.FaultChanged.connect(_on_camera_changed)
	_guide_material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_guide_material.cull_mode = BaseMaterial3D.CULL_DISABLED
	_guide_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_guide_material.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	_guide_material.vertex_color_use_as_albedo = true
	_guide_material.render_priority = 2
	_guide_material.albedo_color = Color(1, 1, 1, 1)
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


## Batch shader uniform and guideline mesh rebuilds once per frame to avoid GPU churn.
func _process(_delta: float) -> void:
	if _cameras_dirty:
		_cameras_dirty = false
		_apply_cameras()
	if _guide_dirty:
		_guide_dirty = false
		_build_guideline()


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and (event.button_mask & MOUSE_BUTTON_MASK_LEFT) != 0:
		_orbit_by(event.relative)
	elif event is InputEventScreenDrag:
		_orbit_by(event.relative)
	elif event is InputEventMagnifyGesture:
		distance_m = clampf(distance_m / maxf(0.1, event.factor), min_distance_m, max_distance_m)
		_apply_orbit()
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			distance_m = clampf(distance_m * 0.92, min_distance_m, max_distance_m)
			_apply_orbit()
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			distance_m = clampf(distance_m * 1.08, min_distance_m, max_distance_m)
			_apply_orbit()


func _orbit_by(relative: Vector2) -> void:
	if _snap != null:
		_snap.kill()
	yaw_deg = wrapf(yaw_deg - relative.x * 0.3, -180.0, 180.0)
	elevation_deg = clampf(elevation_deg + relative.y * 0.2, 12.0, 85.0)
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
	_cameras_dirty = true


## Hands the projection every calibrated camera pose, lens, distortion and frame.
func _apply_cameras() -> void:
	var origins := PackedVector3Array()
	var rights := PackedVector3Array()
	var ups := PackedVector3Array()
	var forwards := PackedVector3Array()
	var lenses := PackedVector2Array()
	var distortions := PackedFloat32Array()
	var live := PackedFloat32Array()
	for cam in SignalEnums.CAM_COUNT:
		var mount := CameraRig.mount(cam, car_length_m, car_width_m)
		var feed: Texture2D = SignalHub.Camera.GetFeed(cam)
		var tan_x := tan(deg_to_rad(clampf(CameraRig.fov_deg(cam), 40.0, 175.0) * 0.5))
		var aspect := 1.7778
		if feed != null and feed.get_height() > 0:
			aspect = float(feed.get_width()) / feed.get_height()
		origins.append(mount.origin)
		rights.append(mount.basis.x)
		ups.append(mount.basis.y)
		forwards.append(-mount.basis.z)
		lenses.append(Vector2(tan_x, tan_x / aspect))
		distortions.append(CameraRig.distortion(cam))
		live.append(0.0 if feed == null or SignalHub.Camera.GetFault(cam) else 1.0)
		_material.set_shader_parameter(FEEDS[cam], feed)
	_material.set_shader_parameter(&"cam_origin", origins)
	_material.set_shader_parameter(&"cam_right", rights)
	_material.set_shader_parameter(&"cam_up", ups)
	_material.set_shader_parameter(&"cam_forward", forwards)
	_material.set_shader_parameter(&"cam_lens", lenses)
	_material.set_shader_parameter(&"cam_distortion", distortions)
	_material.set_shader_parameter(&"cam_live", live)


func _on_settings_changed() -> void:
	_material.set_shader_parameter(&"brightness", ViewState.settings.camera_brightness)
	_guideline.visible = ViewState.settings.guidelines_3d


func _on_drive_changed(_value: Variant) -> void:
	_guide_dirty = true


## Draws TWO distinct layers on the flat 3D bowl floor (never climbing the curved rim):
##  1. Static distance guidelines: straight Red / Amber / Green parallel rails + dashed rungs.
##  2. Dynamic trajectory corridor: curved electric-blue Ackermann steering path + swept ribbon.
func _build_guideline() -> void:
	var wheel_angle := deg_to_rad(SignalHub.Vehicle.SteeringAngle / steering_ratio)
	var direction := 1.0 if SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE else -1.0
	var half := car_width_m * 0.5
	var bumper := car_length_m * 0.5 + 0.08
	var max_flat := maxf(0.8, floor_radius_m - bumper - 0.12)
	var reach := minf(guideline_length_m, max_flat)
	var y_static := 0.032
	var y_dyn := 0.044
	var steps := 28
	_guide_mesh.clear_surfaces()
	_guide_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES, _guide_material)
	# --- 1. STRAIGHT STATIC DISTANCE GUIDELINES (Red / Amber / Green, strictly flat & parallel) ---
	var d1 := reach * 0.34
	var d2 := reach * 0.67
	var d3 := reach
	var bands := [[0.0, d1, Color(0.96, 0.30, 0.28, 0.94)], [d1, d2, Color(0.98, 0.74, 0.22, 0.94)], [d2, d3, Color(0.28, 0.86, 0.56, 0.94)]]
	for band in bands:
		var a_z := direction * (bumper + float(band[0]))
		var b_z := direction * (bumper + float(band[1]))
		var col: Color = band[2]
		_add_strip_colored(Vector3(-half, y_static, a_z), Vector3(-half, y_static, b_z), 0.095, col)
		_add_strip_colored(Vector3(half, y_static, a_z), Vector3(half, y_static, b_z), 0.095, col)
		_add_dashed_rung(Vector3(-half, y_static, b_z), Vector3(half, y_static, b_z), 0.045, Color(1.0, 1.0, 1.0, 0.78))
	# --- 2. DYNAMIC CURVED STEERING CORRIDOR (Electric Blue, flat ground plane) ---
	var left_pts: Array[Vector3] = []
	var right_pts: Array[Vector3] = []
	for step in range(steps + 1):
		var dist := reach * float(step) / float(steps)
		var pl := _path_point(wheel_angle, -half, dist)
		var pr := _path_point(wheel_angle, half, dist)
		left_pts.append(Vector3(pl.x, y_dyn, direction * (bumper + pl.y)))
		right_pts.append(Vector3(pr.x, y_dyn, direction * (bumper + pr.y)))
	# Translucent swept vehicle-corridor fill ribbon
	for step in range(steps):
		var t0 := float(step) / float(steps)
		var t1 := float(step + 1) / float(steps)
		var c0 := Color(guideline_color.r, guideline_color.g, guideline_color.b, lerpf(0.24, 0.06, t0))
		var c1 := Color(guideline_color.r, guideline_color.g, guideline_color.b, lerpf(0.24, 0.06, t1))
		_add_colored_quad(left_pts[step], right_pts[step], right_pts[step + 1], left_pts[step + 1], c0, c0, c1, c1)
	# Bold curved electric-blue dynamic steering rails + far arc bar
	var dyn_col := Color(guideline_color.r, guideline_color.g, guideline_color.b, 0.96)
	for step in range(steps):
		_add_strip_colored(left_pts[step], left_pts[step + 1], 0.08, dyn_col)
		_add_strip_colored(right_pts[step], right_pts[step + 1], 0.08, dyn_col)
	_add_strip_colored(left_pts[steps], right_pts[steps], 0.06, Color(guideline_color.r, guideline_color.g, guideline_color.b, 0.85))
	_guide_mesh.surface_end()


## Ackermann trajectory point (ISO 8855 sign, matching 2D & 360° Top View).
func _path_point(wheel_angle: float, offset: float, travelled: float) -> Vector2:
	if absf(wheel_angle) < 0.004:
		return Vector2(offset, travelled)
	var radius := wheelbase_m / tan(wheel_angle)
	var swept := travelled / radius
	return Vector2(-radius + (radius + offset) * cos(swept), (radius + offset) * sin(swept))


func _add_dashed_rung(a: Vector3, b: Vector3, width: float, col: Color) -> void:
	var dashes := 7
	for i in range(dashes):
		var t0 := float(i) / float(dashes)
		var t1 := (float(i) + 0.56) / float(dashes)
		_add_strip_colored(a.lerp(b, t0), a.lerp(b, t1), width, col)


func _add_strip_colored(from: Vector3, to: Vector3, width: float, col: Color) -> void:
	var delta := to - from
	var across := Vector3(-delta.z, 0.0, delta.x)
	if across.length_squared() < 0.000001:
		return
	across = across.normalized() * width * 0.5
	_add_colored_quad(from - across, from + across, to + across, to - across, col, col, col, col)


func _add_colored_quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, ca: Color, cb: Color, cc: Color, cd: Color) -> void:
	_guide_mesh.surface_set_color(ca)
	_guide_mesh.surface_add_vertex(a)
	_guide_mesh.surface_set_color(cb)
	_guide_mesh.surface_add_vertex(b)
	_guide_mesh.surface_set_color(cc)
	_guide_mesh.surface_add_vertex(c)
	_guide_mesh.surface_set_color(ca)
	_guide_mesh.surface_add_vertex(a)
	_guide_mesh.surface_set_color(cc)
	_guide_mesh.surface_add_vertex(c)
	_guide_mesh.surface_set_color(cd)
	_guide_mesh.surface_add_vertex(d)


## Loads the production 3D SUV glTF/GLB model, aligns its front to -Z, fits it to
## car_width_m x car_length_m, and rests its wheels flush on y = 0.
func _setup_car_model() -> bool:
	var model: Node3D = null
	if ResourceLoader.exists(CAR_GLB_PATH):
		var packed := load(CAR_GLB_PATH) as PackedScene
		if packed != null:
			model = packed.instantiate() as Node3D
	if model == null:
		var abs_path := ProjectSettings.globalize_path(CAR_GLB_PATH)
		if FileAccess.file_exists(abs_path):
			var doc := GLTFDocument.new()
			var state := GLTFState.new()
			if doc.append_from_file(abs_path, state) == OK:
				model = doc.generate_scene(state) as Node3D
	if model == null:
		return false
	for child in _car_root.get_children():
		if child is Node3D:
			(child as Node3D).visible = false
	var holder := Node3D.new()
	holder.name = &"CarModel"
	model.rotation.y = PI
	holder.add_child(model)
	_car_root.add_child(holder)
	var bounds := _merged_aabb(model)
	if bounds.size.x > 0.01 and bounds.size.z > 0.01:
		var sx := car_width_m / bounds.size.x
		var sz := car_length_m / bounds.size.z
		var sy := (sx + sz) * 0.5
		holder.scale = Vector3(sx, sy, sz)
		var center := bounds.position + bounds.size * 0.5
		holder.position = Vector3(center.x * sx, -bounds.position.y * sy, center.z * sz)
	return true


func _merged_aabb(node: Node) -> AABB:
	var has_box := false
	var total := AABB()
	if node is MeshInstance3D:
		var mi := node as MeshInstance3D
		if mi.mesh != null:
			total = mi.mesh.get_aabb()
			has_box = true
	for child in node.get_children():
		var child_box := _merged_aabb(child)
		if child_box.size != Vector3.ZERO:
			total = child_box if not has_box else total.merge(child_box)
			has_box = true
	return total
