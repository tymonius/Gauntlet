#!/usr/bin/env bash
# Build a self-contained work directory outside the repository. Everything here is free; no API keys.
# needs: node 20+, python3, ffmpeg, git, curl, Chrome.   usage: setup.sh WORK_DIR
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; repo="$(cd "$here/../../.." && pwd)"; mkdir -p "$1"; work="$(cd "$1" && pwd)"; cd "$work"
[[ -f package.json ]] || npm init -y >/dev/null; npm i --no-audit --no-fund three@0.188.0 playwright-core
python3 -m venv --system-site-packages .venv; . .venv/bin/activate; pip install -q numpy scipy soundfile opencv-python-headless kokoro-onnx sherpa-onnx
python3 "$here/src/fetch_release.py" cache                                  # official v0.7.2 faces, SHA-256 checked
python3 "$here/src/prepare_textures.py" "$repo" cache tex
mkdir -p tts; for f in kokoro-v1.0.onnx voices-v1.0.bin; do [[ -f tts/$f ]] || curl -L --fail -sS -o "tts/$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"; done
R=https://github.com/k2-fsa/sherpa-onnx/releases/download
[[ -d tts/sherpa-onnx-pocket-tts-int8-2026-01-26 ]] || curl -L --fail -sS "$R/tts-models/sherpa-onnx-pocket-tts-int8-2026-01-26.tar.bz2" | tar xj --no-same-owner -C tts
[[ -d tts/sherpa-onnx-whisper-base.en ]] || curl -L --fail -sS "$R/asr-models/sherpa-onnx-whisper-base.en.tar.bz2" | tar xj --no-same-owner -C tts
[[ -d vsco ]] || git clone --depth 1 https://github.com/sgossner/VSCO-2-CE vsco   # 3.3 GB, CC0
# recorded lines go in vo/<line id>.wav; without them an offline voice stands in (and rewrites line lengths in script.json)
compgen -G "vo/*.wav" > /dev/null || python3 "$here/src/narrate.py" tts vo
python3 "$here/src/score.py" vsco vo audio
python3 "$here/src/captions.py" "$here/captions"
node "$here/validate.mjs" --mod=cache/Mod.json
echo "Ready. Next: $here/render-all.sh $work"
