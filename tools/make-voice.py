"""Records every line of the game with the open Kokoro voice and packs it into voice/*.mp3 with an index.
Setup: pip install kokoro-onnx soundfile lameenc; download kokoro-v1.0.onnx and voices-v1.0.bin from the kokoro-onnx releases.
Use:   node tools/voice-lines.mjs > lines.json && python tools/make-voice.py lines.json kokoro-v1.0.onnx voices-v1.0.bin voice [cache folder]
Lines already in the cache folder are kept, so a new line takes a second."""
import sys, os, json, re, hashlib, numpy as np, lameenc
from kokoro_onnx import Kokoro
lines, model, voices, out = sys.argv[1:5]; cache = sys.argv[5] if len(sys.argv) > 5 else '.voice-cache'; os.makedirs(cache, exist_ok=True)
VOICE, SR = 'af_heart', 24000
# The Shadow King has his own voice: (speaker, pitch). Without his smoke he is small.
KING = {'Who dares to enter my castle?': ('am_onyx', .84), 'You will never find me!': ('am_onyx', .84), 'This is my biggest power!': ('am_onyx', .84), 'I am sorry. I was just lonely.': ('am_puck', 1.2)}
NAMES = dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'ˈeɪ bˈiː sˈiː dˈiː ˈiː ˈɛf dʒˈiː ˈeɪtʃ ˈaɪ dʒˈeɪ kˈeɪ ˈɛl ˈɛm ˈɛn ˈoʊ pˈiː kjˈuː ˈɑːɹ ˈɛs tˈiː jˈuː vˈiː dˈʌbəljˌuː ˈɛks wˈaɪ zˈiː'.split()))
kokoro = None
TAKES = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voice-takes.json'); takes = json.load(open(TAKES)) if os.path.exists(TAKES) else {}
def tidy(w):  # trim silence, even out the loudness, soften both ends
    on = np.where(np.abs(w) > .012)[0]; w = w[max(0, on[0] - 700):on[-1] + 2600]; rms = np.sqrt(np.mean(w[np.abs(w) > .02] ** 2)); w = np.clip(w * min(.16 / rms, .95 / np.abs(w).max()), -1, 1); w[:400] *= np.linspace(0, 1, 400); w[-1200:] *= np.linspace(1, 0, 1200); return w
def after_pause(w):  # keep only what follows the longest pause inside the clip
    n = 240; on = np.where(np.array([np.abs(w[i:i + n]).max() for i in range(0, len(w), n)]) > .02)[0]; k = int(np.argmax(np.diff(on))); return w[(on[k + 1] - 2) * n:]
def make(text, end, speed, lead=''):
    """One take. A lead-in ("Now say: ...") gives short words a natural melody; it is cut off afterwards."""
    global kokoro; kokoro = kokoro or Kokoro(model, voices); m = re.fullmatch(r'(?:(.*) )?([A-Za-z])', text)
    if m: ph = (kokoro.tokenizer.phonemize(m[1], 'en-us').strip() + ' ' if m[1] else '') + (kokoro.tokenizer.phonemize(lead, 'en-us').strip() + ' ' if lead else '') + NAMES[m[2].upper()] + (end or '.'); w, _ = kokoro.create(ph, voice=VOICE, speed=speed, is_phonemes=True)
    else: w, _ = kokoro.create((lead + ' ' if lead else '') + text + end, voice=KING.get(text, [VOICE])[0], speed=speed, lang='en-us')
    w = np.asarray(w, np.float32).ravel()
    if text in KING: w = np.interp(np.arange(0, len(w) - 1, KING[text][1]), np.arange(len(w)), w).astype(np.float32)
    return tidy(after_pause(w) if lead else w)
def record(text):
    f = os.path.join(cache, hashlib.md5(text.encode()).hexdigest() + '.npy')
    if os.path.exists(f): return np.load(f)
    end = '' if text[-1] in '.!?' else '?' if re.search(r'\d (plus|minus|times|shared)', text) else '.'
    w = make(text, *takes.get(text, [end, .85 if ' ' not in text else .92])); np.save(f, w); return w
if __name__ == '__main__':
    part = os.environ.get('PART'); packs = json.load(open(lines))
    if part: i, n = map(int, part.split('/')); [record(t) for t in sorted({t for p in packs.values() for t in p})[i::n]]; sys.exit()
    os.makedirs(out, exist_ok=True)
    for name, texts in packs.items():
        blob, index = b'', {}
        for t in texts:
            e = lameenc.Encoder(); e.set_bit_rate(40); e.set_in_sample_rate(SR); e.set_channels(1); e.set_quality(2); e.silence(); b = bytes(e.encode((record(t) * 32767).astype('<i2').tobytes()) + e.flush()); index[t] = [len(blob), len(b)]; blob += b
        open(f'{out}/{name}.mp3', 'wb').write(blob); json.dump(index, open(f'{out}/{name}.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(name, len(texts), len(blob) // 1024, 'KB')
