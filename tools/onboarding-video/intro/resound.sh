#!/usr/bin/env bash
# Put new sound and captions on the finished picture without re-encoding it. usage: resound.sh WORK_DIR
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; work="$(cd "$1" && pwd)"; f="$work/Gauntlet_Introduction"
lufs=$(ffmpeg -hide_banner -nostats -i "$work/audio/mix.wav" -af ebur128 -f null - 2>&1 | awk '/^ *I:/ {v=$2} END {print v}')
gain=$(awk -v l="$lufs" 'BEGIN { printf "%.2f", -16 - l }')
ffmpeg -y -v error -i "$f.mp4" -i "$work/audio/mix.wav" -i "$here/captions/Gauntlet_Introduction.srt" -map 0:v -map 1:a -map 2:s -c:v copy \
  -af "volume=${gain}dB,alimiter=limit=0.82:level=0" -ar 48000 -c:a aac -b:a 256k -c:s mov_text -metadata title="Gauntlet — Introduction" \
  -metadata:s:s:0 language=eng -metadata:s:a:0 language=eng -disposition:s:0 0 -movflags +faststart "$f.new.mp4"
mv "$f.new.mp4" "$f.mp4"
