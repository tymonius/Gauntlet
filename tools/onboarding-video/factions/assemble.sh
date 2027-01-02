#!/usr/bin/env bash
# Join a rendered picture with the mix and captions.   usage: assemble.sh WORK_DIR NAME [OUT.mp4]    NAME: the render's NAME, full or draft
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; work="$1"; name="$2"; out="${3:-$work/Gauntlet_Six_Factions.mp4}"
lufs=$(ffmpeg -hide_banner -nostats -i "$work/audio/mix.wav" -af ebur128 -f null - 2>&1 | awk '/^ *I:/ {v=$2} END {print v}'); gain=$(awk -v l="$lufs" 'BEGIN { printf "%.2f", -16 - l }')
ffmpeg -y -v error -i "$work/$name/picture.mp4" -i "$work/audio/mix.wav" -i "$here/captions/Gauntlet_Six_Factions.srt" -map 0:v -map 1:a -map 2:s \
  -c:v libx264 -preset slow -crf "${CRF:-19}" -maxrate 16M -bufsize 24M -profile:v high -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -af "volume=${gain}dB,alimiter=limit=0.82:level=0" -ar 48000 -c:a aac -b:a 256k -c:s mov_text -metadata title="Gauntlet — The Six Factions" -metadata:s:s:0 language=eng -metadata:s:a:0 language=eng -disposition:s:0 0 -movflags +faststart "$out"
ffprobe -v error -show_entries format=duration,size -of default=nw=1 "$out"
