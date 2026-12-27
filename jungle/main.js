// The loop, the camera, the mess and the buttons.
import { T, STEP, buildLevel, newGame, spawn, step } from './sim.js';
import * as A from './art.js';
import { wake, sfx, tune, tick, setMute, sleep } from './sound.js';

const $ = id => document.getElementById(id), cv = $('c'), ctx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const L = buildLevel(), back = A.backdrops(), R = (a, b) => a + Math.random() * (b - a);
const store = { get: k => { try { return localStorage.getItem('fruit.' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('fruit.' + k, v); } catch { /* private mode */ } } };

for (const s of L.solids) for (const o of L.solids) if (o.kind === 'earth' && o !== s && o.y <= s.y) { if (Math.abs(o.x + o.w - s.x) < 1) s.joinL = 1; if (Math.abs(s.x + s.w - o.x) < 1) s.joinR = 1; }

let G, mode = 'title', demoWait = 0, acc = 0, last = 0, clock = 0;
let bits = [], pieces = [], stains = [], pops = [], graves = L.cps.map(() => 0), ghost = null, after = -1, slow = 0, shake = 0, redWater = 0, queue = [], winT = 0, winFlat = false;
const cam = { x: 0, y: 0, z: 1 };
let W = 0, H = 0, sc = 1, vw = 0, vh = 0, low = .74;
function size() {
  const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d;
  sc = Math.min(H / 600, W / 540); vw = W / sc; vh = H / sc; low = H > W ? .64 : .76; ctx.dpr = d;
}
addEventListener('resize', size); size();

/* ---------- Blood (or stuffing) ---------- */
const RED = ['#d3182b', '#b30f24', '#ee3340'], FLUFF = ['#fff6e2', '#ffe3b0', '#ffffff'];
const col = () => { const p = A.mood.gore ? RED : FLUFF; return p[Math.random() * 3 | 0]; };
function spray(x, y, n, vx = 0, vy = -260, spread = 260, r = 5) { n *= .55; for (let i = 0; i < n && bits.length < 500; i++) bits.push({ x, y, vx: vx + R(-spread, spread), vy: vy + R(-spread, spread), r: R(r * .4, r * 1.3), c: col(), wet: 1, life: 3 }); }
function puff(x, y, n, c, sp = 160, r = 8) { for (let i = 0; i < n; i++) bits.push({ x, y, vx: R(-sp, sp), vy: R(-sp, sp * .4), r: R(r * .5, r), c, life: R(.25, .6), max: .6 }); }
function floorAt(x, y) {
  let f = 1e4;
  for (const s of L.solids) if (x >= s.x && x <= s.x + s.w && s.y >= y - 26) f = Math.min(f, s.y);
  for (const s of L.plats) if (x >= s.x && x <= s.x + s.w && s.y >= y - 8) f = Math.min(f, s.y);
  for (const r of L.pits) if (x > r.x && x < r.x + r.w) f = Math.min(f, r.y + 6);
  return f;
}
const stain = (x, y, r) => { stains.push({ x, y, r, c: col(), d: R(4, 22) }); if (stains.length > 420) stains.shift(); };
const add = (kind, x, y, o = {}) => { const p = { kind, x, y, vx: 0, vy: 0, rot: 0, vr: 0, age: 0, bleed: 0, stand: 0, rad: 12, ...o }; pieces.push(p); return p; };
const later = (t, f) => queue.push({ t, f });
const near = (type, x) => G.ents.filter(e => e.type === type).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];

