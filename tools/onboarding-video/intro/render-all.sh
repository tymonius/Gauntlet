#!/usr/bin/env bash
# Render every scene (resumable: finished scenes are skipped), join them, add sound.
# usage: render-all.sh WORK_DIR    (see README for what WORK_DIR holds)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; work="$(cd "$1" && pwd)"; mkdir -p "$work/scenes"
cuts=(0 5.2 9 16.35 19.35 28.2 33.85 42.6 47.2 54 68.3 73 76.35 84.55 90 95 101.5); fps=24; seg="${SEG:-48}"
# Scenes are cut into short segments (each a fresh browser, which keeps memory flat) that always break at shot cuts.
list="$work/scenes/list.txt"; : > "$list"; jobs=()
fr() { awk -v t="$1" -v f=$fps 'BEGIN { printf "%d", t * f + .5 }'; }
for ((i = 0; i < ${#cuts[@]} - 1; i++)); do
  z=$(fr "${cuts[i+1]}")
  for ((a = $(fr "${cuts[i]}"); a < z; a += seg)); do
    b=$((a + seg < z ? a + seg : z)); f="$work/scenes/$(printf %02d-%04d "$i" "$a").mp4"; echo "file '$f'" >> "$list"
    [[ -f "$f" ]] || jobs+=("$a $b $f")
  done
done
# a scene is renamed into place only when FFmpeg finishes cleanly, so a stopped run can simply be restarted
((${#jobs[@]})) && printf '%s\n' "${jobs[@]}" | HERE="$here" WORK="$work" xargs -P "${JOBS:-2}" -L1 bash -c 'node "$HERE/render.mjs" --work="$WORK" --from-frame="$0" --to-frame="$1" --out="$2"'
ffmpeg -y -v error -f concat -safe 0 -i "$list" -c copy "$work/picture.mp4"
# one fixed gain to -16 LUFS (keeps the quiet opening quiet), with a safety limiter
lufs=$(ffmpeg -hide_banner -nostats -i "$work/audio/mix.wav" -af ebur128 -f null - 2>&1 | awk '/^ *I:/ {v=$2} END {print v}')
gain=$(awk -v l="$lufs" 'BEGIN { printf "%.2f", -16 - l }')
# picture.mp4 is the near-lossless master; the delivery file is a two-pass 9 Mb/s encode of it
v=(-c:v libx264 -preset slow -b:v "${RATE:-9M}" -maxrate 16M -bufsize 24M -profile:v high -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -passlogfile "$work/x264")
ffmpeg -y -v error -i "$work/picture.mp4" "${v[@]}" -pass 1 -an -f null /dev/null
ffmpeg -y -v error -i "$work/picture.mp4" -i "$work/audio/mix.wav" -i "$here/captions/Gauntlet_Introduction.srt" \
  -map 0:v -map 1:a -map 2:s "${v[@]}" -pass 2 -af "volume=${gain}dB,alimiter=limit=0.82:level=0" -ar 48000 -c:a aac -b:a 256k -c:s mov_text \
  -metadata title="Gauntlet — Introduction" -metadata:s:s:0 language=eng -metadata:s:a:0 language=eng -disposition:s:0 0 -movflags +faststart "$work/Gauntlet_Introduction.mp4"
want=$(fr "${cuts[-1]}"); got=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 "$work/Gauntlet_Introduction.mp4")
[[ "$want" == "$got" ]] || { echo "frame count $got, expected $want" >&2; exit 1; }
ffprobe -v error -show_entries format=duration,size -of default=nw=1 "$work/Gauntlet_Introduction.mp4"
