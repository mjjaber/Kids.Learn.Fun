// Everything that is drawn. All shapes are made in code; there are no image files.
import { T, axeAt, slideAt, crocAt, snapAt } from './sim.js';
const TAU = Math.PI * 2, INK = '#3a1420';
export const mood = { gore: true };
const flesh = () => mood.gore ? '#d3182b' : '#fff6e2', fleshIn = () => mood.gore ? '#ff6f6f' : '#ffe3b0', bone = '#fff3d6';

export const ell = (c, x, y, rx, ry, r = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(rx, .1), Math.max(ry, .1), r, 0, TAU); };
const fs = (c, f, s = INK, w = 3) => { if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); } };
const poly = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const line = (c, x1, y1, x2, y2, w, col) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineCap = 'round'; c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
const limb = (c, x1, y1, x2, y2, w, col) => { line(c, x1, y1, x2, y2, w + 5, INK); line(c, x1, y1, x2, y2, w, col); };
const rnd = s => { let v = s; return () => (v = (v * 16807 + 11) % 2147483647) / 2147483647; };

/* ---------- Bix, the red panda ---------- */
const FUR = '#f2702b', DARK = '#7c2b1f', CREAM = '#fff1d8', SCARF = '#22b8c9';
export function eyes(c, look, t, x1 = -3, x2 = 13, y = -2) {
  for (const [x, r] of [[x1, 8], [x2, 7.4]]) {
    if (look === 'x') { line(c, x - 5, y - 5, x + 5, y + 5, 3.4, INK); line(c, x + 5, y - 5, x - 5, y + 5, 3.4, INK); continue; }
    if (look === 'happy') { c.beginPath(); c.arc(x, y + 3, 6, Math.PI * 1.1, Math.PI * 1.9); fs(c, null, INK, 3.4); continue; }
    if (look !== 'wide' && t % 3.1 < .12) { line(c, x - 6, y, x + 6, y, 3, INK); continue; }
    const g = look === 'wide' ? 1.25 : 1;
    ell(c, x, y, r * g, 10 * g); fs(c, '#fff', INK, 2.4);
    ell(c, x + (look === 'wide' ? 0 : 2), y + 1, look === 'wide' ? 2.2 : 4.4, look === 'wide' ? 2.6 : 6); fs(c, '#1d0d18', null);
    if (look !== 'wide') { ell(c, x + 3.4, y - 2, 1.7, 2.1); fs(c, '#fff', null); }
  }
}
export function head(c, look = 'normal', t = 1, cut = false) {
  if (cut) { ell(c, -1, 18, 9, 6); fs(c, flesh(), INK, 2.5); ell(c, -1, 21, 3.5, 3); fs(c, bone, INK, 1.5); }
  for (const s of [-1, 1]) { ell(c, s * 17 + 1, -17, 9, 10, s * .5); fs(c, FUR); ell(c, s * 17 + 1, -16, 5, 6, s * .5); fs(c, CREAM, null); }
  ell(c, 0, 0, 25, 21); fs(c, FUR);
  c.save(); ell(c, 0, 0, 24, 20); c.clip();
  ell(c, 7, 13, 17, 11); fs(c, CREAM, null);
  ell(c, -19, 7, 8, 7); fs(c, CREAM, null);
  ell(c, -5, -15, 6, 4, -.3); fs(c, CREAM, null); ell(c, 13, -15, 5, 4, .3); fs(c, CREAM, null);
  ell(c, -9, 10, 3.5, 9, .5); fs(c, DARK, null);
  c.restore();
  eyes(c, look, t);
  ell(c, 8, 7, 4, 2.9); fs(c, INK, null);
  if (look === 'wide') { ell(c, 8, 15, 5, 5); fs(c, '#7d1226', INK, 2); }
  else if (look === 'x') { c.beginPath(); c.moveTo(1, 15); c.quadraticCurveTo(8, 10, 15, 15); fs(c, null, INK, 2.4); ell(c, 12, 17, 3.5, 5, -.2); fs(c, '#ff7d93', INK, 1.8); }
  else { c.beginPath(); c.moveTo(0, 11); c.quadraticCurveTo(8, 20, 16, 11); c.closePath(); fs(c, '#7d1226', INK, 2.2); c.fillStyle = '#fff'; c.fillRect(5.5, 12, 5, 3.5); }
}
export function tail(c, t, run = 0) {
  const w = Math.sin(t * 5 + run * .05) * 5;
  const pts = [[-9, -12], [-22, -12 + w * .3], [-32, -20 + w * .7], [-38, -32 + w]];
  c.lineCap = 'round'; c.lineJoin = 'round';
  const path = n => { c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i <= n; i++) c.lineTo(...pts[i]); };
  path(3); c.strokeStyle = INK; c.lineWidth = 20; c.stroke();
  path(3); c.strokeStyle = FUR; c.lineWidth = 15; c.stroke();
  for (const [x, y] of [[-20, -12 + w * .3], [-30, -18 + w * .6]]) line(c, x, y - 5, x - 1, y + 5, 5, DARK);
  ell(c, -38, -33 + w, 6.5, 6.5); fs(c, DARK, null);
}
// o: t, run, ground, vy, look, headless, arms ('flail'|'up'), only ('body'), swell
export function bix(c, o) {
  const { t = 0, run = 0, ground = true, vy = 0, look = 'normal', headless = false, moving = false, swell = 0 } = o;
  const a = moving && ground ? Math.sin(run * .075) : 0, b = -a, bob = moving && ground ? Math.abs(Math.cos(run * .075)) * 3 : Math.sin(t * 3) * .8;
  tail(c, t, run);
  const air = !ground;
  // far arm and leg
  const arm = (x, k) => {
    let ax = x + k * 11, ay = -10 + Math.abs(k) * -2;
    if (air) { ax = x + (x < 0 ? -11 : 11); ay = vy < 0 ? -31 : -26; }
    if (o.arms === 'flail') { ax = x + Math.sin(t * 28 + x) * 12; ay = -30 + Math.cos(t * 23 + x) * 10; }
    if (o.arms === 'up') { ax = x * 2; ay = -38 + Math.sin(t * 14 + x) * 4; }
    limb(c, x, -20 - bob, ax, ay - bob, 7, DARK);
  };
  const leg = (x, k) => air ? limb(c, x, -8, x + (x < 0 ? -5 : 6), vy < 0 ? -1 : -5, 8, DARK) : limb(c, x, -9, x + k * 10, -4 - Math.max(0, -k) * 5, 8, DARK);
  arm(8, a); leg(5, b);
  ell(c, 0, -16 - bob, 14, 14.5); fs(c, FUR); ell(c, 3.5, -13 - bob, 8, 9); fs(c, DARK, null);
  leg(-5, a);
  if (headless) {
    ell(c, 0, -30 - bob, 8.5, 4.5); fs(c, flesh(), INK, 2.6); ell(c, 0, -30.5 - bob, 5.5, 2.6); fs(c, fleshIn(), null);
    c.fillStyle = bone; c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.roundRect(-2.6, -37 - bob, 5.2, 7, 2); c.fill(); c.stroke();
  }
  line(c, -9, -27 - bob, -21 - Math.abs(a) * 5, -25 - bob + Math.sin(t * 9) * 4, 9, INK);
  line(c, -9, -27 - bob, -21 - Math.abs(a) * 5, -25 - bob + Math.sin(t * 9) * 4, 5, SCARF);
  c.beginPath(); c.moveTo(-10, -28 - bob); c.quadraticCurveTo(0, -21 - bob, 11, -28 - bob); c.strokeStyle = INK; c.lineWidth = 11; c.stroke(); c.strokeStyle = SCARF; c.lineWidth = 6.5; c.stroke();
  if (!headless) { c.save(); c.translate(1, -45 - bob); const s = 1 + swell; c.translate(0, -swell * 14); c.scale(s, s); c.rotate(air ? Math.max(-.15, Math.min(.2, vy / 4000)) : a * .04); head(c, look, t); c.restore(); }
  arm(-9, b);
}

