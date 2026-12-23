#!/usr/bin/env bash
# Render frames through the shared slot: tools/still.sh <look|render> [film.py arguments]
S=E:/Library/01-Workspace/Fortune/fortune-reels/engine/tools/slot.sh
kind="$1"; shift; cd "$(dirname "$0")/.."
bash $S "$kind" "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P blender/film.py -- "$@" 2>&1 | grep -v -E "^(Fra:|Saved:| Time:|$)" 
