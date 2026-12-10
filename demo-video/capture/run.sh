#!/usr/bin/env bash
# Re-records every clip of the demo video from a fresh database:
# fake camera feeds from photos/, the app on its own state, 30 days of mock data,
# then the five recordings into demo-video/public/capture/.
#
#   demo-video/capture/run.sh                 everything
#   demo-video/capture/run.sh staff tasks     only these parts (the stack is still rebuilt)
#   demo-video/capture/run.sh screens         only the screenshots of the user guide (docs/layar)
set -euo pipefail
cd "$(dirname "$0")/../.."
RAW=demo-video/capture/raw
mkdir -p "$RAW"

# A portrait camera feed with a little hand movement: Chrome loops the file as its webcam.
feed() { # <photo> <crop x> <name>
  [ -f "$RAW/$3.y4m" ] && return
  ffmpeg -loglevel error -y -loop 1 -framerate 30 -t 3 -i "demo-video/capture/photos/$1" \
    -vf "crop=1440:2560:$2:0,scale=780:1387,crop=720:1280:'30+14*sin(2*PI*t/3)':'53+20*sin(2*PI*t/3+1.2)',format=yuv420p" \
    -r 30 "$RAW/$3.y4m"
}
feed keluhan-sampah-meluber.jpg 480 kamera-keluhan
feed bukti-sampah-bersih.png 240 kamera-bukti

node demo-video/capture/stack.mjs >"$RAW/stack.log" 2>&1 &
STACK=$!
trap 'kill $STACK 2>/dev/null || true' EXIT
until curl -sf -m 2 http://127.0.0.1:8790/api/health >/dev/null; do
  kill -0 $STACK 2>/dev/null || { cat "$RAW/stack.log"; exit 1; }
  sleep 2
done

node demo-video/capture/seed.mjs
if [ "${1:-}" = screens ]; then
  node demo-video/capture/screens.mjs
  exit
fi
rm -f "$RAW/state.json"
node demo-video/capture/record.mjs "$@"