/* ---------- Bits that fly off ---------- */
export function piece(c, p, t) {
  c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale((p.face || 1) * (p.s || 1), p.s || 1);
  switch (p.kind) {
    case 'head': head(c, p.age < 1.1 ? 'wide' : 'x', t, true); break;
    case 'body': bix(c, { t: p.stand > 0 ? t : 0, headless: true, arms: p.stand > 0 ? 'flail' : '', moving: p.stagger && p.stand > 0, run: t * 170 }); break;
    case 'whole': bix(c, { t: 0, look: 'x' }); break;
    case 'left': case 'right': {
      const s = p.kind === 'left' ? -1 : 1;
      c.save(); c.beginPath(); c.rect(s < 0 ? -60 : 2, -80, 58, 100); c.clip(); bix(c, { t: 0, look: 'wide' }); c.restore();
      c.beginPath(); c.moveTo(2, -66); c.quadraticCurveTo(2 - s * 7, -45, 2, -25); c.quadraticCurveTo(2 - s * 5, -14, 2, -2); c.closePath(); fs(c, flesh(), INK, 2.5); line(c, 2 - s, -55, 2 - s, -38, 3.5, fleshIn()); line(c, 2 - s, -22, 2 - s, -10, 3, bone); break;
    }
    case 'arm': limb(c, -8, 0, 7, 0, 8, DARK); ell(c, -10, 0, 3.5, 5); fs(c, flesh(), INK, 2); break;
    case 'tail': c.translate(22, 20); tail(c, 0); ell(c, -8, -12, 5, 7); fs(c, flesh(), INK, 2); break;
    case 'eye': ell(c, 0, 0, 8, 8); fs(c, '#fff', INK, 2.2); ell(c, 2, 0, 4, 4); fs(c, '#1d0d18', null); if (mood.gore) line(c, -8, 1, -15, 4, 3, '#d3182b'); break;
    case 'bone': line(c, -9, 0, 9, 0, 9, INK); for (const x of [-10, 10]) for (const y of [-3, 3]) { ell(c, x, y, 5, 5); fs(c, INK, null); } line(c, -9, 0, 9, 0, 5, bone); for (const x of [-10, 10]) for (const y of [-3, 3]) { ell(c, x, y, 3.2, 3.2); fs(c, bone, null); } break;
    case 'skull': ell(c, 0, -2, 15, 13); fs(c, bone); c.beginPath(); c.roundRect(-8, 7, 16, 8, 3); fs(c, bone); for (const x of [-6, 6]) { ell(c, x, -1, 4.5, 5.5); fs(c, INK, null); } line(c, -3, 9, -3, 14, 1.6, INK); line(c, 3, 9, 3, 14, 1.6, INK); break;
    case 'flat': ell(c, 0, -5, 40, 7); fs(c, FUR); ell(c, 2, -5, 22, 4); fs(c, CREAM, null); limb(c, -34, -4, -48, -3, 6, DARK); limb(c, 34, -4, 48, -3, 6, DARK);
      for (const [x, y] of [[-11, -15], [14, -18]]) { line(c, x, -6, x, y, 3, flesh()); ell(c, x, y - 5, 8, 8); fs(c, '#fff', INK, 2.2); ell(c, x, y - 5, 2.4, 2.4); fs(c, '#1d0d18', null); } break;
  }
  c.restore();
}
export function angel(c, x, y, t, a) {
  c.save(); c.globalAlpha = a * .85; c.translate(x + Math.sin(t * 3) * 10, y); c.scale(.7, .7);
  for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.rotate(Math.sin(t * 14) * .25); ell(c, 26, -30, 19, 9, -.5); fs(c, '#fff', '#8fd3e6', 2.5); c.restore(); }
  c.beginPath(); c.moveTo(-14, -28); c.quadraticCurveTo(-18, 10, -4, 16); c.quadraticCurveTo(12, 6, 14, -28); fs(c, '#eafaff', '#8fd3e6', 2.5);
  c.translate(0, -46); head(c, 'happy', t); ell(c, 0, -34, 15, 4.5); fs(c, null, '#ffd84a', 4); c.restore();
}

