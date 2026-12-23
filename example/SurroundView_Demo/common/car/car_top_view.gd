class_name CarTopView
extends Control
## The car seen from above, to scale in metres, with sensor arcs on all four
## sides, the field of view of the selected camera and the predicted path.
## The side of a camera with a fault stays blank.

enum Path { NONE, AHEAD, BEHIND, BY_GEAR }

const ACCENT := Color(0.23, 0.51, 0.98, 1)
const TRACK := Color(0.145, 0.16, 0.192, 1)
const PATH_COLOR := Color(0.23, 0.51, 0.98, 1)
## Metres from the body to the ring the view angle buttons sit on.
const RING_M := 1.72
## Band colours, nearest first: red, amber, then green while far.
const LEVELS: Array[Color] = [Color(1.0, 0.33, 0.33), Color(1.0, 0.76, 0.26), Color(0.3, 0.86, 0.56), Color(0.3, 0.86, 0.56)]
## Metres from the body to the middle of each band, nearest first.
const BAND_DISTANCES: Array[float] = [0.4, 0.68, 0.96, 1.24]
const BAND_WIDTH_M := 0.17
## Half the angle the bands span on each side, in radians.
const ARC_HALF_ANGLE := 0.96
const GLOW_WIDTHS: Array[float] = [3.0, 1.9, 1.0]
const GLOW_ALPHAS: Array[float] = [0.1, 0.2, 1.0]
## A parking sensor lights the first band whose limit its obstacle is inside, in metres.
const PARKING_LIMITS_M: Array[float] = [0.55, 0.85, 1.15, 1.5]
## Crossing traffic lights the first band whose limit it is inside, in metres.
const TRAFFIC_LIMITS_M: Array[float] = [3.0, 6.0, 10.0, 15.0]

## Top-view artwork of the car, nose up (transparent PNG or SVG).
@export var car_texture: Texture2D
## Optional stitched 2D Bird-Eye View (BEV) surround camera feed behind the vehicle.
@export var bev_texture: Texture2D
@export var car_length_m := 4.6
@export var car_width_m := 1.9
@export var wheelbase_m := 2.9
@export var steering_ratio := 15.0
## Metres of ground shown around the car on each side.
@export var margin_m := 2.1
## Camera whose field of view is highlighted (0 front, 1 rear, 2 left, 3 right), or -1 for none.
@export var active_camera := -1:
	set(value):
		active_camera = value
		queue_redraw()
## Where the predicted path is drawn. It bends with the steering angle.
@export var path := Path.NONE:
	set(value):
		path = value
		queue_redraw()


func _ready() -> void:
	resized.connect(queue_redraw)
	ViewState.settings.changed.connect(queue_redraw)
	SignalHub.Vehicle.SteeringAngleChanged.connect(_redraw_on_value)
	SignalHub.Vehicle.GearChanged.connect(_redraw_on_value)
	SignalHub.Camera.FaultChanged.connect(_redraw_on_indexed)
	SignalHub.Sensor.UltrasonicDistanceChanged.connect(_redraw_on_indexed)
	SignalHub.Sensor.CrossTrafficDistanceChanged.connect(_redraw_on_indexed)


func _redraw_on_value(_value: Variant) -> void:
	queue_redraw()


func _redraw_on_indexed(_index: int, _value: Variant) -> void:
	queue_redraw()


## Pixels per metre that fit the car and its margin into this control.
func scale_px() -> float:
	return minf(size.x / (car_width_m + margin_m * 2.0), size.y / (car_length_m + margin_m * 2.0))


## Car coordinates in metres (x to the right, y towards the rear) to pixels.
func to_px(point_m: Vector2) -> Vector2:
	return size * 0.5 + point_m * scale_px()


## Where the button for one view angle sits, in pixels: 0 is ahead of the nose,
## then clockwise in 45 degree steps. The sides sit beyond the arcs, the
## corners in the gaps between them.
func ring_point(index: int) -> Vector2:
	var half := Vector2(car_width_m, car_length_m) * 0.5
	var side := half + Vector2(RING_M, RING_M)
	var corner := half + Vector2(0.75, 0.45)
	var points: Array[Vector2] = [
		Vector2(0.0, -side.y), Vector2(corner.x, -corner.y), Vector2(side.x, 0.0), Vector2(corner.x, corner.y),
		Vector2(0.0, side.y), Vector2(-corner.x, corner.y), Vector2(-side.x, 0.0), Vector2(-corner.x, -corner.y),
	]
	return to_px(points[index])