/* ---------- How to die ---------- */
const LINES = {
  slice: ['Heads up!', 'Lost his head', 'A little off the top', 'Head start'], half: ['Split decision', 'Half the panda he was', 'Two for one'],
  chomp: ['Snack time', 'Brain food', 'Table for one'], squash: ['Flat broke', 'Pandacake', 'Under pressure'], spike: ['Got the point', 'Stuck around', 'Kebab!'],
  needles: ['Never hug a spiky', 'Acupuncture'], burst: ['All over the place', 'Some assembly required', 'Went to pieces'], croc: ['See you later', 'Do not feed the crocs', 'Bath time is over'],
};
function gore(e) {
  const { kind, x, y, face, dir } = e, f = { face };
  slow = calm ? 0 : .3; shake = calm ? 0 : 1; after = kind === 'croc' || e.swell ? 1.9 : 2.1; tune(false);
  if (kind === 'slice') {
    sfx('slice'); const a = near('axe', x); if (a && Math.abs(a.x - x) < 300) a.bloody = 1;
    add('head', x, y - 46, { ...f, vx: dir * 150, vy: -560, vr: dir * 9, bleed: 1.4, rad: 20 });
    add('body', x, y, { ...f, stand: 1.05, neck: 1.5, vx: e.vx * .25, fall: -dir }); spray(x, y - 34, 40, dir * 60, -420, 170);
  } else if (kind === 'half') {
    sfx('saw'); const s = near('saw', e.sx); if (s) s.bloody = 1;
    add('left', x - 3, y, { ...f, vx: -90, vy: -260, vr: -1.7, bleed: 1 }); add('right', x + 3, y, { ...f, vx: 90, vy: -260, vr: 1.7, bleed: 1 }); add('eye', x, y - 44, { vx: dir * 90, vy: -600, vr: 8, rad: 7 }); spray(x, y - 28, 80, 0, -300, 300, 6);
  } else if (kind === 'chomp') {
    sfx('chomp'); add('body', x, y, { ...f, stand: 1.3, neck: 1.6, stagger: 1, vx: -dir * -50, fall: dir }); spray(x, y - 40, 36, 0, -330, 180);
    const m = near(e.by, e.sx); if (m) { m.full = 1; m.vx = 0; m.v = 0; later(.35, () => sfx('crunch')); later(1.05, () => { const up = e.by === 'snapper' ? 60 : 30; sfx('pop'); add('skull', m.x, m.y - up, { vx: -dir * 110, vy: -430, vr: 7, rad: 13 }); m.full = 0; }); }
  } else if (kind === 'squash') {
    sfx('squash'); add('flat', x, floorAt(x, y), { ...f, still: 1 }); spray(x - 26, y - 6, 34, -260, -160, 150); spray(x + 26, y - 6, 34, 260, -160, 150); add('eye', x, y - 20, { vx: dir * 120, vy: -640, vr: 9, rad: 7 });
    for (let i = 0; i < 12; i++) stain(x + R(-70, 70), floorAt(x, y), R(8, 20)); const b = e.big ? near('boulder', x) : near('coconut', x); if (b) b.bloody = 1;
  } else if (kind === 'spike') {
    sfx('slice'); sfx('splat'); add('whole', x, y - 14, { ...f, rot: face * -1.35, still: 1, sink: 9, bleed: 1.6 }); spray(x, y - 16, 55, 0, -340, 200);
  } else if (kind === 'needles') {
    sfx('pop'); add('whole', x, y - 4, { ...f, vx: dir * 190, vy: -430, vr: dir * 3, bleed: 2 }); spray(x, y - 26, 40, dir * 100, -200, 220, 4);
  } else if (kind === 'burst') {
    sfx('pop'); if (!e.swell) sfx('splat', .05);
    add('head', x, y - 44, { ...f, vx: R(-60, 60), vy: -760, vr: 8, bleed: 1.2, rad: 20 }); add('tail', x, y - 20, { vx: -240, vy: -380, vr: -7, bleed: .8 });
    for (const s of [-1, 1, -.5, .6]) add('arm', x, y - 22, { vx: s * 330, vy: R(-560, -260), vr: s * 12, bleed: .7, rad: 6 }); for (const s of [-1, 1]) add('bone', x, y - 20, { vx: s * 170, vy: R(-640, -400), vr: s * 9, rad: 7 }); spray(x, y - 28, 130, 0, -240, 430, 7);
  } else if (kind === 'croc') {
    const r = L.rivers.find(r => x > r.x - 40 && x < r.x + r.w + 40), w = r ? r.y : y; sfx('chomp'); sfx('gulp'); redWater = 4; spray(x, w - 10, 60, 0, -420, 220, 6); puff(x, w, 14, '#d9fff6', 220, 9);
    for (let i = 0; i < 6; i++) later(.4 + i * .18, () => { spray(x + R(-22, 22), w, 7, 0, -170, 60, 5); });
    later(.8, () => { sfx('pop'); add('skull', x, w - 4, { vy: -300, vr: 4, float: w }); add('bone', x - 26, w - 4, { vx: -40, vy: -260, vr: 5, float: w }); add('bone', x + 26, w - 4, { vx: 40, vy: -230, vr: -4, float: w }); });
  }
  later(.75, () => { ghost = { x, y: Math.min(y, -20) - 20, t: 0 }; sfx('angel'); });
  if (mode === 'play') { const l = LINES[kind]; $('line').textContent = l[Math.random() * l.length | 0]; $('line').className = 'show'; }
}
const pop = (x, y, s, c = '#fff') => pops.push({ x, y, s, c, t: 0 });
const GOO = { grumble: '#8d3fc4', toad: '#7cc22e', wasp: '#ffc21f' };
function events() {
  for (const e of G.ev.splice(0)) {
    if (e.e === 'die') { gore(e); hud(); }
    else if (e.e === 'fruit') { sfx(e.kind === 'gold' ? 'gold' : 'fruit'); pop(e.x, e.y, '+' + e.v, e.kind === 'gold' ? '#ffe34d' : '#fff'); puff(e.x, e.y, 7, '#8fdc3c', 130, 6); hud(); }
    else if (e.e === 'stomp') { sfx('stomp'); puff(e.x, e.y - 12, 26, GOO[e.type], 280, 9); add('eye', e.x, e.y - 20, { vx: R(-160, 160), vy: -480, vr: 9, rad: 7 }); pop(e.x, e.y - 30, '+20'); hud(); }
    else if (e.e === 'jump') { sfx('jump'); puff(e.x, e.y, 4, '#fff8e0', 60, 6); }
    else if (e.e === 'land') { sfx('land'); puff(e.x, e.y, 4, '#fff8e0', 80, 6); }
    else if (e.e === 'check') { sfx('check'); pop(e.x, e.y - 90, 'Grave reserved'); }
    else if (e.e === 'thud') { sfx('thud'); puff(e.x, e.y, 10, '#d9b98a', 170, 10); if (e.big && !calm) shake = .8; }
    else if (e.e === 'boom') { sfx('boom'); puff(e.x, e.y, 26, '#ff7a12', 380, 20); puff(e.x, e.y, 18, '#ffe34d', 260, 16); puff(e.x, e.y, 14, '#5b4a50', 200, 22); if (!calm) shake = 1.4; }
    else if (e.e === 'sting') { sfx('swell'); pop(e.x, e.y - 80, 'Uh-oh'); }
    else if (e.e === 'win') { sfx('win'); tune(false); winT = .001; winFlat = false; }
    else if (['creak', 'fuse', 'rumble', 'shoot'].includes(e.e) && Math.abs(e.x - G.p.x) < 700) sfx(e.e);
  }
}

