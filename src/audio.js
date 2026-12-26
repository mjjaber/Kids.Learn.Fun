// All sound is synthesised: no audio files to download.
import { save } from './save.js';
let ac, out, music, verb, theme = 'hub', next = 0, step = 0;
const f = n => 440 * 2 ** ((n - 69) / 12);
export function unlock() {
  if (ac) { ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const comp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = save.sound ? .8 : 0; out.connect(comp).connect(ac.destination);
  verb = ac.createConvolver(); const len = ac.sampleRate * 1.8, b = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; } verb.buffer = b;
  const vg = ac.createGain(); vg.gain.value = .3; verb.connect(vg).connect(out); music = ac.createGain(); music.gain.value = .32; music.connect(out); music.connect(verb);
  next = ac.currentTime + .1; setInterval(sched, 120);
  document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
}
export function setSound(on) { save.sound = on; if (out) out.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); if (!on) window.speechSynthesis?.cancel(); }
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
  whoosh: t => hiss(t, .55, 300, .5, 2600), turn: t => { bell(79, t, .1); hiss(t, .08, 2000, .1); },
  win: t => { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => { bell(n, t + i * .09, .16); }); [60, 64, 67].forEach(n => note(n, t + .7, 1.4, { type: 'triangle', v: .1 })); },
  crack: t => { hiss(t, .12, 1800, .6, 500); note(45, t, .15, { type: 'triangle', v: .4, to: 33 }); }, buy: t => { [79, 83, 86, 91].forEach((n, i) => bell(n, t + i * .06, .13)); },
};
export const sfx = (n, k) => { if (ac && save.sound) FX[n](ac.currentTime + .005, k); };
export const setTheme = t => { theme = t; };
const TH = {
  hub: { bpm: 96, ch: [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [67, 71, 74, 77]], w: 'triangle' },
  math: { bpm: 132, ch: [[57, 60, 64, 69], [53, 57, 60, 65], [60, 64, 67, 72], [55, 59, 62, 67]], w: 'sawtooth', drum: 1 },
  words: { bpm: 80, ch: [[62, 66, 69, 73], [59, 62, 66, 69], [67, 71, 74, 78], [69, 73, 76, 79]], w: 'sine' },
  light: { bpm: 88, ch: [[57, 60, 64, 71], [62, 65, 69, 72], [55, 59, 62, 66], [60, 64, 67, 71]], w: 'triangle' },
};
const PAT = [0, 2, 1, 3, 2, 1, 3, 2, 0, 3, 2, 1, 3, 1, 2, 3];
function sched() {
  if (!ac || ac.state !== 'running') return; const T = TH[theme], s = 60 / T.bpm / 2; if (next < ac.currentTime) next = ac.currentTime + .05;
  while (next < ac.currentTime + .35) {
    const i = step % 16, c = T.ch[(step / 16 | 0) % 4];
    if (i % 2 === 0 || Math.random() < .55) note(c[PAT[i]] + 12, next, .5, { type: T.w === 'sawtooth' ? 'square' : 'sine', v: T.w === 'sawtooth' ? .05 : .13, dest: music });
    if (i % 8 === 0) { note(c[0] - 24, next, s * 7, { type: 'triangle', v: .32, dest: music, a: .02 }); c.forEach(n => note(n, next, s * 8, { type: T.w, v: T.w === 'sawtooth' ? .018 : .045, dest: music, a: .25 })); }
    if (T.drum) { if (i % 4 === 0) note(48, next, .16, { v: .7, to: 26, dest: music }); if (i % 4 === 2) hiss(next, .05, 8000, .14, 7000, music); if (i % 8 === 4) hiss(next, .14, 1900, .28, 1200, music); }
    else if (i % 4 === 2) hiss(next, .03, 6000, .05, 5000, music);
    next += s; step++;
  }
}
/** Read a line aloud: the youngest players cannot read yet. */
let voice;
export function speak(text, rate = .95) {
  const S = window.speechSynthesis; if (!save.sound || !S || !text) return;
  try { voice ??= S.getVoices().find(v => /^en/i.test(v.lang) && /samantha|google us|aria|jenny|female/i.test(v.name)) || S.getVoices().find(v => /^en/i.test(v.lang)); S.cancel(); const m = new SpeechSynthesisUtterance(text); if (voice) m.voice = voice; m.lang = 'en-US'; m.rate = rate; m.pitch = 1.25; m.volume = 1; S.speak(m); } catch { /* no voice on this device */ }
}
