extends Node
## Autoload "CameraPipeline": unified HardwareBuffer camera pipeline & frame-freeze watchdog.
##
## Priority order:
## 1. Native C++ GDExtension HardwareBufferCameraServer (AHardwareBuffer* / DMA-BUF / CPU frames pushed by any C++ class).
## 2. AndroidCameraSource (ExternalTexture plugin fallback).
## 3. MockPlayer (desk simulation until first real HardwareBuffer frame lands).

signal backend_changed(backend_name: String)

const PREFERRED_PIPELINE := "auto"
const FRAME_WATCHDOG_ENABLED := true
const FRAME_TIMEOUT_MS := 500
const DEFAULT_FRAME_SIZE := Vector2i(1280, 800)
const AUTO_DISABLE_MOCK := true

var active_backend := "mock"
var _hwbuffer_server: Node
var _android: AndroidCameraSource
var _last_frame_ms: Array[int] = [0, 0, 0, 0]
var _frame_counts: Array[int] = [0, 0, 0, 0]
var _fps: Array[float] = [0.0, 0.0, 0.0, 0.0]
var _fps_accum := 0.0
var _watchdog_tripped: Array[bool] = [false, false, false, false]
var _real_frame_received := false


func _ready() -> void:
	var now := Time.get_ticks_msec()
	for i in SignalEnums.CAM_COUNT:
		_last_frame_ms[i] = now
	_select_backend()


func _select_backend() -> void:
	if PREFERRED_PIPELINE != "mock_only" and ClassDB.class_exists(&"HardwareBufferCameraServer") and ClassDB.can_instantiate(&"HardwareBufferCameraServer"):
		_hwbuffer_server = ClassDB.instantiate(&"HardwareBufferCameraServer")
		add_child(_hwbuffer_server)
		_hwbuffer_server.call(&"configure", DEFAULT_FRAME_SIZE.x, DEFAULT_FRAME_SIZE.y)
		if _hwbuffer_server.has_signal(&"frame_presented"):
			_hwbuffer_server.connect(&"frame_presented", _on_hwbuffer_frame)
		if _hwbuffer_server.has_signal(&"camera_fault_changed"):
			_hwbuffer_server.connect(&"camera_fault_changed", _on_hwbuffer_fault)
		if _hwbuffer_server.call(&"attach_to_hub"):
			active_backend = "cpp_hwbuffer"
			backend_changed.emit(active_backend)
			return
	if PREFERRED_PIPELINE != "mock_only" and (PREFERRED_PIPELINE == "android_evs" or OS.get_name() == "Android"):
		_android = AndroidCameraSource.new()
		add_child(_android)
		if _android.attach():
			active_backend = "android_evs"
			backend_changed.emit(active_backend)
			return
	active_backend = "mock"
	backend_changed.emit(active_backend)


func _on_hwbuffer_frame(cam: int, texture: Texture2D) -> void:
	if not _real_frame_received and AUTO_DISABLE_MOCK:
		_real_frame_received = true
		MockPlayer.enabled = false
	if texture != null:
		SignalHub.Camera.SetFeed(cam, texture)
	notify_frame(cam)


func _on_hwbuffer_fault(cam: int, faulted: bool, reason: String) -> void:
	SignalHub.Camera.SetFault(cam, faulted)
	if faulted:
		SignalHub.RecordFault("HWBUF_FAULT_%d" % cam, reason if not reason.is_empty() else "HardwareBuffer camera fault")


## Called by any camera backend (C++ HardwareBuffer, EVS, V4L2, MockPlayer) whenever a fresh frame lands.
func notify_frame(cam: int) -> void:
	if cam < 0 or cam >= SignalEnums.CAM_COUNT:
		return
	_last_frame_ms[cam] = Time.get_ticks_msec()
	_frame_counts[cam] += 1
	if _watchdog_tripped[cam]:
		_watchdog_tripped[cam] = false
		SignalHub.Camera.SetFault(cam, false)


func get_camera_fps(cam: int) -> float:
	if cam < 0 or cam >= _fps.size():
		return 0.0
	return _fps[cam]


func _process(delta: float) -> void:
	_fps_accum += delta
	if _fps_accum >= 1.0:
		for cam in SignalEnums.CAM_COUNT:
			_fps[cam] = float(_frame_counts[cam]) / _fps_accum
			_frame_counts[cam] = 0
		_fps_accum = 0.0
	if not FRAME_WATCHDOG_ENABLED or active_backend == "mock":
		return
	var now := Time.get_ticks_msec()
	for cam in SignalEnums.CAM_COUNT:
		if now - _last_frame_ms[cam] > FRAME_TIMEOUT_MS and not SignalHub.Camera.GetFault(cam):
			_watchdog_tripped[cam] = true
			SignalHub.Camera.SetFault(cam, true)
			SignalHub.RecordFault("CAM_FREEZE_%d" % cam, "Frame stream timeout (>%d ms)" % FRAME_TIMEOUT_MS)