/* ---------- Monsters and traps ---------- */
const teeth = (c, x, y, w, n, h) => { for (let i = 0; i < n; i++) { poly(c, [[x + w * i / n, y], [x + w * (i + 1) / n, y], [x + w * (i + .5) / n, y + h]]); fs(c, '#fffbe8', INK, 1.4); } };
const angry = (c, x1, x2, y, r = 6) => { for (const [x, s] of [[x1, 1], [x2, -1]]) { ell(c, x, y, r, r + 1); fs(c, '#fff', INK, 2); ell(c, x + s * 1.5, y + 1, 2.4, 3); fs(c, '#1d0d18', null); line(c, x - 7, y - (s > 0 ? 10 : 5), x + 7, y - (s > 0 ? 5 : 10), 3.6, INK); } };
export const drawEnt = {
  grumble(c, e, t) {
    c.translate(e.x, e.y); c.scale(Math.sign(e.vx) || 1, 1); const w = Math.sin(t * 9) * 3;
    ell(c, -9, -3 - Math.max(0, w), 7, 4.5); fs(c, '#4a1b66'); ell(c, 10, -3 - Math.max(0, -w), 7, 4.5); fs(c, '#4a1b66');
    c.translate(0, -23 + Math.abs(w) * .4);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 9, -15); c.quadraticCurveTo(s * 22, -20, s * 18, -31); c.quadraticCurveTo(s * 8, -26, s * 3, -18); fs(c, '#ffd98a'); }
    c.beginPath(); for (let i = 0; i <= 22; i++) { const a = i / 22 * TAU, r = i % 2 ? 23 : 19.5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r * .95); } fs(c, '#8d3fc4');
    angry(c, -2, 13, -6); c.beginPath(); c.moveTo(-9, 5); c.quadraticCurveTo(5, 2, 18, 5); c.quadraticCurveTo(6, 19, -9, 5); fs(c, '#3b0d2c', INK, 2); teeth(c, -7, 4.6, 23, 5, 6);
  },
  toad(c, e, t) {
    c.translate(e.x, e.y); c.scale(e.dir || -1, 1); const up = e.y < e.y0 - 2; const s = up ? 1.12 : 1 - Math.max(0, .25 - (e.wait ?? 1)) * .8; c.scale(2 - s, s);
    ell(c, -14, -7, 11, 7, up ? .8 : 0); fs(c, '#3f7d1e'); ell(c, 0, -15, 24, 15); fs(c, '#7cc22e'); ell(c, 4, -9, 17, 8); fs(c, '#eaf2a0', null);
    for (const [x, y] of [[-14, -20], [-6, -26], [-18, -13]]) { ell(c, x, y, 3, 2.4); fs(c, '#3f7d1e', null); }
    angry(c, 1, 16, -28); c.beginPath(); c.moveTo(-6, -14); c.quadraticCurveTo(10, -9, 23, -15); fs(c, null, INK, 2.6); teeth(c, 3, -12.2, 14, 3, 5); limb(c, 12, -5, 15, -2, 5, '#3f7d1e');
  },
  spiky(c, e, t) {
    c.translate(e.x, e.y); c.scale(Math.sign(e.vx) || 1, 1); const w = Math.sin(t * 10) * 2;
    for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i * .1); poly(c, [[Math.cos(a - .24) * 17 - 3, Math.sin(a - .24) * 16 - 10], [Math.cos(a) * (38 + i % 2 * 5) - 3, Math.sin(a) * (34 + i % 2 * 5) - 10], [Math.cos(a + .24) * 17 - 3, Math.sin(a + .24) * 16 - 10]]); fs(c, i % 2 ? '#fff0d0' : '#e2474f', INK, 2); }
    ell(c, -8, -3 - Math.max(0, w), 6, 4); fs(c, '#5b3a2c'); ell(c, 9, -3 - Math.max(0, -w), 6, 4); fs(c, '#5b3a2c');
    ell(c, 0, -13, 20, 12); fs(c, '#8a5b41'); ell(c, 14, -11, 10, 8); fs(c, '#d9a878'); ell(c, 23, -11, 3, 3); fs(c, INK, null); ell(c, 13, -15, 4, 5); fs(c, '#fff', INK, 1.8); ell(c, 14.5, -14, 1.8, 2.4); fs(c, INK, null); line(c, 8, -22, 18, -19, 3, INK);
  },
  wasp(c, e, t) {
    c.translate(e.x, e.y); c.scale(Math.sign(e.vx) || 1, 1); c.save(); c.globalAlpha = .75; const f = Math.sin(t * 70) * .5;
    ell(c, -7, -20, 7, 16, -.5 + f); fs(c, '#d8f7ff', '#5b8f9e', 2); ell(c, 5, -20, 6, 14, .2 - f); fs(c, '#d8f7ff', '#5b8f9e', 2); c.restore();
    poly(c, [[-20, -4], [-36, 7], [-17, 7]]); fs(c, INK); ell(c, -6, 0, 19, 13); fs(c, '#ffc21f');
    c.save(); ell(c, -6, 0, 17.5, 11.5); c.clip(); line(c, -12, -14, -14, 14, 6, INK); line(c, -1, -14, -3, 14, 6, INK); c.restore();
    ell(c, 14, -2, 12, 11); fs(c, '#ffc21f'); angry(c, 11, 21, -4, 4.6); c.beginPath(); c.moveTo(10, 5); c.lineTo(20, 4); fs(c, null, INK, 2.4);
  },
  spikes(c, e) {
    const n = Math.round(e.w / 17); for (let i = 0; i < n; i++) { const x = e.x + e.w * (i + .5) / n; const g = c.createLinearGradient(x - 8, 0, x + 8, 0); g.addColorStop(0, '#f4e6c8'); g.addColorStop(1, '#a3825c'); poly(c, [[x - 9, e.y + 3], [x + (i % 2 ? 2 : -2), e.y - 27 - i % 2 * 5], [x + 9, e.y + 3]]); fs(c, g, INK, 2.4); }
  },
  axe(c, e, t) {
    const a = axeAt(e, t).a; c.translate(e.x, e.y); line(c, 0, 0, 0, -900, 9, INK); line(c, 0, 0, 0, -900, 4, '#c9a56b');
    c.rotate(-a); limb(c, 0, 0, 0, e.len, 7, '#9b6a3c'); for (let y = 20; y < e.len - 40; y += 34) line(c, -4, y, 4, y + 5, 2.5, '#5e3a20');
    c.translate(0, e.len); const g = c.createLinearGradient(-34, 0, 34, 0); g.addColorStop(0, '#fff'); g.addColorStop(.3, '#a9bccb'); g.addColorStop(.5, '#6d8294'); g.addColorStop(.7, '#a9bccb'); g.addColorStop(1, '#fff');
    c.beginPath(); c.moveTo(-7, -16); c.quadraticCurveTo(-22, -16, -30, -30); c.quadraticCurveTo(-44, 4, -26, 30); c.quadraticCurveTo(-18, 12, -7, 12); c.lineTo(7, 12); c.quadraticCurveTo(18, 12, 26, 30); c.quadraticCurveTo(44, 4, 30, -30); c.quadraticCurveTo(22, -16, 7, -16); c.closePath(); fs(c, g);
    if (e.bloody) { c.save(); c.clip(); for (const s of [-1, 1]) { ell(c, s * 34, 4, 10, 26); fs(c, flesh(), null); } c.restore(); }
  },
  saw(c, e, t) {
    if (e.dx) { line(c, e.x0 - 10, e.y0, e.x0 + e.dx + 10, e.y0, 12, INK); line(c, e.x0 - 10, e.y0, e.x0 + e.dx + 10, e.y0, 6, '#8d99a3'); }
    if (e.dy) { line(c, e.x0, e.y0 + 14, e.x0, e.y0 - e.dy - 14, 11, INK); line(c, e.x0, e.y0 + 14, e.x0, e.y0 - e.dy - 14, 5, '#8d99a3'); }
    const p = slideAt(e, t); c.translate(p.x, p.y); c.rotate(t * 11);
    c.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; c.lineTo(Math.cos(a) * (e.r - 7), Math.sin(a) * (e.r - 7)); c.lineTo(Math.cos(a + .3) * (e.r + 5), Math.sin(a + .3) * (e.r + 5)); } c.closePath(); fs(c, '#d5e1e8');
    ell(c, 0, 0, e.r * .62, e.r * .62); fs(c, e.bloody ? flesh() : '#aebfca', null); ell(c, 0, 0, 7, 7); fs(c, '#e2474f'); line(c, 0, -e.r * .5, 0, -e.r * .32, 3, '#fff');
  },
  croc(c, e, t) {
    const p = crocAt(e, t); if (p.up < .03) { const k = Math.sin(t * 3) * 2; for (const s of [-9, 9]) { ell(c, e.x + s, e.y - 32 + k, 8, 8); fs(c, '#4f9e3a'); ell(c, e.x + s, e.y - 34 + k, 3.4, 5); fs(c, '#ffe34d', INK, 1.5); } return; }
    c.translate(p.x, p.y); const open = p.falling ? .08 : .42; c.beginPath(); c.moveTo(-17, 10); c.lineTo(-20, 100); c.lineTo(20, 100); c.lineTo(17, 10); fs(c, '#4f9e3a'); c.beginPath(); c.moveTo(0, 15); c.lineTo(0, 100); fs(c, null, '#d9e890', 14);
    for (const s of [-1, 1]) { c.save(); c.translate(s * 4, 10); c.rotate(s * open); c.scale(s, 1); c.beginPath(); c.moveTo(-3, 4); c.lineTo(0, -44); c.quadraticCurveTo(10, -52, 15, -40); c.lineTo(17, 6); c.closePath(); fs(c, '#5fb244'); for (let i = 0; i < 5; i++) { poly(c, [[1, -8 - i * 8], [1, -14 - i * 8], [-7, -11 - i * 8]]); fs(c, '#fffbe8', INK, 1.3); } ell(c, 15, -6, 7, 8); fs(c, '#5fb244'); ell(c, 16, -7, 3.6, 5); fs(c, '#ffe34d', INK, 1.5); ell(c, 15, -8, 1.3, 3.5); fs(c, INK, null); c.restore(); }
  },
  snapper(c, e, t) {
    const s = snapAt(e, t); if (s <= 0) return; c.translate(e.x, e.y); c.save(); c.beginPath(); c.rect(-60, -140, 120, 141); c.clip();
    const y = -s * 46 + 18; limb(c, 0, 26, Math.sin(t * 5) * 3, y + 6, 9, '#4aa02c'); for (const k of [-1, 1]) { ell(c, k * 13, y + 26, 13, 6, k * -.5); fs(c, '#63c03a'); }
    c.translate(Math.sin(t * 5) * 3, y - 10); const o = e.full ? .1 + Math.abs(Math.sin(t * 13)) * .12 : .2 + Math.abs(Math.sin(t * 6)) * .5;
    for (const k of [-1, 1]) { c.save(); c.scale(k, 1); c.rotate(o * .8); c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(e.full ? 38 : 30, 6, 20, -24); c.quadraticCurveTo(2, -16, 0, 14); fs(c, '#e8344f'); for (const [x, yy] of [[17, -6], [12, 4]]) { ell(c, x, yy, 3, 3.4); fs(c, '#ffd3da', null); } for (let i = 0; i < 4; i++) { const q = i / 4; poly(c, [[17 - 15 * q, -22 + 26 * q], [12 - 12 * q, -15 + 26 * q], [6 - 12 * q, -24 + 26 * q]]); fs(c, '#fffbe8', INK, 1.3); } c.restore(); }
    c.restore();
  },
  coconut(c, e, t) { const w = e.wob > 0 ? Math.sin(t * 50) * 3 : 0; c.translate(e.x + w, e.y); if (e.fall === undefined || e.wob > 0) line(c, 0, -12, -w, -34, 4, '#4d7a24'); ell(c, 0, 0, 16, 16); fs(c, '#7b4a26'); ell(c, -5, -6, 5, 3.4, -.6); fs(c, '#a76d3f', null); for (const [x, y] of [[3, 1], [8, 0], [6, 6]]) { ell(c, x, y, 1.8, 1.8); fs(c, INK, null); } if (e.bloody) { c.beginPath(); c.arc(0, 0, 14.5, .4, 2.7); c.closePath(); fs(c, flesh(), null); } },
  boulder(c, e) { if (!e.on) return; c.translate(e.x, e.y); c.rotate(e.rot); c.beginPath(); for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, r = e.r + (i * 7 % 5) - 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); const g = c.createRadialGradient(-12, -14, 5, 0, 0, e.r); g.addColorStop(0, '#b8a89a'); g.addColorStop(1, '#6f5f5a'); fs(c, g, INK, 4); for (const [x, y, r] of [[15, 12, 10], [-20, 8, 7], [4, -26, 8]]) { ell(c, x, y, r, r * .8); fs(c, '#6a9a35', null); } line(c, -8, -8, 4, 2, 3, '#4e403e'); line(c, 4, 2, 0, 14, 3, '#4e403e'); if (e.bloody) { ell(c, -26, -18, 13, 17, .8); fs(c, flesh(), null); } },
  bomb(c, e, t) { c.translate(e.x, e.y); const f = e.fuse !== undefined, s = f ? 1 + (.38 - e.fuse) * 1.2 : 1 + Math.sin(t * 4) * .03; c.scale(s, s); c.beginPath(); c.roundRect(-8, -16, 16, 17, 5); fs(c, '#ffe9c4'); c.beginPath(); c.moveTo(-23, -13); c.quadraticCurveTo(-20, -39, 0, -39); c.quadraticCurveTo(20, -39, 23, -13); c.quadraticCurveTo(0, -5, -23, -13); fs(c, f && Math.sin(t * 60) > 0 ? '#fff' : '#ff7a12'); for (const [x, y, r] of [[-10, -22, 4], [6, -29, 5], [14, -17, 3]]) { ell(c, x, y, r, r * .9); fs(c, '#2c1a22', null); } line(c, 0, -39, 5, -47, 3, INK); ell(c, 6, -48, 3 + Math.sin(t * 20), 3 + Math.sin(t * 20)); fs(c, '#ffe34d', null); },
  mover(c, e, t) { const p = slideAt(e, t); log(c, p.x, p.y, e.w, '#c98a4a'); for (const x of [16, e.w - 16]) line(c, p.x + x, p.y - 3, p.x + x, p.y + 20, 4, '#e7d29a'); },
  totem() {},
};
export function blade(c, b, t) { c.save(); c.translate(b.x, b.y); c.rotate(-t * 24); for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); c.beginPath(); c.moveTo(0, 4); c.quadraticCurveTo(14, 8, 21, -5); c.quadraticCurveTo(8, -9, 0, -4); fs(c, '#a5e02f', INK, 2); } ell(c, 0, 0, 4, 4); fs(c, '#fff', INK, 1.6); c.restore(); }

