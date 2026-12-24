#!/usr/bin/env bash
# One place in the queue, several looks: syntax first (a broken page would hold the slot), then each line of arguments is
# one capture command.  usage: look.sh "sheet 0b 21b 30 --cols 10 --out out/p1.png" "still 14b 15b"
cd "$(dirname "$0")/.." || exit 1
for f in js/*.js js/scenes/*.js js/*.mjs audio/*.mjs; do cp "$f" .cache/chk-$$.mjs; node --check .cache/chk-$$.mjs || { echo "BAD $f"; exit 1; }; done; rm -f .cache/chk-$$.mjs
export ARGS; ARGS=$(printf '%s\n' "$@")
bash ../../engine/tools/slot.sh look bash -c 'while IFS= read -r l; do [ -z "$l" ] || eval "node $l" < /dev/null; done <<< "$ARGS"'
