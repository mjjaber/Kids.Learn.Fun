# Handoff: dhikr videos, moving to my own computer

You are taking over a project from a cloud session. Read this, then the README in each `tools/*-video` folder and `tools/dhikr-coaster`.

## What we are doing

Short vertical Islamic videos (Reels, TikTok, Shorts) that make people do dhikr along with the video. They are beautiful, calming and loop without a visible cut. Everything is original and made in code: 3D in Blender's Python module, titles in a browser canvas, sound in numpy, joined with ffmpeg.

**Why we are moving:** the cloud machine has 4 CPU cores and no graphics card. Frames took about 8.5 s each, a 34 s video took over an hour, and frames were rendered at 648x1152 and enlarged. This computer has 64 GB RAM, a GTX 1080 and a GTX 1070. I want renders to be much faster and sharper.

## Done so far

| Video | Code | Status |
|---|---|---|
| Astaghfirullah tasbih beads, 36 s | `tools/tasbih-video` | delivered |
| Qiyam al-Layl cartoon, 32 s, English and Arabic voice | `tools/qiyam-video` | delivered; a native Arabic check of the wording is still open |
| Dhikr roller coaster, Alpine, 5 phrases, bell, 32 s | `tools/dhikr-coaster` | delivered, "I love it" |
| Ramadan ride at sunset, only أستغفر الله, soft tone, 33.75 s | `tools/dhikr-coaster/ramadan` | delivered, no feedback yet |

Code is on branch `claude/epic-euler-4ldaq3` of `mjjaber/Kids.Learn.Fun`. Finished videos and rendered frames are not in git. The final Arabic Qiyam narration had one line ("أفضل صلاة بعد الفريضة") re-recorded by a script that is not in git either, so `voice_ar.py` alone may mispronounce that word.

## What I like

- Rides with real scenery, golden Arabic, lanterns, crescents and domes. Calm rather than fast: the Ramadan ride averages 20.3 m/s, 15% slower than the first.
- No spoken words in the rides. The Ramadan ride has soft tones, not bells.
- About 30 seconds long. Arabic must be spelled correctly: real fonts and shaping, never AI-generated lettering.
- No paid services, API keys or sign-ups.
- I dislike long waits. Show me stills and a short rough clip **before** any long render. Then send the full video when it is done, without me asking.
- Explain things in plain language. Do not copy the logo or branding of the account that inspired the ride.

## First job: make the graphics cards do the rendering

1. Find out my operating system, installed tools, NVIDIA driver version and free disk space. Tell me before installing or updating anything system-wide.
2. Set up: Python 3.13; `pip install bpy==5.3.1 uharfbuzz fonttools shapely numpy soundfile` (`bpy` may need `--extra-index-url https://download.blender.org/pypi/`); Node with `playwright` 1.63 and its Chromium; ffmpeg.
3. Driver: this `bpy` asks for NVIDIA driver 580 or newer for both CUDA and OptiX. Its files include kernels for this card generation (`kernel_sm_60`). Nothing has been tested on a real GTX 10 card. 580 may be the last driver line for these cards, so check before installing a newer one.
4. `tools/dhikr-coaster/render.py` sets `c.device='CPU'`. Add a GPU option: choose CUDA or OptiX in the Cycles add-on preferences, enable one card per process, set `c.device='GPU'`. Keep CPU as the default.
5. Run one process per card. `--part 0/2` and `--part 1/2` split the frames evenly, but the 1080 is faster, so a split by measured speed or a shared queue is better. Each card must hold the whole scene in its own 8 GB: the memory of the two does not add up. RAM was fine at about 5 GB for two processes.
6. These cards have no ray-tracing cores. Time CUDA against OptiX, and OpenImageDenoise on GPU (it may not support them) against CPU or the OptiX denoiser. Measure, do not assume.
7. Test on the Ramadan ride, frames 0, 28, 470 and 700. Compare 648 wide at 5 samples (the cloud setting) with 1080 wide at more samples. Report seconds per frame, the estimate for all 810 frames, and show me the pictures side by side.

## Making the Ramadan ride, start to finish

From `tools/dhikr-coaster` (bash; in PowerShell set variables with `$env:RIDE="ramadan"`):

```
RIDE=ramadan python render.py FRAMES --spp 5 --size 648 [--frames 0,28] [--part 0/2]
python ramadan/sound.py snd.wav
python -c "import sys,json;sys.path.insert(0,'ramadan');import path as p;json.dump(dict(fps=p.FPS,n=p.N,dur=p.DUR,hits=list(p.hits)),open('ride.json','w'))"
OVERLAY=ramadan/overlay.html node composite.cjs ride.json FRAMES pic.mp4
ffmpeg -i pic.mp4 -i snd.wav -map 0:v -map 1:a -c:v copy -af "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000" -c:a aac -b:a 192k -t 33.75 -movflags +faststart final.mp4
```

`--size` is the width; height follows at 9:16. Rendering skips finished frames, so it can be stopped and resumed, but use a new folder after changing the scene or quality. `composite.cjs` can split its work with `--range a b`, or make stills with `--still 0 28`. For the Alpine ride, leave out `RIDE` and `OVERLAY`, use `sound.py`, put `.` instead of `ramadan` in the `ride.json` line, and use `-t 32`.

## Lessons already paid for

- Merge repeated grass, flowers and trees into one mesh (`bake`); overlapping instances rendered far slower on the CPU.
- Render as an animation, not single frames, so the scene stays in memory.
- Lamps do not light their surroundings: the warm light on the ground is painted in, which avoids noise and time.
- Keep vowel marks off the ring words (they collide); the title at the top has them.
- The track is a closed loop. If you change its length or timing, check the last frame against the first, and the sound where it wraps.
- After any change, look at about 40 small frames from the whole ride for collisions and empty stretches.
- You cannot hear audio. Measure it, say so, and ask me to listen.

## Rules

Work on the branch above, commit and push there, and open no pull request unless I ask. The repository is public: put no personal details, keys or private files in it. Do not commit frames or videos.

Start with step 1 and tell me what you find.