/* ---------- Fruit ---------- */
export function fruit(c, k, x, y, t, s = 1) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2 + x) * .12); c.scale(s, s);
  if (k === 'gold') { c.globalAlpha = .35 + Math.sin(t * 5) * .12; ell(c, 0, 0, 30, 30); fs(c, '#fff3a0', null); c.globalAlpha = 1; }
  if (k === 'mango' || k === 'gold') { const g = c.createLinearGradient(-10, -12, 10, 14); k === 'gold' ? (g.addColorStop(0, '#fffbc4'), g.addColorStop(1, '#ffb700')) : (g.addColorStop(0, '#ff4b3e'), g.addColorStop(.55, '#ffb01f'), g.addColorStop(1, '#ffd83d')); ell(c, 0, 2, 12.5, 15.5, .35); fs(c, g, INK, 2.6); ell(c, -4, -4, 3, 5, .4); fs(c, 'rgba(255,255,255,.7)', null); line(c, 3, -13, 3, -19, 3, '#5e3a20'); ell(c, 9, -18, 7, 3.4, -.3); fs(c, '#58b52c', INK, 1.8); }
  if (k === 'banana') for (const r of [.5, 0, -.5]) { c.save(); c.translate(0, -12); c.rotate(r); c.beginPath(); c.moveTo(-3, 0); c.quadraticCurveTo(-11, 15, 1, 28); c.quadraticCurveTo(7, 27, 5, 23); c.quadraticCurveTo(0, 13, 4, 0); c.closePath(); fs(c, '#ffdd2e', INK, 2.3); c.restore(); }
  if (k === 'cherry') { c.beginPath(); c.moveTo(-8, 6); c.quadraticCurveTo(-4, -8, 3, -17); c.quadraticCurveTo(7, -6, 9, 8); fs(c, null, '#3f7d1e', 3); for (const [a, b] of [[-8, 8], [9, 10]]) { ell(c, a, b, 9, 9); fs(c, '#f01f5a', INK, 2.4); ell(c, a - 3, b - 3, 2.4, 3); fs(c, '#fff', null); } ell(c, 9, -16, 8, 3.6, .2); fs(c, '#58b52c', INK, 1.8); }
  c.restore();
}

