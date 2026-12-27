// Music and effects are synthesised; the voice is recorded (voice/).
import { save } from './save.js';
let ac, out, music, verb, theme = 'hub', next = 0, step = 0;
const f = n => 440 * 2 ** ((n - 69) / 12);
export function unlock() {
  if (ac) { ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const comp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = save.sound ? .8 : 0; out.connect(comp).connect(ac.destination);
  verb = ac.createConvolver(); const len = ac.sampleRate * 1.8, b = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; } verb.buffer = b;
  const vg = ac.createGain(); vg.gain.value = .3; verb.connect(vg).connect(out); music = ac.createGain(); music.gain.value = .32; music.connect(out); music.connect(verb);
  next = ac.currentTime + .1; setInterval(sched, 120); loadVoice();
  document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
}
export function setSound(on) { save.sound = on; if (out) out.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); if (!on) hush(); }
function note(n, t, d, { type = 'sine', v = .2, to, dest = out, a = .005 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f(n), t); if (to) o.frequency.exponentialRampToValueAtTime(f(to), t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + .02);
}
function hiss(t, d, freq, v, to, dest = out) { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'bandpass'; q.Q.value = 1.2; q.frequency.setValueAtTime(freq, t); if (to) q.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q).connect(g).connect(dest); s.start(t); }
const bell = (n, t, v = .16) => { note(n, t, .7, { v }); note(n + 12, t, .4, { v: v * .4 }); note(n + 19, t, .25, { v: v * .2 }); };
const major = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const FX = {
  tap: t => note(72, t, .12, { v: .18, to: 79 }), step: t => hiss(t, .06, 900, .05, 500),
  coin: (t, k = 0) => { note(83 + major[k % 8], t, .08, { type: 'square', v: .05 }); note(88 + major[k % 8], t + .06, .25, { type: 'square', v: .05 }); },
  good: (t, k = 0) => { [0, 2, 4].forEach((i, j) => bell(72 + major[Math.min(i + k, 10)], t + j * .07)); },
  bad: t => { note(58, t, .3, { type: 'triangle', v: .25, to: 50 }); note(52, t + .13, .3, { type: 'triangle', v: .2, to: 45 }); },
  pop: (t, k = 0) => { note(60 + k * 2, t, .1, { v: .3, to: 84 + k * 2 }); hiss(t, .05, 3000, .15); bell(72 + major[Math.min(k, 10)], t + .05, .14); },
  snap: (t, k = 0) => { note(52, t, .09, { type: 'triangle', v: .4, to: 40 }); bell(72 + major[Math.min(k, 10)], t + .03, .17); }, jump: t => note(60, t, .35, { type: 'triangle', v: .22, to: 84 }), whoosh: t => hiss(t, .55, 300, .5, 2600), turn: t => { bell(79, t, .1); hiss(t, .08, 2000, .1); },
  win: t => { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => { bell(n, t + i * .09, .16); }); [60, 64, 67].forEach(n => note(n, t + .7, 1.4, { type: 'triangle', v: .1 })); },
  power: (t, k = 2) => { [0, 4, 7, 12, 16].forEach((n, i) => note(55 + n + k * 2, t + i * .055, .22, { type: 'square', v: .07, to: 57 + n + k * 2 })); hiss(t + .2, .5, 500, .4, 5000); }, boom: t => { note(48, t, .55, { type: 'triangle', v: .6, to: 22 }); hiss(t, .45, 900, .7, 160); }, zap: t => { note(90, t, .3, { type: 'sawtooth', v: .07, to: 62 }); hiss(t, .25, 2400, .3, 700); },
  crack: t => { hiss(t, .12, 1800, .6, 500); note(45, t, .15, { type: 'triangle', v: .4, to: 33 }); }, unlock: t => { hiss(t, .05, 2600, .5, 900); note(50, t + .02, .1, { type: 'triangle', v: .4, to: 40 }); [72, 79, 84, 91].forEach((n, i) => bell(n, t + .1 + i * .07, .15)); }, locked: t => { for (const d of [0, .12, .22]) { hiss(t + d, .05, 1500, .3, 700); note(47, t + d, .07, { type: 'triangle', v: .22, to: 42 }); } },
  sing: (t, k = 0) => { const n = 65 + [0, 4, 7, 11, 14][k]; note(n, t, .75, { v: .26, a: .03 }); note(n + 12, t, .5, { v: .07, a: .03 }); note(n, t, .7, { type: 'triangle', v: .09, a: .03 }); },
  roar: t => { note(36, t, 1.3, { type: 'sawtooth', v: .28, to: 24, a: .15 }); note(43, t + .08, 1.1, { type: 'square', v: .1, to: 30, a: .12 }); hiss(t, 1.2, 420, .5, 130); }, rocket: t => { note(44, t, .4, { type: 'triangle', v: .2, to: 26 }); hiss(t, .5, 1400, .22, 300); hiss(t + .18, .4, 5200, .07, 3000); },
  tick: t => hiss(t, .025, 2800, .2, 1900), bong: t => { note(55, t, 1.6, { v: .3 }); note(62, t, 1, { v: .1 }); note(71, t, .7, { v: .07 }); },
  toot: t => { for (const [d, l] of [[0, .16], [.24, .5]]) for (const n of [69, 73, 76]) note(n, t + d, l, { type: 'triangle', v: .13, a: .03 }); }, buy: t => { [79, 83, 86, 91].forEach((n, i) => bell(n, t + i * .06, .13)); },
};
export const sfx = (n, k) => { if (ac && save.sound) FX[n](ac.currentTime + .005, k); };
export const setTheme = t => { theme = t; };
// The better the combo, the faster and fuller the music.
let hype = 0; export const pump = k => { hype = k; };
const TH = {
  hub: { bpm: 96, ch: [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [67, 71, 74, 77]], w: 'triangle' },
  math: { bpm: 148, ch: [[57, 60, 64, 69], [53, 57, 60, 65], [60, 64, 67, 72], [55, 59, 62, 67]], w: 'sawtooth', drum: 1 },
  words: { bpm: 80, ch: [[62, 66, 69, 73], [59, 62, 66, 69], [67, 71, 74, 78], [69, 73, 76, 79]], w: 'sine' },
  build: { bpm: 104, ch: [[65, 69, 72, 76], [60, 64, 67, 72], [62, 65, 69, 74], [58, 62, 65, 70]], w: 'triangle' },
  frost: { bpm: 100, ch: [[64, 67, 71, 76], [60, 64, 67, 72], [67, 71, 74, 79], [62, 66, 69, 74]], w: 'triangle' },
  lava: { bpm: 118, ch: [[52, 55, 59, 64], [48, 52, 55, 60], [50, 53, 57, 62], [47, 51, 54, 59]], w: 'triangle', drum: 1 },
  star: { bpm: 84, ch: [[60, 64, 67, 74], [57, 60, 64, 71], [65, 69, 72, 79], [67, 71, 74, 81]], w: 'sine' },
  boss: { bpm: 152, ch: [[50, 53, 57, 62], [46, 50, 53, 58], [48, 51, 55, 60], [45, 49, 52, 57]], w: 'sawtooth', drum: 1 },
  party: { bpm: 128, ch: [[60, 64, 67, 72], [67, 71, 74, 79], [57, 60, 64, 69], [65, 69, 72, 77]], w: 'sawtooth', drum: 1 },
  coral: { bpm: 88, ch: [[62, 66, 69, 76], [67, 71, 74, 78], [59, 62, 66, 73], [64, 67, 71, 78]], w: 'sine' },
  dino: { bpm: 112, ch: [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67], [52, 55, 59, 62]], w: 'triangle', drum: 1 },
  house: { bpm: 92, ch: [[65, 69, 72, 76], [62, 65, 69, 72], [58, 62, 65, 69], [60, 64, 67, 72]], w: 'triangle' },
  glow: { bpm: 76, ch: [[62, 65, 69, 76], [58, 62, 65, 69], [65, 69, 72, 79], [60, 64, 67, 74]], w: 'sine' },
};
const PAT = [0, 2, 1, 3, 2, 1, 3, 2, 0, 3, 2, 1, 3, 1, 2, 3];
function sched() {
  if (!ac || ac.state !== 'running') return; const T = TH[theme]; if (!T) return; const s = 60 / (T.bpm * (1 + hype * .09)) / 2; if (next < ac.currentTime) next = ac.currentTime + .05;
  while (next < ac.currentTime + .35) {
    const i = step % 16, c = T.ch[(step / 16 | 0) % 4];
    if (i % 2 === 0 || Math.random() < .55) note(c[PAT[i]] + 12, next, .5, { type: T.w === 'sawtooth' ? 'square' : 'sine', v: T.w === 'sawtooth' ? .05 : .13, dest: music });
    if (i % 8 === 0) { note(c[0] - 24, next, s * 7, { type: 'triangle', v: .32, dest: music, a: .02 }); c.forEach(n => note(n, next, s * 8, { type: T.w, v: T.w === 'sawtooth' ? .018 : .045, dest: music, a: .25 })); }
    if (T.drum || hype) { if (i % 4 === 0) note(48, next, .16, { v: .7, to: 26, dest: music }); if (i % 4 === 2) hiss(next, .05, 8000, .14, 7000, music); if (i % 8 === 4) hiss(next, .14, 1900, .28, 1200, music); }
    else if (i % 4 === 2) hiss(next, .03, 6000, .05, 5000, music);
    next += s; step++;
  }
}
/** Read a line aloud: the youngest players cannot read yet.
 *  Lines are recorded ahead of time (see tools/make-voice.py) and kept in packs: core, plus one per age.
 *  If a recording is missing, the device's own voice steps in. */
