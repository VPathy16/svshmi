extends SceneTree
## Fails when a feature reaches into another feature or into the shell:
##
##   godot --headless --path . --script tools/check_dependencies.gd
##
## A feature may reference its own folder and res://common only. Run this in CI.

const TEXT_TYPES := ["gd", "cs", "tscn", "tres", "gdshader"]


func _init() -> void:
	var violations := 0
	var features := DirAccess.get_directories_at("res://features")
	for feature in features:
		for file in _collect("res://features/%s" % feature):
			if not TEXT_TYPES.has(file.get_extension()):
				continue
			var text := FileAccess.get_file_as_string(file)
			for other in features:
				if other != feature and text.contains("res://features/%s/" % other):
					printerr("%s references feature %s" % [file, other])
					violations += 1
			if text.contains("res://shell/"):
				printerr("%s references the shell" % file)
				violations += 1
	print("Dependency check: %d violation(s) across %d feature(s)" % [violations, features.size()])
	quit(1 if violations > 0 else 0)


func _collect(dir: String) -> PackedStringArray:
	var found := PackedStringArray()
	for file in DirAccess.get_files_at(dir):
		found.append(dir.path_join(file))
	for child in DirAccess.get_directories_at(dir):
		found.append_array(_collect(dir.path_join(child)))
	return found
