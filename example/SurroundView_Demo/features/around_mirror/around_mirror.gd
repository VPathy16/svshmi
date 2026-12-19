extends Control
## Around view mirror: a band with the rear feed, flipped like a mirror. It
## floats over the middle of one edge of the view, where a mirror would hang.
## Opens on reverse gear, or when the shell pins it with set_active().

var _pinned := false


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	SignalHub.Vehicle.GearChanged.connect(_on_gear_changed)
	_refresh()


## Called by the shell when its button is toggled.
func set_active(active: bool) -> void:
	_pinned = active
	_refresh()


func _on_gear_changed(_value: SignalEnums.Gear) -> void:
	_refresh()


func _refresh() -> void:
	visible = _pinned or SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE
