#!/usr/bin/env bash
# Render the factions film. Resumable: finished segments are skipped.   usage: render-all.sh WORK_DIR
# Draft: SIZE=960 SAMPLES=4 NAME=draft render-all.sh WORK_DIR    Full quality: no variables.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; work="$(cd "$1" && pwd)"; name="${NAME:-full}"; dir="$work/$name"; mkdir -p "$dir"; fps=24; seg="${SEG:-96}"
r=(node "$here/../intro/render.mjs" --film=factions --work="$work"); list="$dir/list.txt"; : > "$list"; jobs=()
"${r[@]}" --cuts 2>/dev/null > "$work/cuts.txt"
while read -r id a b; do
  s=$(awk -v t="$a" 'BEGIN { printf "%d", t * 24 + .5 }'); z=$(awk -v t="$b" 'BEGIN { printf "%d", t * 24 + .5 }')
  for ((i = s; i < z; i += seg)); do e=$((i + seg < z ? i + seg : z)); f="$dir/$(printf %05d "$i")-$id.mp4"; echo "file '$f'" >> "$list"; [[ -f "$f" ]] || jobs+=("$i $e $f"); done
done < "$work/cuts.txt"
if ((${#jobs[@]})); then printf '%s\n' "${jobs[@]}" | WORK="$work" R="$here/../intro/render.mjs" xargs -P "${JOBS:-2}" -L1 bash -c 'node "$R" --film=factions --work="$WORK" --w="${SIZE:-1920}" ${SAMPLES:+--n=$SAMPLES} --from-frame="$0" --to-frame="$1" --out="$2" 2>&1 | grep -v 404 || true; [[ -f "$2" ]]'; fi
ffmpeg -y -v error -f concat -safe 0 -i "$list" -c copy "$dir/picture.mp4"; n=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 "$dir/picture.mp4"); echo "$n frames"
[[ "$n" == "$z" ]] || { echo "expected $z frames" >&2; exit 1; }
