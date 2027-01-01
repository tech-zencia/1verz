#!/bin/bash
# g.sh N test.mjs args : one browser test for road session N (1-4). All sessions share one lock, so only one browser runs at a time.
# Pictures and results go to $T/N (printed first), in the system temp folder. Set BROWSER to use another Chromium browser than Edge.
# oc.mjs reads its views file from there.
T="${TMPDIR:-/tmp}/lko-roads"; mkdir -p "$T"; command -v cygpath >/dev/null && T="$(cygpath -m "$T")"  # Node on Windows needs C:/ paths
BROWSER="${BROWSER:-/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"
N=$1; H="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$T/$N"; echo "out: $T/$N"
for i in $(seq 110); do mkdir "$T/gpu.lock" 2>/dev/null && break; sleep 1; [ $i = 110 ] && { echo "busy, try again"; exit 3; }; done; trap 'rmdir "$T/gpu.lock"' EXIT
timeout 56 node "$H/$2" "$BROWSER" "$T/$N" "${@:3}"