func _draw() -> void:
	var unit := scale_px()
	var half := Vector2(car_width_m, car_length_m) * 0.5
	if bev_texture != null:
		var tex_size := bev_texture.get_size()
		if tex_size.x > 0.0 and tex_size.y > 0.0:
			var zoom := maxf(size.x / tex_size.x, size.y / tex_size.y)
			var src_size := size / zoom
			var src := Rect2((tex_size - src_size) * 0.5, src_size)
			draw_texture_rect_region(bev_texture, Rect2(Vector2.ZERO, size), src)
			draw_rect(Rect2(Vector2.ZERO, size), Color(0.04, 0.05, 0.07, 0.32))
	_draw_fault_sectors(half)
	if active_camera >= 0 and not SignalHub.Camera.GetFault(active_camera):
		_draw_field_of_view(half)
	_draw_arcs(half)
	if path != Path.NONE and ViewState.settings.top_view_guidelines:
		_draw_path(half)
	if car_texture != null:
		var tex_sz := car_texture.get_size()
		var draw_h := half.y * 2.18 * unit
		var draw_w := draw_h * (tex_sz.x / maxf(1.0, tex_sz.y)) if tex_sz.y > 0.0 else half.x * 2.2 * unit
		var car_rect := Rect2(size * 0.5 - Vector2(draw_w, draw_h) * 0.5, Vector2(draw_w, draw_h))
		draw_texture_rect(car_texture, Rect2(car_rect.position + Vector2(0.0, 5.0), car_rect.size), false, Color(0.0, 0.0, 0.0, 0.52))
		draw_texture_rect(car_texture, car_rect, false)


## Blacks out the stitched top-view ground sector for any camera reporting a fault.
func _draw_fault_sectors(half: Vector2) -> void:
	var fl := to_px(Vector2(-half.x, -half.y))
	var fr := to_px(Vector2(half.x, -half.y))
	var rr := to_px(Vector2(half.x, half.y))
	var rl := to_px(Vector2(-half.x, half.y))
	var tl := Vector2(0.0, 0.0)
	var tr := Vector2(size.x, 0.0)
	var br := Vector2(size.x, size.y)
	var bl := Vector2(0.0, size.y)
	var polys: Array[PackedVector2Array] = [
		PackedVector2Array([tl, tr, fr, fl]),
		PackedVector2Array([rl, rr, br, bl]),
		PackedVector2Array([tl, fl, rl, bl]),
		PackedVector2Array([fr, tr, br, rr]),
	]
	var seams: Array = [
		[fl, tl, fr, tr],
		[rl, bl, rr, br],
		[fl, tl, rl, bl],
		[fr, tr, rr, br],
	]
	var labels: Array[String] = ["FRONT FAULT", "REAR FAULT", "LEFT FAULT", "RIGHT FAULT"]
	var label_pts: Array[Vector2] = [
		Vector2(size.x * 0.5, fl.y * 0.64),
		Vector2(size.x * 0.5, rr.y + (size.y - rr.y) * 0.36),
		Vector2(fl.x * 0.48, size.y * 0.5 + 66.0),
		Vector2(fr.x + (size.x - fr.x) * 0.52, size.y * 0.5 + 66.0),
	]
	var font := get_theme_default_font()
	var fsize := maxi(11, int(size.x * 0.023))
	for side in 4:
		if not SignalHub.Camera.GetFault(side):
			continue
		draw_colored_polygon(polys[side], Color(0.015, 0.018, 0.024, 0.97))
		var s: Array = seams[side]
		draw_line(s[0], s[1], Color(0.95, 0.28, 0.26, 0.90), 2.0, true)
		draw_line(s[2], s[3], Color(0.95, 0.28, 0.26, 0.90), 2.0, true)
		draw_line(s[0], s[2], Color(0.95, 0.28, 0.26, 0.72), 2.0, true)
		var c := label_pts[side]
		var tri_r := 8.5
		var tri_y := c.y - fsize * 1.65
		var tri := PackedVector2Array([Vector2(c.x, tri_y - tri_r), Vector2(c.x - tri_r * 1.12, tri_y + tri_r * 0.85), Vector2(c.x + tri_r * 1.12, tri_y + tri_r * 0.85)])
		draw_colored_polygon(tri, Color(0.95, 0.28, 0.26, 0.24))
		draw_polyline(PackedVector2Array([tri[0], tri[1], tri[2], tri[0]]), Color(0.98, 0.36, 0.34, 0.96), 1.8, true)
		var txt := labels[side]
		var dim := font.get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize)
		draw_string(font, Vector2(c.x - dim.x * 0.5, c.y + fsize * 0.35), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, Color(0.98, 0.78, 0.76, 0.96))


