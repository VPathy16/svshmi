extends SceneTree
## Packs each listed feature folder into its own .pck:
##
##   godot --headless --path . --script tools/export_feature_packs.gd
##
## Output: build/packs/<feature>.pck. Ship the packs in a "packs" folder beside
## the executable; the shell loads every pack it finds there.

const FEATURES := ["view_2d", "view_3d", "around_mirror", "blind_mirror"]
const OUT_DIR := "res://build/packs"


func _init() -> void:
	var failed := false
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(OUT_DIR))
	for feature: String in FEATURES:
		var files := _collect("res://features/%s" % feature)
		var target := ProjectSettings.globalize_path("%s/%s.pck" % [OUT_DIR, feature])
		var packer := PCKPacker.new()
		if packer.pck_start(target) != OK:
			printerr("Could not start %s" % target)
			failed = true
			continue
		for file in files:
			packer.add_file(file, file)
		if packer.flush() != OK:
			printerr("Could not write %s" % target)
			failed = true
			continue
		print("%s: %d files -> %s" % [feature, files.size(), target])
	quit(1 if failed else 0)


func _collect(dir: String) -> PackedStringArray:
	var found := PackedStringArray()
	for file in DirAccess.get_files_at(dir):
		if not file.ends_with(".import"):
			found.append(dir.path_join(file))
	for child in DirAccess.get_directories_at(dir):
		found.append_array(_collect(dir.path_join(child)))
	return found
