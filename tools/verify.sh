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
  (cd "$dir" && timeout 300 dotnet build -nologo -p:TreatWarningsAsErrors=true -v q > "$log/build.txt" 2>&1); rc_build=$?
  (cd "$dir" && timeout 180 $G --headless --path . --import > "$log/import.log" 2>&1)
  (cd "$dir" && timeout 180 $G --headless --path . --quit-after $FRAMES > "$log/run.log" 2>&1); rc_run=$?
  for scene in "$dir"features/*/*.tscn; do
    rel=${scene#$dir}
    (cd "$dir" && timeout 120 $G --headless --path . "$rel" --quit-after 40 >> "$log/features.log" 2>&1)
  done
  (cd "$dir" && timeout 120 $G --headless --path . res://tools/verification_suite.tscn > "$log/suite.log" 2>&1); rc_suite=$?
  (cd "$dir" && timeout 60 $G --headless --path . --script tools/CheckDependencies.cs > "$log/deps.log" 2>&1); rc_dep=$?
  (cd "$dir" && timeout 60 $G --headless --path . --script tools/ExportFeaturePacks.cs > "$log/packs.log" 2>&1); rc_pack=$?
  # the headless import step of the .NET editor prints harmless lines about uninstantiated editor settings/singletons
  problems=$(grep -hiE "error|warning|failed|invalid|cannot|not found|null instance|exception" "$log"/*.log | grep -viE "^Godot Engine|dummy|Parameter \"singleton\" is null|shutdown_adb_on_exit" | sort | uniq -c | head -40)
  built=$(grep -cE "error|warn" "$log/build.txt")
  echo "== $name: build=$rc_build($built) run=$rc_run suite=$rc_suite deps=$rc_dep packs=$rc_pack"
  if [ "$rc_build" != 0 ] || [ "$built" != 0 ]; then grep -E "error|warn" "$log/build.txt" | sort -u | head -12; status=1; fi
  if [ "$rc_suite" != 0 ] || [ ! -s "$dir/build/reports/junit_results.xml" ]; then echo "  verification_suite or junit_results.xml missing"; status=1; fi
  if [ -n "$problems" ]; then echo "$problems"; status=1; fi
  grep -h "SVS_VERIFICATION_SUITE:" "$log/suite.log" | tail -1
  tail -2 "$log/deps.log" | head -1; tail -3 "$log/packs.log" | grep -c "files ->" | sed 's/^/packs written: /'
done
exit $status
