#!/bin/bash
# shoot.sh <variant> <WxH>: renders screenshots of a generated, already built variant off-screen
G=${GODOT:-godot}   # the .NET build of Godot 4.8
dir=/tmp/gb_out/$1
mkdir -p /tmp/shots
here=$(cd "$(dirname "$0")" && pwd); cp $here/capture.gd $dir/_capture.gd; cp $here/capture.tscn $dir/_capture.tscn
(cd $dir && SHOT_PREFIX=$1 timeout 200 xvfb-run -a -s "-screen 0 2560x1440x24" $G --path . --rendering-driver opengl3 --resolution $2 res://_capture.tscn 2>&1 | grep -E "SCRIPT ERROR|ERROR:|Parse|at:|RECT|Exception" | grep -viE "alsa|audio|status < 0" | head -20)
rm -f $dir/_capture.gd $dir/_capture.tscn $dir/_capture.gd.uid
