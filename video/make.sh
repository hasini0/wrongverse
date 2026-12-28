#!/bin/bash
# Rebuilds the demo video. Needs: node, ffmpeg, Google Chrome, `npm i puppeteer-core`, a Python with kokoro-onnx and numpy,
# the Kokoro model files in $KOKORO, and the app served at $APP (default http://127.0.0.1:8124/).
set -e; cd "$(dirname "$0")"; PY=${PY:-python3}
$PY tts.py "$KOKORO"; $PY sound.py & node render.mjs; wait
node -e 'const t=require("./work/timeline.json");require("fs").writeFileSync("work/list.txt",t.segs.map(s=>`file ${s.name}.mp4`).join("\n"))'
ffmpeg -v error -y -f concat -safe 0 -i work/list.txt -i work/audio.wav -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k -movflags +faststart ../../wrongverse-demo.mp4