/* ---------- Loose bits each frame ---------- */
function mess(dt) {
  for (const q of queue) q.t -= dt; const due = queue.filter(q => q.t <= 0); queue = queue.filter(q => q.t > 0); due.forEach(q => q.f());
  for (const b of bits) {
    b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.wet) { b.vy += 1300 * dt; const f = floorAt(b.x, b.y - b.vy * dt); if (L.solids.some(s => s.kind === 'earth' && b.x > s.x && b.x < s.x + s.w && b.y > s.y + 40)) b.life = 0; else if (b.y >= f) { stain(b.x, f, b.r * R(1, 2.4)); b.life = 0; } } else { b.vx *= .95; b.vy *= .95; }
  }
  bits = bits.filter(b => b.life > 0);
  for (const p of pieces) {
    p.age += dt; if (p.still) { if (p.sink > 0) { p.y += 9 * dt; p.sink -= 9 * dt; } }
    else if (p.stand > 0) {
      p.stand -= dt; p.vy += 1800 * dt; p.y += p.vy * dt; p.x += (p.stagger ? Math.sin(p.age * 5) * 70 : p.vx) * dt; p.vx *= .96; const f = floorAt(p.x, p.y - 12); if (p.y > f) { p.y = f; p.vy = 0; }
      if (p.stand <= 0) { p.topple = 1; sfx('thud'); }
    } else if (p.topple) { const g = p.fall * 1.5; p.rot += (g - p.rot) * Math.min(1, dt * 9); }
    else {
      p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.float !== undefined) { if (p.y > p.float) { p.vy += (p.float - p.y) * 60 * dt - 1500 * dt; p.vy *= .93; p.vr *= .95; p.vx *= .97; } }
      else { const half = p.kind === 'left' || p.kind === 'right', f = floorAt(p.x, p.y + p.rad - p.vy * dt) - (half ? 16 : p.rad); if (p.y > f && p.vy > 0) { p.y = f; if (p.vy > 200) { if (p.kind === 'head') sfx('bounce'); if (p.bleed > 0) spray(p.x, p.y, 6, 0, -120, 100, 4); } p.vy *= -.45; p.vx *= .72; p.vr = half || p.kind === 'whole' ? 0 : p.vx / p.rad; if (half) p.rot = Math.sign(p.rot) * 1.45; if (Math.abs(p.vy) < 60) p.vy = 0; } }
    }
    if (p.neck > 0 && Math.random() < .5) { const k = p.neck; p.neck -= dt; const pulse = .55 + Math.abs(Math.sin(p.age * 11)) * .6, rx = Math.sin(p.rot), ry = Math.cos(p.rot); spray(p.x + rx * 34, p.y - ry * 34, 2, rx * 300, -ry * 430 * pulse * Math.min(1, k) - 60, 45, 5); if (Math.random() < .1) sfx('drip'); }
    if (p.bleed > 0) { p.bleed -= dt; if (Math.random() < .5) spray(p.x, p.y, 1, 0, -40, 60, 4.5); }
  }
  if (pieces.length > 40) pieces.splice(0, pieces.length - 40);
  for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < 1);
  graves = graves.map((g, i) => i && i <= G.cp && mode !== 'title' ? Math.min(1, g + dt * 4) : i ? 0 : 0);
  if (ghost) { ghost.t += dt; ghost.y -= 90 * dt; if (ghost.t > 2.4) ghost = null; }
  redWater = Math.max(0, redWater - dt); shake = Math.max(0, shake - dt * 3);
}