const packs = {}, clips = new Map(), mute = new Set(); let turn = 0, now = null, spoken = null, voice;
const load = name => packs[name] ??= Promise.all([fetch(`voice/${name}.json`), fetch(`voice/${name}.mp3`)]).then(async ([a, b]) => { if (!a.ok || !b.ok) throw 0; return { at: await a.json(), data: await b.arrayBuffer() }; }).catch(() => { setTimeout(() => delete packs[name], 20000); return null; });
export const loadVoice = () => { load('core'); if (save.age !== null) load('age' + save.age); };
async function clip(text) {
  if (clips.has(text)) return clips.get(text);
  for (const name of ['core', 'age' + save.age]) { const p = await load(name), at = p?.at[text]; if (!at) continue; const b = await ac.decodeAudioData(p.data.slice(at[0], at[0] + at[1])); if (clips.size > 60) clips.delete(clips.keys().next().value); clips.set(text, b); return b; }
}
export const talking = () => !!now || !!window.speechSynthesis?.speaking;
export const hush = () => { turn++; try { now?.stop(); } catch { /* already over */ } now = null; window.speechSynthesis?.cancel(); };
export async function speak(text) {
  if (!save.sound || !text) return; hush(); const me = turn; let b; try { b = ac && await clip(text); } catch { b = null; } if (me !== turn || !save.sound) return;
  if (!b) { mute.add(text); return device(text); }
  if (!spoken) { spoken = ac.createGain(); spoken.gain.value = 1.15; spoken.connect(ac.destination); }
  const s = now = ac.createBufferSource(); s.buffer = b; s.connect(spoken); s.start(); music.gain.setTargetAtTime(.1, ac.currentTime, .06); s.onended = () => { if (now === s) { now = null; music.gain.setTargetAtTime(.32, ac.currentTime, .35); } };
}
speak.missing = mute;
function device(text) {
  const S = window.speechSynthesis; if (!S) return;
  try { voice ??= S.getVoices().find(v => /^en/i.test(v.lang) && /samantha|google us|aria|jenny|female/i.test(v.name)) || S.getVoices().find(v => /^en/i.test(v.lang)); const m = new SpeechSynthesisUtterance(text); if (voice) m.voice = voice; m.lang = 'en-US'; m.rate = .95; m.pitch = 1.15; S.speak(m); } catch { /* no voice on this device */ }
}
