# Qiyam al-Layl cartoon

A 32-second, 1080x1920 3D cartoon with narration. Yusuf, the sets and the animation are all built in code with Blender's Python module.

1. `pip install bpy pillow` (render) and `pip install kokoro-onnx soundfile` (voice and sound); get the Kokoro files as described in `tools/make-voice.py`.
2. `python voice.py kokoro-v1.0.onnx voices-v1.0.bin WORK` records the narration and writes `timing.json`, which every shot is timed to.
3. `python render.py WORK/timing.json FRAMES --part 0/4` (and 1/4, 2/4, 3/4 alongside) renders the frames. It resumes if stopped. `--still 4:3.2` renders one moment of one shot.
4. `python mix.py WORK FRAMES/cuts.json WORK/mix.wav` makes the sound (voice, night ambience and effects; no musical instruments).
5. `node composite.cjs WORK FRAMES WORK/mix.wav out.mp4` adds titles and captions and encodes.

`yusuf.py` is the character, `sets.py` the scenes and acting, `overlay.html` the text. Font: Fredoka (SIL Open Font License).
