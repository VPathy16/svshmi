class_name AndroidCameraSource
extends Node
## Zero-copy camera frames on Android Automotive (EVS / HardwareBuffer).
##
## Binds one ExternalTexture per camera to SignalHub.Camera. An Android plugin
## that receives HardwareBuffer frames from the camera service passes each
## buffer id to push_buffer(). Off Android the class reports false from
## attach() and changes nothing, so the mock player keeps supplying frames.

@export var frame_size := Vector2(1280.0, 800.0)

var _textures: Array[Texture2D] = []


## Creates the textures and puts them on the hub. Call once, after the plugin is up.
func attach() -> bool:
	if not ClassDB.class_exists(&"ExternalTexture") or not ClassDB.can_instantiate(&"ExternalTexture"):
		return false
	if OS.get_name() != "Android":
		return false
	for cam in SignalEnums.CAM_COUNT:
		var texture: Texture2D = ClassDB.instantiate(&"ExternalTexture")
		texture.set(&"size", frame_size)
		_textures.append(texture)
		SignalHub.Camera.SetFeed(cam, texture)
	MockPlayer.enabled = false
	return true


## Shows the HardwareBuffer with this id on the camera's texture.
func push_buffer(cam: SignalEnums.Cam, external_buffer_id: int) -> void:
	if cam < _textures.size():
		_textures[cam].call(&"set_external_buffer_id", external_buffer_id)
		var pipeline := get_node_or_null("/root/CameraPipeline")
		if pipeline != null and pipeline.has_method(&"notify_frame"):
			pipeline.call(&"notify_frame", cam)


## OpenGL texture id for plugins that render through a SurfaceTexture instead.
func get_texture_id(cam: SignalEnums.Cam) -> int:
	if cam >= _textures.size():
		return 0
	return _textures[cam].call(&"get_external_texture_id")