/* ---------- Land ---------- */
export function log(c, x, y, w, col = '#a8703c') {
  c.beginPath(); c.roundRect(x, y, w, 22, 10); fs(c, col, INK, 3.4); line(c, x + 22, y + 9, x + w * .5, y + 9, 2.4, 'rgba(60,20,20,.35)'); line(c, x + w * .45, y + 15, x + w - 16, y + 15, 2.4, 'rgba(60,20,20,.35)');
  ell(c, x + 8, y + 11, 7, 10); fs(c, '#efc88c', INK, 2.4); ell(c, x + 8, y + 11, 3, 5); fs(c, null, '#a8703c', 2); line(c, x + 20, y, x + w - 10, y, 6, '#7cc934');
}
export function earth(c, s, a, b) {
  if (s.kind === 'stump') { const { x, y, w, h } = s; c.beginPath(); c.moveTo(x - 7, y + h + 2); c.quadraticCurveTo(x + 4, y + h - 10, x, y); c.lineTo(x + w, y); c.quadraticCurveTo(x + w - 4, y + h - 10, x + w + 7, y + h + 2); fs(c, '#9b6236'); line(c, x + 14, y + 16, x + 12, y + h - 8, 3, '#6d3f22'); line(c, x + w - 18, y + 14, x + w - 15, y + h - 14, 3, '#6d3f22'); ell(c, x + w / 2, y, w / 2, 8); fs(c, '#efc88c'); ell(c, x + w / 2, y, w / 2 - 11, 4.6); fs(c, '#3b1a14', null); return; }
  if (s.kind === 'totem') { const { x, y, w, h } = s; c.beginPath(); c.roundRect(x, y, w, h + 4, 8); fs(c, '#8b96a0'); c.beginPath(); c.roundRect(x - 6, y - 4, w + 12, 16, 6); fs(c, '#a9b5bd'); for (const k of [.27, .73]) { ell(c, x + w * k, y + 30, 8, 7); fs(c, '#ff3b30', INK, 2.6); ell(c, x + w * k, y + 30, 2.5, 4); fs(c, '#ffe34d', null); } line(c, x + 8, y + 19, x + 24, y + 24, 4, INK); line(c, x + w - 8, y + 19, x + w - 24, y + 24, 4, INK); ell(c, x + w / 2 - 6, y + 54, 17, 10); fs(c, '#2c1a22'); teeth(c, x + 7, y + 46, 32, 4, 7); ell(c, x + 8, y + h - 4, 12, 6); fs(c, '#6fae35', null); return; }
  const x0 = Math.max(s.x, a), x1 = Math.min(s.x + s.w, b); if (x1 < x0) return;
  const g = c.createLinearGradient(0, s.y, 0, s.y + 340); g.addColorStop(0, '#a5622f'); g.addColorStop(.35, '#7d4327'); g.addColorStop(1, '#43202a');
  c.fillStyle = g; c.fillRect(x0, s.y, x1 - x0 + (s.joinR ? 1 : 0), 900);
  for (let i = Math.floor((x0 - s.x) / 62); i <= (x1 - s.x) / 62; i++) { const q = rnd(i * 97 + s.x + 5), x = s.x + i * 62 + q() * 40 + 8, y = s.y + 46 + q() * 120, r = 6 + q() * 9; if (x > s.x + s.w - 16) continue; ell(c, x, y, r * 1.3, r); fs(c, 'rgba(50,16,24,.28)', null); ell(c, x + 20, y + 80, r, r * .8); fs(c, 'rgba(255,190,120,.14)', null); }
  if (s.x >= a && !s.joinL) line(c, s.x, s.y + 6, s.x, s.y + 900, 4, INK); if (s.x + s.w <= b && !s.joinR) line(c, s.x + s.w, s.y + 6, s.x + s.w, s.y + 900, 4, INK);
  // grass lip with drips
  c.beginPath(); c.moveTo(x0 - 4, s.y); const n0 = Math.floor((x0 - s.x) / 24), n1 = Math.ceil((x1 - s.x) / 24); c.lineTo(s.x + n0 * 24, s.y + 12);
  for (let i = n0; i < n1; i++) { const x = s.x + i * 24, e = Math.min(x + 24, s.x + s.w); c.quadraticCurveTo((x + e) / 2, s.y + 26 + (i * 13 % 5) * 4, e, s.y + 12); } c.lineTo(Math.min(s.x + n1 * 24, s.x + s.w) + 0, s.y); c.closePath(); fs(c, '#5cb52a', INK, 3);
  c.fillStyle = '#a4e341'; c.fillRect(x0, s.y - 1, x1 - x0, 5);
  for (let i = n0; i < n1; i++) { const x = s.x + i * 24 + 9; if (i * 7 % 3 && x < s.x + s.w - 6) { poly(c, [[x - 4, s.y + 1], [x - 5, s.y - 9], [x, s.y - 2], [x + 3, s.y - 12], [x + 6, s.y + 1]]); fs(c, '#5cb52a', null); } if (i % 11 === 5 && x < s.x + s.w - 10) { line(c, x, s.y, x, s.y - 14, 2.5, '#3f8a1e'); for (let k = 0; k < 5; k++) { ell(c, x + Math.cos(k * 1.257) * 5, s.y - 17 + Math.sin(k * 1.257) * 5, 3.6, 3.6); fs(c, i % 2 ? '#ff8ac0' : '#fff', null); } ell(c, x, s.y - 17, 2.8, 2.8); fs(c, '#ffc21f', null); } }
}
export function pitBack(c, p) { const g = c.createLinearGradient(0, -20, 0, 160); g.addColorStop(0, 'rgba(43,16,36,0)'); g.addColorStop(1, 'rgba(43,16,36,.95)'); c.fillStyle = g; c.fillRect(p.x, -20, p.w, 1000); c.save(); drawEnt.spikes(c, { x: p.x, y: p.y + 14, w: p.w }); c.restore(); c.fillStyle = '#2b1024'; c.fillRect(p.x, p.y + 14, p.w, 800); }
export function water(c, r, t, red) {
  const path = o => { c.beginPath(); c.moveTo(r.x, r.y + 900); for (let x = 0; x <= r.w; x += 16) c.lineTo(r.x + x, r.y + o + Math.sin(x * .035 + t * 2.4 + o) * 4); c.lineTo(r.x + r.w, r.y + 900); c.closePath(); };
  const g = c.createLinearGradient(0, r.y, 0, r.y + 240); g.addColorStop(0, red > 0 && mood.gore ? 'rgba(150,40,70,.86)' : 'rgba(30,160,170,.84)'); g.addColorStop(1, 'rgba(10,50,90,.98)'); path(0); c.fillStyle = g; c.fill();
  c.beginPath(); for (let x = 0; x <= r.w; x += 16) c.lineTo(r.x + x, r.y + Math.sin(x * .035 + t * 2.4) * 4); c.strokeStyle = '#d9fff6'; c.lineWidth = 5; c.stroke();
}
export function grave(c, x, y, k, t) { // checkpoint: a headstone that pops up
  c.save(); c.translate(x, y); c.beginPath(); c.ellipse(0, 2, 34, 9, 0, Math.PI, 0); fs(c, '#7d4327'); if (k > 0) { c.save(); c.beginPath(); c.rect(-50, -100, 100, 98); c.clip(); c.translate(0, (1 - k) * 66); c.beginPath(); c.moveTo(-22, 0); c.lineTo(-22, -36); c.arc(0, -36, 22, Math.PI, 0); c.lineTo(22, 0); fs(c, '#b9c6cc'); c.save(); c.translate(0, -34); c.scale(.55, .55); head(c, 'x', t); c.restore(); c.fillStyle = INK; c.font = '13px "Lilita One",sans-serif'; c.textAlign = 'center'; c.fillText('SOON', 0, -6); c.restore(); } c.restore();
}
export function finish(c, x, y, t) { // the picnic
  c.save(); c.translate(x, y); poly(c, [[-20, 2], [-4, -9], [150, -9], [166, 2]]); fs(c, '#fff'); c.save(); c.clip(); for (let i = 0; i < 9; i++) { c.fillStyle = '#e8344f'; c.fillRect(-16 + i * 22, -10, 11, 13); } c.restore();
  c.beginPath(); c.arc(105, -30, 26, Math.PI, 0); fs(c, null, INK, 9); c.beginPath(); c.arc(105, -30, 26, Math.PI, 0); fs(c, null, '#c98a4a', 4.5); c.beginPath(); c.moveTo(72, -34); c.lineTo(138, -34); c.lineTo(130, -4); c.lineTo(80, -4); c.closePath(); fs(c, '#d99a52'); for (let i = 0; i < 4; i++) line(c, 80, -28 + i * 7, 131, -28 + i * 7, 2, '#a8703c');
  fruit(c, 'mango', 88, -42, 0, .9); fruit(c, 'cherry', 108, -44, 0, .9); fruit(c, 'banana', 126, -46, 0, .8);
  line(c, -34, 0, -34, -120, 11, INK); line(c, -34, 0, -34, -120, 6, '#c98a4a'); c.beginPath(); c.moveTo(-31, -118); for (let i = 0; i <= 8; i++) c.lineTo(-31 + i * 10, -118 + Math.sin(t * 5 - i * .6) * i * .6); for (let i = 8; i >= 0; i--) c.lineTo(-31 + i * 10, -78 + Math.sin(t * 5 - i * .6) * i * .6); c.closePath(); fs(c, '#ffc21f'); c.fillStyle = INK; c.font = '20px "Lilita One",sans-serif'; c.textAlign = 'center'; c.fillText('HOME', 9, -91); c.restore();
}

