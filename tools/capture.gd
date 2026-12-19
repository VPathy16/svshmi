extends Node
# Test-only driver: opens the shell, sets known signal values, saves screenshots.

var _main: Control

func _ready() -> void:
	_main = load("res://shell/main.tscn").instantiate()
	add_child(_main)
	await _frames(8)
	get_node("/root/MockPlayer").set("enabled", false)
	var hub := get_node("/root/SignalHub")
	var state := get_node("/root/ViewState")
	var vehicle = hub.get("Vehicle")
	var camera = hub.get("Camera")
	if camera != null and _has(camera, "EarlyRvc"): camera.EarlyRvc = false
	_put(vehicle, "SteeringAngle", 210.0)
	_put(vehicle, "Speed", 12.0)
	_put(vehicle, "Gear", 3)
	_put(vehicle, "TurnIndicator", 0)
	state.open_view()
	if hub.get("Sensor") != null:
		if hub.Sensor.has_method("SetUltrasonicDistance"):
			for i in 12: hub.Sensor.SetUltrasonicDistance(i, 0.3 + 0.12 * i)
		if hub.Sensor.has_method("SetCrossTrafficDistance"):
			for side in 4: hub.Sensor.SetCrossTrafficDistance(side, [99.0, 5.0, 12.0, 2.0][side])
	if hub.get("Body") != null:
		hub.Body.SetDoorOpen(0, true)
	_main.show_view(&"view_2d")
	state.panel.camera = 0
	await _shot("1_2d_front")
	var card := _main.find_child("FeedCard", true, false) as Control
	if card != null:
		print("RECT camera view ", card.get_global_rect(), " window ", get_viewport().get_visible_rect().size)
	var selector := _main.find_child("Selector", true, false) as OptionButton
	if selector != null:
		selector.show_popup()
		await _shot("1b_selector")
		selector.get_popup().hide()
	state.panel.camera = 2
	await _shot("1c_2d_left")
	state.panel.camera = 0
	var tune := _main.find_child("Tune", true, false) as Button
	if tune != null:
		tune.button_pressed = true
		await _shot("1d_quick_settings")
		state.settings.camera_brightness = 1.35
		if "static_guidelines" in state.settings: state.settings.static_guidelines = false
		if "dynamic_guidelines" in state.settings: state.settings.dynamic_guidelines = false
		await _shot("1e_quick_bright_no_guides")
		state.settings.camera_brightness = 1.0
		if "static_guidelines" in state.settings: state.settings.static_guidelines = true
		if "dynamic_guidelines" in state.settings: state.settings.dynamic_guidelines = true
		tune.button_pressed = false
	_put(vehicle, "SteeringAngle", -260.0)
	_put(vehicle, "Gear", 1)
	_put(vehicle, "TurnIndicator", 1)
	await _shot("2_2d_reverse_mirrors")
	_put(vehicle, "Gear", 0)
	_put(vehicle, "TurnIndicator", 0)
	_main.show_view(&"view_3d")
	await _shot("3_3d")
	state.panel.pick_angle(1)
	await get_tree().create_timer(0.7).timeout
	await _shot("3b_3d_front_right")
	if camera != null:
		camera.SetFault(2, true)
		await _shot("3c_3d_left_fault")
		_main.show_view(&"view_2d")
		await _shot("4_2d_left_fault")
		camera.SetFault(2, false)
	_main.show_view(&"settings")
	await _shot("5_settings")
	# driving off closes the view; reverse opens it again on the rear camera
	_put(vehicle, "Gear", 3)
	_put(vehicle, "Speed", 22.0)
	await _shot("6_closed")
	print("RECT open after 22 km/h: ", state.open, " can_open: ", state.can_open())
	_put(vehicle, "Speed", 4.0)
	_put(vehicle, "Gear", 1)
	await _shot("7_reverse_reopens")
	print("RECT open after reverse: ", state.open, " panel camera: ", state.panel.camera)
	if camera != null and _has(camera, "EarlyRvc"):
		camera.EarlyRvc = true
		await _shot("8_early_rvc")
		camera.EarlyRvc = false
		await _shot("9_after_early")
	get_tree().quit()

func _has(object: Object, property: String) -> bool:
	if object == null:
		return false
	for entry in object.get_property_list():
		if entry.name == property:
			return true
	return false

func _put(object: Object, property: String, value: Variant) -> void:
	if _has(object, property):
		object.set(property, value)

func _frames(count: int) -> void:
	for i in count:
		await get_tree().process_frame

func _shot(name: String) -> void:
	await _frames(5)
	await RenderingServer.frame_post_draw
	var image := get_viewport().get_texture().get_image()
	image.save_png("/tmp/shots/%s_%s.png" % [OS.get_environment("SHOT_PREFIX"), name])
