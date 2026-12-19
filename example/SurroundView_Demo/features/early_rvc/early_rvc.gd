extends Control
## Early rear camera: while SignalHub.Camera.EarlyRvc is true, the rear camera
## fills the whole display and nothing else is drawn: no dock, no vehicle
## panel, no top view, no guidelines.
##
## The scene shows and hides itself. The shell puts it above everything else
## and hides the rest while it is up, so no button below it can be reached.


func _ready() -> void:
	SignalHub.Camera.EarlyRvcChanged.connect(_on_early_rvc_changed)
	_on_early_rvc_changed(SignalHub.Camera.EarlyRvc)


func _on_early_rvc_changed(value: bool) -> void:
	visible = value