/* ---------- Drawing ---------- */
function draw(dt) {
  const c = ctx, p = G.p, t = G.t;
  let look = p.x + p.face * 60, gy = p.ground ? p.y : cam.gy ?? 0; cam.gy = gy; const k = 1 - Math.exp(-dt * 6);
  if (!p.dead) { cam.x += (look - cam.x) * k; const top = p.y + vh * (low - .34); cam.y += (Math.min(gy, top, 0 + 30) - cam.y) * k; }
  cam.z += ((p.dead && !calm ? 1.14 : 1) - cam.z) * Math.min(1, dt * 5);
  const z = sc * cam.z, d = c.dpr, ox = mode === 'title' && W > 760 ? W * .7 : W * .5;
  const x0 = Math.max(cam.x, mode === 'title' ? -1e9 : ox / z - 30), jx = shake > 0 ? R(-7, 7) * shake : 0, jy = shake > 0 ? R(-7, 7) * shake : 0, gl = H * low;
  c.setTransform(d, 0, 0, d, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#58c7cf'); g.addColorStop(.45, '#c9f0c4'); g.addColorStop(.8, '#fff0b0'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,253,220,.8)'; A.ell(c, W * .72, H * .2, H * .09, H * .09); c.fill(); c.fillStyle = 'rgba(255,253,220,.28)'; A.ell(c, W * .72, H * .2, H * .15, H * .15); c.fill();
  const bh = gl * 1.12, bw = back.W * bh / back.H;
  [['far', .1], ['mid', .28], ['near', .55]].forEach(([n, v]) => { const y = gl - bh * .97 - cam.y * v * sc * .5; let x = -((x0 * v * sc) % bw + bw) % bw; for (; x < W; x += bw) c.drawImage(back[n], x, y, bw + 1, bh); if (n === 'mid') { c.save(); c.globalAlpha = .13; c.fillStyle = '#fffbd0'; for (let i = 0; i < 4; i++) { const q = W * (.1 + i * .28) + Math.sin(clock * .3 + i) * 20; c.beginPath(); c.moveTo(q, 0); c.lineTo(q + 90 * sc, 0); c.lineTo(q - 120 * sc, H); c.lineTo(q - 330 * sc, H); c.fill(); } c.restore(); } });

  c.fillStyle = '#1f6e5a'; c.fillRect(0, gl - cam.y * .55 * sc * .5 + bh * .02, W, H);

  c.setTransform(d * z, 0, 0, d * z, (ox - x0 * z + jx) * d, (gl - cam.y * z + jy) * d);
  const a = x0 - ox / z - 60, b = a + W / z + 120, vis = (x, m = 80) => x > a - m && x < b + m;
  for (const r of L.pits) if (r.x < b && r.x + r.w > a) A.pitBack(c, r);
  c.strokeStyle = '#3f7d1e'; c.lineWidth = 3; for (const f of L.fruits) if (!G.got[f.id] && vis(f.x)) { c.beginPath(); c.moveTo(f.x + 3, f.y - 16); c.lineTo(f.x + 3, f.top); c.stroke(); }
  for (const tr of L.trees) if (vis(tr.x, 240)) A.tree(c, tr);
  if (vis(L.finish.x, 200)) A.finish(c, L.finish.x, L.finish.y, clock);
  L.cps.forEach((q, i) => { if (i && vis(q.x)) A.grave(c, q.x, q.y, graves[i], clock); });
  for (const f of L.fruits) if (!G.got[f.id] && vis(f.x)) A.fruit(c, f.kind, f.x, f.y, clock);
  const ent = types => { for (const e of G.ents) if (!e.gone && types.includes(e.type) && vis(e.x, 300)) { c.save(); A.drawEnt[e.type](c, e, t); c.restore(); } };
  ent(['snapper', 'axe', 'croc', 'saw', 'spikes']);
  for (const s of L.plats) if (s.log && vis(s.x, 200)) A.log(c, s.x, s.y, s.w);
  for (const s of L.solids) if (s.kind !== 'earth' && vis(s.x, 100)) A.earth(c, s, a, b);
  for (const s of L.solids) if (s.kind === 'earth' && s.x < b && s.x + s.w > a) A.earth(c, s, a, b);
  ent(['mover']);
  for (const s of stains) if (vis(s.x)) { c.fillStyle = s.c; A.ell(c, s.x, s.y + 2, s.r, Math.min(5, s.r * .4)); c.fill(); if (s.r > 6 && A.mood.gore) { c.beginPath(); c.roundRect(s.x - 2, s.y, 4, s.d, 2); c.fill(); } }
  for (const q of pieces) if (vis(q.x)) A.piece(c, q, clock);
  if (!p.dead && !(G.won && winFlat)) {
    if (!(p.safe > 0 && mode === 'play' && Math.sin(clock * 40) > .5)) { c.save(); c.translate(p.x, p.y); c.scale(p.face, 1); A.bix(c, { t: clock, run: p.run, ground: p.ground, vy: p.vy, moving: Math.abs(p.vx) > 30, swell: p.swell > 0 ? (.75 - p.swell) * 1.5 : 0, look: p.swell > 0 || (!G.won && p.vy > 700) ? 'wide' : G.won ? (winT > 2 ? 'wide' : 'happy') : 'normal', arms: G.won ? 'up' : '' }); c.restore(); }
  }
  ent(['grumble', 'spiky', 'toad', 'wasp', 'coconut', 'bomb', 'boulder']);
  for (const q of G.blades) A.blade(c, q, t);
  if (G.won && winT > 1.7) piano(c);
  for (const q of L.rivers) if (q.x < b && q.x + q.w > a) A.water(c, q, clock, redWater);
  for (const q of bits) { c.globalAlpha = q.wet ? 1 : Math.min(1, q.life / .3); c.fillStyle = q.c; A.ell(c, q.x, q.y, q.r, q.r); c.fill(); } c.globalAlpha = 1;
  if (ghost) A.angel(c, ghost.x, ghost.y, ghost.t, Math.min(1, ghost.t * 3, (2.4 - ghost.t) * 2));
  c.textAlign = 'center'; c.font = '26px "Lilita One",sans-serif'; c.lineJoin = 'round';
  for (const q of pops) { c.globalAlpha = Math.min(1, (1 - q.t) * 3); c.lineWidth = 7; c.strokeStyle = '#3a1420'; c.strokeText(q.s, q.x, q.y - q.t * 50); c.fillStyle = q.c; c.fillText(q.s, q.x, q.y - q.t * 50); } c.globalAlpha = 1;
}
let pianoY = 0;
function piano(c) { // home at last
  const x = G.p.x, y = pianoY; c.save(); c.translate(x, y); c.lineWidth = 4; c.strokeStyle = '#3a1420'; c.lineJoin = 'round';
  c.fillStyle = '#4b2a5e'; c.beginPath(); c.roundRect(-62, -88, 124, 80, 8); c.fill(); c.stroke(); c.fillStyle = '#64397c'; c.beginPath(); c.roundRect(-70, -98, 140, 16, 6); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-70, -46, 140, 16, 3); c.fill(); c.stroke(); c.fillStyle = '#1d0d18'; for (let i = 0; i < 13; i++) if (i % 7 !== 2 && i % 7 !== 6) c.fillRect(-64 + i * 10, -45, 5, 9); c.restore();
}
function winning(dt) {
  winT += dt; const y = G.p.y;
  if (winT > 1.7 && winT - dt <= 1.7) sfx('whistle');
  if (winT > 1.7 && !winFlat) { pianoY = y - 900 + 900 * ((winT - 1.7) / .95) ** 2; if (pianoY >= y) { pianoY = y; winFlat = true; sfx('boom'); sfx('squash'); shake = calm ? 0 : 1.6; spray(G.p.x - 50, y - 6, 60, -300, -220, 200, 7); spray(G.p.x + 50, y - 6, 60, 300, -220, 200, 7); for (const s of [-1, 1]) add('arm', G.p.x + s * 60, y - 10, { vx: s * 220, vy: -480, vr: s * 9, rad: 6 }); add('eye', G.p.x, y - 100, { vx: 90, vy: -500, vr: 8, rad: 7 }); later(.9, () => { ghost = { x: G.p.x, y: y - 90, t: 0 }; sfx('angel'); }); } }
  if (winT > 5.2 && mode === 'play') results();
}

