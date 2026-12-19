extends Node
## Autoload "HmiTheme": puts the bundled typeface and the theme pictures on the
## project theme at start-up.
##
## They are applied here instead of being referenced from the theme file, so a
## fresh checkout opens cleanly before the engine has imported them.

const REGULAR := "res://common/theme/fonts/manrope-500.woff2"
const BOLD := "res://common/theme/fonts/manrope-700.woff2"
const BOLD_TYPES: Array[StringName] = [&"Title", &"Clock", &"ChipText"]
const ART := "res://common/theme/art/"
## Theme icon name, the control type it belongs to, and the picture.
const ICONS := [
	[&"checked", &"CheckButton", "switch_on.svg"],
	[&"checked_disabled", &"CheckButton", "switch_on.svg"],
	[&"checked_mirrored", &"CheckButton", "switch_on.svg"],
	[&"unchecked", &"CheckButton", "switch_off.svg"],
	[&"unchecked_disabled", &"CheckButton", "switch_off.svg"],
	[&"unchecked_mirrored", &"CheckButton", "switch_off.svg"],
	[&"radio_checked", &"PopupMenu", "dot_on.svg"],
	[&"radio_unchecked", &"PopupMenu", "dot_off.svg"],
	[&"arrow", &"OptionButton", "chevron.svg"],
	[&"grabber", &"HSlider", "knob.svg"],
	[&"grabber_highlight", &"HSlider", "knob.svg"],
	[&"grabber_disabled", &"HSlider", "knob.svg"],
]


func _ready() -> void:
	var theme := ThemeDB.get_project_theme()
	if theme == null:
		return
	if ResourceLoader.exists(REGULAR):
		theme.default_font = load(REGULAR) as Font
	if ResourceLoader.exists(BOLD):
		for type in BOLD_TYPES:
			theme.set_font(&"font", type, load(BOLD) as Font)
	for entry: Array in ICONS:
		var path: String = ART + entry[2]
		if ResourceLoader.exists(path):
			theme.set_icon(entry[0], entry[1], load(path) as Texture2D)
