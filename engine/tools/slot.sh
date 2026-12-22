#!/usr/bin/env bash
# Share a 4-core laptop between several film makers: wait for a free slot, run the command, give the slot back.
# usage: slot.sh look  node tools/capture.mjs sheet ...      (2 at a time: captures, scores, checks)
#        slot.sh render node tools/render.mjs --jobs 2 ...   (1 at a time: every draft and final render)
# A slot whose holder is dead (killed, so its trap never ran) is freed at once; the holder's pid is in <slot>.pid.
# The holder also touches its slot every minute: a slot untouched for 30 minutes is treated as abandoned.
kind="$1"; shift
case "$kind" in look) n=2 ;; render) n=1 ;; *) echo "slot.sh look|render <command>" >&2; exit 2 ;; esac
root="$(cygpath -u "$LOCALAPPDATA")/Temp/fc-slots"; mkdir -p "$root"
t0=$(date +%s); mine=""
while [ -z "$mine" ]; do
  for i in $(seq "$n"); do
    s="$root/$kind-$i"
    if mkdir "$s" 2>/dev/null; then mine="$s"; echo $$ > "$s.pid"; break; fi
    pid="$(cat "$s.pid" 2>/dev/null)"
    if [ -n "$pid" ] && ! kill -0 "$pid" 2>/dev/null && mv "$s.pid" "$s.dead.$$" 2>/dev/null; then # one waiter wins the move
      if [ "$(cat "$s.dead.$$")" = "$pid" ]; then rm -f "$s.dead.$$"; rmdir "$s" 2>/dev/null; else mv "$s.dead.$$" "$s.pid"; fi
    fi
    if [ -n "$(find "$s" -maxdepth 0 -mmin +30 2>/dev/null)" ]; then rmdir "$s" 2>/dev/null; fi
  done
  [ -n "$mine" ] || sleep 2
done
# keep the slot fresh while the command runs, so a long render is not mistaken for an abandoned one
( while sleep 60 && kill -0 $$ 2>/dev/null; do touch -c "$mine"; done ) >/dev/null 2>&1 &
beat=$!
trap 'kill "$beat" 2>/dev/null; rm -f "$mine.pid"; rmdir "$mine" 2>/dev/null' EXIT INT TERM
echo "[slot] $(basename "$mine") after $(( $(date +%s) - t0 )) s" >&2
"$@"