/* ---------- Input ---------- */
const keys = {}, touch = { x: 0, jump: false };
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j', KeyZ: 'j' };
addEventListener('keydown', e => {
  if (mode === 'play') { if (e.code === 'Escape' || e.code === 'KeyP') return pause(); const k = MAP[e.code]; if (k) { e.preventDefault(); if (k === 'j' && !e.repeat) skip(); keys[k] = true; } }
  else if (mode === 'pause' && e.code === 'Escape') resume();
});
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) keys[k] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; touch.x = 0; touch.jump = false; });
const pad = $('pad'), jb = $('jump');
const aim = e => { const r = pad.getBoundingClientRect(); touch.x = e.clientX < r.left + r.width / 2 ? -1 : 1; pad.dataset.on = touch.x; };
pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); aim(e); }); pad.addEventListener('pointermove', e => { if (touch.x) aim(e); });
for (const n of ['pointerup', 'pointercancel']) { pad.addEventListener(n, () => { touch.x = 0; pad.dataset.on = 0; }); jb.addEventListener(n, () => { touch.jump = false; jb.classList.remove('on'); }); }
jb.addEventListener('pointerdown', e => { jb.setPointerCapture(e.pointerId); touch.jump = true; jb.classList.add('on'); skip(); });
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') document.body.classList.add('touch'); }, true);
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
addEventListener('contextmenu', e => e.preventDefault());
const input = () => ({ x: touch.x || (keys.r ? 1 : 0) - (keys.l ? 1 : 0), jump: touch.jump || !!keys.j });
const skip = () => { if (G.p.dead && after < 1.3) after = Math.min(after, .01); };

