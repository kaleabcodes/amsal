#!/usr/bin/env bash
# Sample the running benchmark app while the tester exercises the avatar and scrolls the cast.
set -euo pipefail
app_id=${1:-dev.amsal.portraitbenchmark}
duration=${2:-15}
destination=${3:-/tmp/amsal-android-frames}
mkdir -p "$destination"
adb shell pidof "$app_id" >/dev/null || { echo "Launch $app_id before sampling." >&2; exit 1; }
adb shell dumpsys gfxinfo "$app_id" reset >/dev/null
adb shell getprop ro.product.model > "$destination/device.txt"
adb shell getprop ro.build.version.release >> "$destination/device.txt"
: > "$destination/pss-kib.txt"
for ((i=0; i<duration; i++)); do
  adb shell dumpsys meminfo "$app_id" | awk '/TOTAL PSS:/{print $3; exit}' >> "$destination/pss-kib.txt"
  sleep 1
done
adb shell dumpsys gfxinfo "$app_id" framestats > "$destination/frames.txt"
cat "$destination/device.txt"
sed -n '/Total frames rendered:/,/99th percentile:/p' "$destination/frames.txt" | head -12
