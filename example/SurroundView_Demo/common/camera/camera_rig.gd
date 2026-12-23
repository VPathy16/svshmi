class_name CameraRig
extends RefCounted
## Where the four cameras sit on the car and how each one looks out.
##
## Reads per-camera extrinsics and intrinsics from CameraCalibration (which
## supports runtime overrides via user://camera_calibration.json).

const FOV_DEG := 130.0


## Pose of one camera (SignalEnums.Cam order). The camera looks along -Z of the returned transform.
static func mount(cam: int, car_length_m: float, car_width_m: float) -> Transform3D:
	var half_length := car_length_m * 0.5
	var half_width := car_width_m * 0.5
	var cal := CameraCalibration.get_camera(cam)
	var h := float(cal.get("height_m", 0.9))
	var pitch := float(cal.get("pitch_deg", 22.0))
	var outset := float(cal.get("outset_m", 0.06))
	var ahead := float(cal.get("ahead_m", 0.2))
	match cam:
		SignalEnums.Cam.FRONT:
			return _pose(Vector3(0.0, h, -half_length - outset), 0.0, pitch)
		SignalEnums.Cam.REAR:
			return _pose(Vector3(0.0, h, half_length + outset), 180.0, pitch)
		SignalEnums.Cam.LEFT:
			return _pose(Vector3(-half_width - outset, h, -ahead), 90.0, pitch)
		_:
			return _pose(Vector3(half_width + outset, h, -ahead), -90.0, pitch)


static func fov_deg(cam: int) -> float:
	return float(CameraCalibration.get_camera(cam).get("fov_deg", FOV_DEG))


static func distortion(cam: int) -> float:
	return float(CameraCalibration.get_camera(cam).get("k1", 0.0))


static func _pose(origin: Vector3, yaw_deg: float, pitch_deg: float) -> Transform3D:
	return Transform3D(Basis.from_euler(Vector3(deg_to_rad(-pitch_deg), deg_to_rad(yaw_deg), 0.0)), origin)
