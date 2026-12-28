# Qiyam al-Layl cartoon

A 32-second, 1080x1920 3D cartoon with narration. Yusuf, the sets and the animation are all built in code with Blender's Python module.

1. `pip install bpy pillow` (render) and `pip install kokoro-onnx soundfile` (voice and sound); get the Kokoro files as described in `tools/make-voice.py`.
2. `python voice.py kokoro-v1.0.onnx voices-v1.0.bin WORK` records the narration and writes `timing.json`, which every shot is timed to.
   `python voice2.py` (same arguments; also needs `pyworld` and `setuptools<80`) then records the expressive young female voice to fit that timing, as `vo_f.wav`.
3. `python render.py WORK/timing.json FRAMES --part 0/4` (and 1/4, 2/4, 3/4 alongside) renders the frames. It resumes if stopped. `--still 4:3.2` renders one moment of one shot.
4. `python mix.py WORK FRAMES/cuts.json WORK/mix.wav vo_f.wav` makes the sound (voice, night ambience and effects; no musical instruments).
5. `node composite.cjs WORK FRAMES WORK/mix.wav out.mp4` adds titles and captions and encodes. To change only the sound afterwards: `ffmpeg -i out.mp4 -i WORK/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac new.mp4`.

`yusuf.py` is the character, `sets.py` the scenes and acting, `overlay.html` the text. Font: Fredoka (SIL Open Font License).

## Hook version

`python voice_hook.py kokoro-v1.0.onnx voices-v1.0.bin WORK2 FRAMES/cuts.json` records the retention-first script, writing `vo_hook.wav` and its own `timing.json` to WORK2. Then run steps 4 and 5 with WORK2 and `vo_hook.wav`. No 3D rendering is needed. `composite.cjs ... --range a b` does part of the video, so several can run side by side.

## Arabic version

1. `QLANG=ar python render.py WORK/timing.json FRAMES_AR --part 0/1 --shots 4,6` renders the two scenes with signs in Arabic (needs `arabic-reshaper`, `fonttools`). The overlay mirrors them, so they run right to left.
2. `python voice_ar.py SUPERTONIC_DIR WORK_AR FRAMES/cuts.json WHISPER_DIR` records the voice. Both models are archives in the k2-fsa/sherpa-onnx GitHub releases: `tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11` (MIT) and `asr-models/sherpa-onnx-whisper-turbo`. No account or key is needed.
3. Mix with `vo_hook_ar.wav`, then run `ARFRAMES=FRAMES_AR node composite.cjs WORK_AR FRAMES ...`. `"lang":"ar"` in timing.json switches titles and captions to Arabic (Lalezar font, OFL).
