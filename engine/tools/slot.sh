#!/usr/bin/env bash
# Share a 4-core laptop between several film makers: wait for a free slot, run the command, give the slot back.
# usage: slot.sh look  node tools/capture.mjs sheet ...      (2 at a time: captures, scores, checks)
#        slot.sh render node tools/render.mjs --jobs 2 ...   (1 at a time: every draft and final render)
# The holder touches its slot every minute. A slot untouched for 30 minutes is treated as abandoned.
kind="$1"; shift
case "$kind" in look) n=2 ;; render) n=1 ;; *) echo "slot.sh look|render <command>" >&2; exit 2 ;; esac
root="$(cygpath -u "$LOCALAPPDATA")/Temp/fc-slots"; mkdir -p "$root"
t0=$(date +%s); mine=""
while [ -z "$mine" ]; do
  for i in $(seq "$n"); do
    s="$root/$kind-$i"
    if mkdir "$s" 2>/dev/null; then mine="$s"; break; fi
    if [ -n "$(find "$s" -maxdepth 0 -mmin +30 2>/dev/null)" ]; then rmdir "$s" 2>/dev/null; fi
  done
  [ -n "$mine" ] || sleep 2
done
# keep the slot fresh while the command runs, so a long render is not mistaken for an abandoned one
( while sleep 60 && kill -0 $$ 2>/dev/null; do touch -c "$mine"; done ) >/dev/null 2>&1 &
beat=$!
trap 'kill "$beat" 2>/dev/null; rmdir "$mine" 2>/dev/null' EXIT INT TERM
echo "[slot] $(basename "$mine") after $(( $(date +%s) - t0 )) s" >&2
"$@"
