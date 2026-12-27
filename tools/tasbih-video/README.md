# Tasbih video

Renders the 1080x1920, 2:59 "Astaghfirullah x100" vertical video. Every frame is drawn from code, and it loops seamlessly.

- `./build.sh /some/workdir` builds the full video.
- `node render.cjs still <dir> 12.5 60` saves single frames at those times, in seconds.
- `scene.js` holds the visuals. `BEAT` (seconds per bead), `T0` and `DUR` are at the top; keep the matching values in `audio.py` in sync.
- `audio.py` makes the water, breeze and bead-click soundtrack (no musical instruments).

Fonts (Amiri, Marcellus, Montserrat) are under the SIL Open Font License.
