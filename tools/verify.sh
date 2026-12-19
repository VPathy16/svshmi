#!/bin/bash
# Builds the C# project of every generated variant, then imports and runs it headless in the .NET build of Godot.
# Prints anything that looks like a problem.
G=${GODOT:-godot}   # the .NET build of Godot 4.8
OUT=${1:-/tmp/gb_out}
FRAMES=${2:-90}
status=0
for dir in "$OUT"/*/; do
  name=$(basename "$dir")
  log=/tmp/gb_logs/$name; mkdir -p "$log"; rm -f "$log"/*.log
  (cd "$dir" && timeout 300 dotnet build -nologo -v q > "$log/build.txt" 2>&1); rc_build=$?
  (cd "$dir" && timeout 180 $G --headless --path . --import > "$log/import.log" 2>&1)
  (cd "$dir" && timeout 180 $G --headless --path . --quit-after $FRAMES > "$log/run.log" 2>&1); rc_run=$?
  for scene in "$dir"features/*/*.tscn; do
    rel=${scene#$dir}
    (cd "$dir" && timeout 120 $G --headless --path . "$rel" --quit-after 40 >> "$log/features.log" 2>&1)
  done
  (cd "$dir" && timeout 60 $G --headless --path . --script tools/check_dependencies.gd > "$log/deps.log" 2>&1); rc_dep=$?
  (cd "$dir" && timeout 60 $G --headless --path . --script tools/export_feature_packs.gd > "$log/packs.log" 2>&1); rc_pack=$?
  # the headless import step of the .NET editor prints one harmless line about a missing editor singleton
  problems=$(grep -hiE "error|warning|failed|invalid|cannot|not found|null instance|exception" "$log"/*.log | grep -viE "^Godot Engine|dummy|Parameter \"singleton\" is null" | sort | uniq -c | head -40)
  built=$(grep -cE "error|warn" "$log/build.txt")
  echo "== $name: build=$rc_build($built) run=$rc_run deps=$rc_dep packs=$rc_pack"
  if [ "$rc_build" != 0 ] || [ "$built" != 0 ]; then grep -E "error|warn" "$log/build.txt" | sort -u | head -12; status=1; fi
  if [ -n "$problems" ]; then echo "$problems"; status=1; fi
  tail -2 "$log/deps.log" | head -1; tail -3 "$log/packs.log" | grep -c "files ->" | sed 's/^/packs written: /'
done
exit $status