/* ---------- Trees (drawn once, then reused) ---------- */
const LOOK = [['#2f8f3a', '#4db53f', '#86d94a'], ['#1f8060', '#30a877', '#6fdc95'], ['#5a8f1c', '#7fb727', '#bfe046'], ['#23767c', '#2f9f98', '#74dcc0'], ['#3f7f1f', '#5da82b', '#a5dc45']];
const cache = new Map();
export function treeSprite(tr) {
  if (cache.has(tr)) return cache.get(tr);
  const S = 1.6, W = 480, H = tr.tall + 210, k = document.createElement('canvas'); k.width = W * S; k.height = H * S; const c = k.getContext('2d'); c.scale(S, S); c.translate(W / 2, H - 10);
  const [d, m, l] = LOOK[tr.look], q = rnd(tr.x + 3), up = tr.tall, wide = tr.tall > 380 ? 23 : 17;
  c.beginPath(); c.moveTo(-wide - 22, 6); c.quadraticCurveTo(-wide, -14, -wide, -60); c.quadraticCurveTo(-wide * .3, -up * .6, -wide * .8, -up); c.lineTo(wide * .8, -up); c.quadraticCurveTo(wide * .5, -up * .5, wide, -60); c.quadraticCurveTo(wide, -14, wide + 24, 6); c.closePath(); fs(c, '#8a5230', INK, 4);
  for (let i = 0; i < up / 45; i++) line(c, -wide * .5 + q() * wide, -30 - i * 42, -wide * .5 + q() * wide, -48 - i * 42, 3, '#5f3420');
  // a grumpy face in the bark, because this forest means it
  if (tr.x % 5 < 3) { const y = -up * .38; for (const s of [-6, 6]) { ell(c, s, y, 3.6, 5); fs(c, '#2c1218', null); } c.beginPath(); c.moveTo(-7, y + 16); c.quadraticCurveTo(0, y + 10, 7, y + 16); fs(c, null, '#2c1218', 3); }
  const blobs = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; blobs.push([Math.cos(a) * 98, -up - 62 + Math.sin(a) * 38, 46 + q() * 16]); } blobs.push([0, -up - 72, 86]);
  for (const [x, y, r] of blobs) { ell(c, x, y, r + 4, r * .86 + 4); fs(c, INK, null); } for (const [x, y, r] of blobs) { ell(c, x, y, r, r * .86); fs(c, d, null); }
  for (const [x, y, r] of blobs) { ell(c, x - 4, y - 12, r * .86, r * .68); fs(c, m, null); } for (const [x, y, r] of blobs) if (y < -up - 50) { ell(c, x - 10, y - 24, r * .5, r * .32); fs(c, l, null); }
  for (let i = 0; i < 26; i++) { const x = -110 + q() * 220, y = -up - 100 + q() * 78; c.beginPath(); c.arc(x, y, 7, .2, 2.4); fs(c, null, q() > .5 ? d : l, 3); }
  const o = { k, w: W, h: H }; cache.set(tr, o); return o;
}
export function tree(c, tr) { const s = treeSprite(tr); c.drawImage(s.k, tr.x - s.w / 2, tr.y - s.h + 10, s.w, s.h); for (const b of tr.br) { limb(c, tr.x, tr.y - b.up + 34, tr.x + b.x + b.w / 2, tr.y - b.up + 14, 9, '#8a5230'); log(c, tr.x + b.x, tr.y - b.up, b.w); } }

