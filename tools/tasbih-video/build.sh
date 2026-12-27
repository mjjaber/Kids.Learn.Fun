#!/bin/bash
# build.sh <workdir>  -> <workdir>/astaghfirullah-33.mp4  (needs node + playwright, ffmpeg, python3 + numpy)
set -e; W=$1; mkdir -p "$W/ch"; cd "$(dirname "$0")"; F=1074; C=90
[ -f "$W/a.wav" ] || python3 audio.py "$W/a.wav"
for w in 0 1 2 3; do (for c in 0 1 2; do i=$((c*4+w)); o=$W/ch/$(printf %02d $i).mp4; [ -f "$o" ] && continue
  e=$(((i+1)*C)); [ $e -gt $F ] && e=$F; for try in 1 2 3; do node render.cjs video "$o" $((i*C)) $e >"$W/ch/$i.log" 2>&1 && break; done; done) & done; wait
n=0; for i in "$W"/ch/*.mp4; do n=$((n+$(ffprobe -v error -show_entries stream=nb_frames -of csv=p=0 "$i"))); done
[ $n -eq $F ] || { echo "got $n of $F frames: delete the short chunk in $W/ch and re-run" >&2; exit 1; }
for i in "$W"/ch/*.mp4; do echo "file '$i'"; done > "$W/list.txt"
ffmpeg -y -loglevel error -f concat -safe 0 -i "$W/list.txt" -i "$W/a.wav" -c:v libx264 -preset medium -crf 21 -maxrate 9M -bufsize 18M -profile:v high -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -shortest -movflags +faststart "$W/astaghfirullah-33.mp4"