/* ---------- Screens ---------- */
function hud() { $('fr').textContent = G.fruit; $('de').textContent = G.deaths; $('pt').textContent = G.score; }
const show = id => { for (const s of ['title', 'paused', 'over']) $(s).hidden = s !== id; document.body.classList.toggle('play', !id); };
function clean() { bits = []; pieces = []; stains = []; pops = []; queue = []; ghost = null; after = -1; winT = 0; winFlat = false; shake = slow = 0; $('line').className = ''; }
function demo() { G = newGame(L); G.ev = []; const q = L.ents.find(e => e.type === 'axe'); G.p.x = q.x - 170; G.p.y = -T; G.p.safe = 0; G.t = R(0, 5); cam.x = q.x - 60; cam.y = -T; after = -1; }
function start() { document.activeElement?.blur(); wake(); clean(); G = newGame(L); cam.x = G.p.x + 200; cam.y = 0; mode = 'play'; show(null); hud(); tune(true); }
function pause() { if (mode !== 'play') return; mode = 'pause'; tune(false); sleep(); show('paused'); $('go').focus(); }
function resume() { document.activeElement?.blur(); wake(); mode = 'play'; show(null); tune(!G.p.dead && !G.won); }
const MORALS = ['Look both ways, then look up.', 'An apple a day keeps nothing away.', 'Quit while you still have a head.', 'Nature is beautiful. Stay indoors.', 'Never play under a piano.'];
function results() {
  mode = 'over'; const best = Math.max(G.score, +store.get('best') || 0); store.set('best', best);
  $('rf').textContent = `${G.fruit} of ${L.fruits.length}`; $('rd').textContent = G.deaths; $('rs').textContent = G.score; $('rb').textContent = best; $('rt').textContent = `${Math.floor(G.time / 60)}:${String(Math.floor(G.time % 60)).padStart(2, '0')}`;
  $('moral').textContent = MORALS[Math.random() * MORALS.length | 0]; show('over'); $('again').focus();
}
$('start').onclick = start; $('again').onclick = start; $('go').onclick = resume; $('restart').onclick = start; $('pause').onclick = pause;
let muted = store.get('mute') === '1'; const snd = () => { setMute(muted); $('mute').setAttribute('aria-pressed', muted); $('mute').setAttribute('aria-label', muted ? 'Sound off' : 'Sound on'); };
$('mute').onclick = () => { muted = !muted; store.set('mute', muted ? 1 : 0); wake(); snd(); $('mute').blur(); }; snd();
A.mood.gore = store.get('gore') !== '0';
const goreUI = () => document.querySelectorAll('.gore button').forEach(b => b.setAttribute('aria-pressed', (b.value === '1') === A.mood.gore));
document.querySelectorAll('.gore button').forEach(b => b.onclick = () => { A.mood.gore = b.value === '1'; store.set('gore', b.value); stains = []; goreUI(); }); goreUI();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ---------- Loop ---------- */
function frame(now) {
  requestAnimationFrame(frame); const real = Math.min((now - last) / 1000, .05); last = now;
  if (mode === 'pause') return;
  let dt = real; if (slow > 0) { slow -= real; dt *= .22; }
  clock += dt; acc += dt;
  const inp = mode === 'title' ? { x: 1, jump: false } : mode === 'over' ? { x: 0, jump: false } : input();
  while (acc >= STEP) { step(G, L, inp); acc -= STEP; }
  if (mode === 'title') G.ev = G.ev.filter(e => e.e === 'die');
  events(); mess(dt); if (G.won) winning(dt);
  if (G.p.dead) { after -= dt; if (after <= 0) { $('line').className = ''; if (mode === 'title') demo(); else { spawn(G, L); cam.x = G.p.x + 60; cam.y = Math.min(0, G.p.y); tune(true); } } }
  else if (mode === 'title' && (demoWait += real) > 5) { demoWait = 0; demo(); }
  draw(dt); tick();
}
demo(); show('title');
const hot = window.claude?.hot; // keep the run when a new version of the page is published
hot?.snapshot?.(() => ({ v: 1, run: mode === 'play' || mode === 'pause' ? { cp: G.cp, got: G.got, fruit: G.fruit, score: G.score, deaths: G.deaths, time: G.time, kills: G.kills } : null }));
hot?.ready?.(d => { if (d?.v === 1 && d.run) { start(); Object.assign(G, d.run); G.ev = []; spawn(G, L); cam.x = G.p.x; hud(); pause(); } });
if (new URLSearchParams(location.search).has('test')) window.T = { get G() { return G; }, L, go(cp) { start(); G.cp = cp; spawn(G, L); cam.x = G.p.x; cam.y = G.p.y; }, tele(x) { G.p.x = x * 48; G.p.y = -300; G.p.safe = 0; cam.x = G.p.x; }, results };
requestAnimationFrame(t => { last = t; frame(t); });