/* ---------- Far jungle: three strips that scroll at their own pace ---------- */
export function backdrops() {
  const W = 1600, H = 800, mk = f => { const k = document.createElement('canvas'); k.width = W; k.height = H; f(k.getContext('2d')); return k; };
  const wrap = (x, r, f) => { f(x); if (x < r) f(x + W); if (x > W - r) f(x - W); };
  const far = mk(c => { const q = rnd(5); for (const [y, col, n] of [[430, '#a9dcae', 13], [520, '#7cc79b', 15]]) { c.fillStyle = col; c.fillRect(0, y + 40, W, H); for (let i = 0; i < n; i++) { const r = 70 + q() * 70, yy = y + q() * 50; wrap(i * W / n, 160, x => { ell(c, x, yy, r, r * .75); c.fill(); }); } } });
  const mid = mk(c => { const q = rnd(9); for (let i = 0; i < 9; i++) { const x0 = i * W / 9 + q() * 60, w = 26 + q() * 30, b = q() * 30; wrap(x0, 260, x => { c.fillStyle = '#3f9c84'; c.beginPath(); c.moveTo(x - w - 36, H); c.quadraticCurveTo(x - w * .6, 620, x - w * .5 + b, 0); c.lineTo(x + w * .5 + b, 0); c.quadraticCurveTo(x + w * .6, 620, x + w + 36, H); c.fill(); }); const r = 90 + q() * 60, y = q() * 90; wrap(x0, 260, x => { c.fillStyle = '#46a889'; ell(c, x, y, r * 1.6, r); c.fill(); }); }
    c.strokeStyle = '#37907a'; c.lineWidth = 7; for (let i = 0; i < 8; i++) { const x = i * 200, d = 130 + q() * 150; c.beginPath(); c.moveTo(x, 60); c.quadraticCurveTo(x + 100, 60 + d * 1.6, x + 200, 60); c.stroke(); }
    c.fillStyle = '#358d74'; for (let i = 0; i < 22; i++) { const r = 50 + q() * 40; wrap(i * W / 22, 160, x => { ell(c, x, 730, r, r * .9); c.fill(); }); } c.fillRect(0, 730, W, 80); });
  const near = mk(c => { const q = rnd(21); for (let i = 0; i < 20; i++) { const n = 6, h = 90 + q() * 110; wrap(i * W / 20, 200, x => { for (let k = 0; k < n; k++) { const a = -Math.PI * (.12 + .76 * k / (n - 1)); c.fillStyle = k % 2 ? '#1f6e5a' : '#267d62'; c.beginPath(); c.moveTo(x, 770); c.quadraticCurveTo(x + Math.cos(a - .3) * h * .7, 770 + Math.sin(a - .3) * h * .9, x + Math.cos(a) * h, 770 + Math.sin(a) * h); c.quadraticCurveTo(x + Math.cos(a + .25) * h * .6, 770 + Math.sin(a + .25) * h * .5, x, 770); c.fill(); } }); } c.fillStyle = '#1f6e5a'; c.fillRect(0, 755, W, 60); });
  return { far, mid, near, W, H };
}