## A soft fan from the camera position, fading out with distance.
func _draw_field_of_view(half: Vector2) -> void:
	var origins: Array[Vector2] = [Vector2(0.0, -half.y), Vector2(0.0, half.y), Vector2(-half.x, -0.2), Vector2(half.x, -0.2)]
	var facings: Array[float] = [-PI * 0.5, PI * 0.5, PI, 0.0]
	var origin := origins[active_camera]
	var facing := facings[active_camera]
	var points := PackedVector2Array([to_px(origin)])
	var colors := PackedColorArray([Color(ACCENT, 0.34)])
	for step in 17:
		var angle := facing - 1.0 + 2.0 * step / 16.0
		points.append(to_px(origin + Vector2(cos(angle), sin(angle)) * margin_m))
		colors.append(Color(ACCENT, 0.0))
	draw_polygon(points, colors)


## Predicted path of both vehicle edges for the current steering angle.
func _draw_path(half: Vector2) -> void:
	var behind := path == Path.BEHIND
	if path == Path.BY_GEAR:
		behind = SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE
	if SignalHub.Camera.GetFault(1 if behind else 0):
		return
	var wheel_angle := deg_to_rad(SignalHub.Vehicle.SteeringAngle / steering_ratio)
	var direction := 1.0 if behind else -1.0
	for side: float in [-1.0, 1.0]:
		var points := PackedVector2Array()
		for step in 15:
			var travelled := margin_m * 0.8 * step / 14.0
			var local := Vector2(side * half.x, travelled)
			if absf(wheel_angle) >= 0.004:
				var radius := wheelbase_m / tan(wheel_angle)
				var swept := travelled / radius
				local = Vector2(-radius + (radius + side * half.x) * cos(swept), (radius + side * half.x) * sin(swept))
			points.append(to_px(Vector2(local.x, direction * (half.y + local.y))))
		for step in points.size() - 1:
			var fade := 1.0 - 0.8 * step / (points.size() - 1)
			draw_line(points[step], points[step + 1], Color(PATH_COLOR, fade), 3.0, true)


## Four bands on every side of the car: front, rear, left, right.
## Crossing traffic lights a whole band: green while far, then amber, then red.
## A parking sensor lights its own slice of a band on the front or rear.
func _draw_arcs(half: Vector2) -> void:
	var unit := scale_px()
	var centres: Array[Vector2] = [Vector2(0.0, 0.25 - half.y), Vector2(0.0, half.y - 0.25), Vector2(0.25 - half.x, 0.0), Vector2(half.x - 0.25, 0.0)]
	var facings: Array[float] = [-PI * 0.5, PI * 0.5, PI, 0.0]
	for side in 4:
		if SignalHub.Camera.GetFault(side):
			continue
		var centre := to_px(centres[side])
		var from := facings[side] - ARC_HALF_ANGLE
		var to := facings[side] + ARC_HALF_ANGLE
		for band in BAND_DISTANCES.size():
			draw_arc(centre, (0.25 + BAND_DISTANCES[band]) * unit, from, to, 40, TRACK, BAND_WIDTH_M * unit, true)
		_light(centre, _band_within(TRAFFIC_LIMITS_M, SignalHub.Sensor.GetCrossTrafficDistance(side)), from, to)
		if side < 2:
			var per_bumper := SignalEnums.ULTRASONIC_DISTANCE_COUNT / 2
			var slice := ARC_HALF_ANGLE * 2.0 / per_bumper
			# sensors run left to right on both bumpers, so the rear arc is walked the other way
			var turn := 1.0 if side == 0 else -1.0
			for slot in per_bumper:
				var start := facings[side] + (slot * slice - ARC_HALF_ANGLE) * turn
				_light(centre, _band_within(PARKING_LIMITS_M, SignalHub.Sensor.GetUltrasonicDistance(side * per_bumper + slot)), start, start + slice * turn)


## Lights part of one band, with a glow. A band of -1 lights nothing.
func _light(centre: Vector2, band: int, from: float, to: float) -> void:
	if band < 0:
		return
	var unit := scale_px()
	for pass_index in GLOW_WIDTHS.size():
		draw_arc(centre, (0.25 + BAND_DISTANCES[band]) * unit, from, to, 24, Color(LEVELS[band], GLOW_ALPHAS[pass_index]), BAND_WIDTH_M * unit * GLOW_WIDTHS[pass_index], true)


## Index of the first band whose limit the distance is inside, or -1 beyond the last.
func _band_within(limits: Array[float], distance_m: float) -> int:
	for band in limits.size():
		if distance_m < limits[band]:
			return band
	return -1
