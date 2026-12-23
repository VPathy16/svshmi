class_name CameraCalibration
extends RefCounted
## Per-camera extrinsic and intrinsic calibration profile.
##
## Defaults are baked from the builder spec. On target hardware, drop a
## calibrated JSON file at user://camera_calibration.json to override
## mounting and lens distortion at boot without rebuilding the binary.

const BUNDLED_PATH := "res://common/camera/calibration.json"
const OVERRIDE_PATH := "user://camera_calibration.json"
const ALLOW_OVERRIDE := true
const ASPECT := 1.7778

static var _cache: Dictionary = {}


static func defaults() -> Dictionary:
	return {
		"front": { "height_m": 0.9, "pitch_deg": 22.0, "fov_deg": 130.0, "outset_m": 0.06, "ahead_m": 0.0, "k1": 0.0 },
		"rear": { "height_m": 0.9, "pitch_deg": 22.0, "fov_deg": 130.0, "outset_m": 0.06, "ahead_m": 0.0, "k1": 0.0 },
		"left": { "height_m": 1.0, "pitch_deg": 30.0, "fov_deg": 130.0, "outset_m": 0.1, "ahead_m": 0.2, "k1": 0.0 },
		"right": { "height_m": 1.0, "pitch_deg": 30.0, "fov_deg": 130.0, "outset_m": 0.1, "ahead_m": 0.2, "k1": 0.0 },
	}


static func get_camera(cam: int) -> Dictionary:
	if _cache.is_empty():
		reload()
	const KEYS := ["front", "rear", "left", "right"]
	var key: String = KEYS[clampi(cam, 0, 3)]
	return _cache.get(key, defaults()[key])


static func reload() -> void:
	_cache = defaults()
	_merge_file(BUNDLED_PATH)
	if ALLOW_OVERRIDE:
		_merge_file(OVERRIDE_PATH)


static func _merge_file(path: String) -> void:
	if not FileAccess.file_exists(path):
		return
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	var cams: Variant = (parsed as Dictionary).get("cameras", {})
	if typeof(cams) != TYPE_DICTIONARY:
		return
	for key: String in ["front", "rear", "left", "right"]:
		if (cams as Dictionary).has(key) and typeof((cams as Dictionary)[key]) == TYPE_DICTIONARY:
			_cache[key].merge((cams as Dictionary)[key], true)
