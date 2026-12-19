class_name PanelState
extends Resource
## What the shared vehicle panel offers around the car and what was picked on it.
##
## The view in front says which buttons it wants. The panel reports taps here.
## Neither knows the other: both only talk to this object on ViewState.

signal buttons_changed(value: Buttons)
signal camera_changed(value: int)
signal angle_changed(value: int)
## A view angle button was tapped. Sent every time, also for the angle already chosen.
signal angle_picked(value: int)

enum Buttons { NONE, CAMERAS, ANGLES }

## View angles around the car: 0 is the front, then clockwise in 45 degree steps.
const ANGLE_COUNT := 8

## Buttons the view in front asks for: one per camera, one per view angle, or none.
var buttons := Buttons.NONE:
	set(value):
		if buttons == value:
			return
		buttons = value
		buttons_changed.emit(value)

## Camera shown in the 2D view, in SignalEnums.Cam order.
var camera := 0:
	set(value):
		if camera == value:
			return
		camera = value
		camera_changed.emit(value)

## View angle the 3D view sits at, or -1 once it has been dragged away from it.
var angle := -1:
	set(value):
		if angle == value:
			return
		angle = value
		angle_changed.emit(value)


## Called by the panel when a view angle button is tapped.
func pick_angle(value: int) -> void:
	angle = value
	angle_picked.emit(value)
