# Dhikr roller coaster

A 32-second vertical ride that loops without a seam: 20 golden rings, four rounds of five phrases, a bell on each. No voice.

1. `python render.py FRAMES --spp 5 --size 648` renders the ride (Blender as a module: `bpy`, plus `uharfbuzz fonttools shapely numpy`). It can be stopped and resumed.
2. `python sound.py snd.wav` makes the sound (`numpy soundfile`).
3. `node composite.cjs ride.json FRAMES out.mp4` adds the titles, counter and gold bursts. `ride.json` holds `fps, n, dur, hits` from `path.py`. Use `--range a b` to split the work.
4. `ffmpeg -i out.mp4 -i snd.wav -c:v copy -c:a aac final.mp4`

`path.py`: track, timing, ring positions. `scene.py`: the world. `words.py`: Arabic lettering. Fonts: Amiri and Lalezar (OFL).

## Ramadan ride (`ramadan/`)

Only أستغفر الله: 18 star-shaped rings through a lantern-lit city at sunset, 15% slower, a soft swelling tone instead of a bell (33.75 s, loops).
Same steps with `RIDE=ramadan python render.py ...`, `python ramadan/sound.py snd.wav` and `OVERLAY=ramadan/overlay.html node composite.cjs ...`.
