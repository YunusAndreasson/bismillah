#!/usr/bin/env bash
# The phone app's suites on this computer, out of sight and without Android: the same Rust and
# the same page in a window as large as a phone's (tests/mobile/host.ts). What only a phone or
# the emulator can show is in mobile/PLAN.md.
#
#   mobile/host.sh                            every suite
#   mobile/host.sh receive|write              one of them
#   mobile/host.sh shots <out-dir> [pages]    the app's screens, to look at
set -euo pipefail
cd "$(dirname "$0")/.."

cargo build -q -p bismillah-print --example frames --example library_frames --locked
(cd mobile && ../node_modules/.bin/tauri build --debug --no-bundle -- --locked)

run() { scripts/headless.sh node "tests/mobile/$1.ts" "${@:2}"; }

# Each has its own invisible screen and folders, so they run side by side, and each says what
# it found once it's through.
all() {
  local parts=(receive:1/2 receive:2/2 write:1/2 write:2/2) pids=() logs status=0 i
  logs=$(mktemp -d)
  for i in "${!parts[@]}"; do
    BISMILLAH_SHARD=${parts[i]#*:} run "${parts[i]%:*}" >"$logs/$i" 2>"$logs/$i.errors" &
    pids+=($!)
  done
  for i in "${!parts[@]}"; do
    wait "${pids[i]}" || { status=1; tail -n 20 "$logs/$i.errors"; }
    cat "$logs/$i"
  done
  rm -r "$logs"
  return "$status"
}

case "${1:-all}" in
  all) all ;;
  receive | write | shots) run "$@" ;;
  *) echo "usage: mobile/host.sh [receive|write|shots <out-dir> [pages]]" >&2; exit 2 ;;
esac
