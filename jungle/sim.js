// The rules of the game: level, physics, monsters, traps. No drawing and no sound here,
// so tests/jungle.test.js can play it without a browser. Things that happen are pushed to G.ev.
// Units: 1 tile = 48 px, x grows right, y grows down, ground height h is in tiles above y = 0.
export const T = 48;
const GRAV = 2100, JUMP = 800, SPEED = 300;
export const STEP = 1 / 120;

/* ---------- Level ---------- */
export function buildLevel() {
  const L = { solids: [], pits: [], rivers: [], trees: [], fruits: [], ents: [], cps: [], decor: [], plats: [] };
  let c = 0, h = 0, base = 0;
  const X = l => (base + l) * T, Y = up => -(h + up) * T;
  const ground = (len, nh = h) => { h = nh; base = c; L.solids.push({ x: c * T, y: -h * T, w: len * T, h: 900, kind: 'earth' }); c += len; };
  const pit = len => { base = c; L.pits.push({ x: c * T, w: len * T, y: 2.6 * T }); c += len; };
  const river = len => { base = c; L.rivers.push({ x: c * T, w: len * T, y: -h * T + 34 }); c += len; };
  // top: where its stem is tied, in a tree or (without one) somewhere far up in the vines
  const fruit = (l, up, kind, top = up + 16) => L.fruits.push({ x: X(l), y: Y(up), top: Y(top), kind, id: L.fruits.length });
  // A tree: fruit hangs from it at [dx, height, kind], branches [dx, height, length] can be stood on.
  const tree = (l, tall, look, fr = [], br = []) => {
    L.trees.push({ x: X(l), y: Y(0), tall: tall * T, look, br: br.map(([d, u, n]) => ({ x: d * T, up: u * T, w: n * T })) });
    for (const [d, u, k] of fr) fruit(l + d, u, k, tall + .6);
    for (const [d, u, n] of br) L.plats.push({ x: X(l + d), y: Y(u), w: n * T });
  };
  const ent = (type, l, up, o = {}) => L.ents.push({ type, x: X(l), y: Y(up), x0: X(l), y0: Y(up), ...o });
  const walker = (type, l, a, b, v = 60) => ent(type, l, 0, { a: X(a), b: X(b), vx: -v, vy: 0, v });
  const spikes = (l, n) => ent('spikes', l, 0, { w: n * T });
  const stump = (l, phase) => { L.solids.push({ x: X(l), y: Y(1), w: 1.4 * T, h: T, kind: 'stump' }); ent('snapper', l + .7, 1, { phase }); };
  const check = l => L.cps.push({ x: X(l), y: Y(0) });

  // 1. A lovely morning
  ground(17, 0);
  check(1.5);
  tree(5.5, 5.2, 0, [[-1.3, 3.3, 'mango'], [0, 2.7, 'mango'], [1.3, 3.3, 'mango']]);
  tree(11, 5.6, 1, [[-1.2, 3.2, 'cherry'], [-.2, 3.8, 'cherry'], [1, 3.2, 'cherry']]);
  walker('grumble', 14, 11, 16.4);
  pit(2.6);
  // 2. First spikes, coconuts
  ground(10, 0);
  spikes(3.6, 1.8);
  tree(4.4, 5.6, 2, [[-1, 3, 'banana'], [0, 3.7, 'banana'], [1, 3, 'banana']]);
  walker('grumble', 8, 6, 9.6);
  ground(10, 1);
  tree(4, 6, 3, [[-1.9, 3.2, 'cherry'], [1.9, 3.2, 'cherry']]);
  ent('coconut', 3, 4.6); ent('coconut', 5, 4.6);
  tree(8.6, 5.4, 0, [[-.8, 3, 'mango'], [.6, 3, 'mango']]);
  ground(8, 2);
  walker('spiky', 5, 2, 7.4, 45);
  tree(4.5, 5.2, 1, [[-1, 3.1, 'cherry'], [0, 3.7, 'cherry'], [1, 3.1, 'cherry']]);
  pit(3);
  // 3. Axe alley
  ground(15, 1);
  ent('axe', 4, 6, { len: 5.2 * T, amp: .95, per: 2.6, ph: 0 });
  tree(6.9, 5.4, 2, [[-.7, 3, 'banana'], [.7, 3, 'banana']]);
  ent('axe', 10, 6, { len: 5.2 * T, amp: 1, per: 2.2, ph: 1 });
  tree(13, 5.4, 3, [[-.9, 3, 'cherry'], [.6, 3, 'cherry']]);
  // 4. Crocodile river
  ground(6, 1);
  check(1.5);
  tree(3.8, 5.6, 0, [[-1.1, 3.2, 'mango'], [1.1, 3.2, 'mango']]);
  river(16);
  L.plats.push({ x: X(1.9), y: Y(0), w: 2 * T, log: 1 }, { x: X(6.4), y: Y(0), w: 2 * T, log: 1 });
  ent('croc', 5.15, -1.4, { per: 2.8, ph: 0 });
  fruit(2.9, 2.8, 'banana'); fruit(7.4, 2.8, 'banana');
  ent('mover', 9.6, 0, { w: 2 * T, dx: 2.6 * T, dy: 0, per: 5 });
  fruit(11.5, 3, 'mango');
  // 5. Snapping stumps
  ground(16, 0);
  tree(1.8, 5.6, 1, [[-.8, 3, 'cherry'], [.6, 3, 'cherry']]);
  stump(4, 0); stump(8, 1.4);
  fruit(6.7, 3, 'banana');
  ent('wasp', 11.5, 2.4, { a: X(9.8), b: X(14.5), v: 80, vx: -80 });
  // tall climbing tree with a golden fruit
  tree(13, 9.6, 4, [[-1.2, 4.1, 'mango'], [1.5, 6.4, 'mango'], [-1, 8.4, 'gold']], [[-2.2, 2.2, 1.8], [.5, 4.4, 1.8], [-2.1, 6.4, 1.8]]);
  // 6. The old sawmill
  ground(14, 0);
  check(1.2);
  ent('saw', 6, 0, { dx: 3 * T, dy: 0, per: 2.8, ph: 0, r: 34 });
  tree(6.2, 5.4, 2, [[-1, 3.2, 'banana'], [.2, 3.7, 'banana'], [1.2, 3.2, 'banana']]);
  walker('toad', 11.5, 10, 13.5, 0);
  pit(8);
  L.plats.push({ x: X(2.4), y: Y(0), w: 2.6 * T, log: 1 });
  ent('saw', 1.2, 1.6, { dx: 0, dy: 3.4 * T, per: 2.4, ph: 0, r: 28 });
  ent('saw', 6.4, 1.6, { dx: 0, dy: 3.4 * T, per: 2.4, ph: 1.2, r: 28 });
  fruit(3.7, 3, 'mango');
  // 7. RUN
  ground(28, 0);
  check(1.4);
  ent('boulder', 1, 9, { trig: X(5), on: 0, vy: 0, r: 50, rot: 0 });
  tree(7, 5.4, 3, [[0, 3, 'cherry']]);
  ent('bomb', 10, 0); spikes(14, 1.4); walker('grumble', 20, 17, 23);
  tree(14.7, 5.4, 0, [[-.6, 3.2, 'mango'], [.7, 3.2, 'mango']]);
  tree(21, 5.4, 1, [[-.7, 3, 'cherry'], [.5, 3, 'cherry']]);
  ent('bomb', 25, 0);
  pit(3.2);
  // 8. Leaf-blade totem
  ground(18, 1);
  check(1.4);
  tree(4, 5.6, 2, [[-1, 3, 'banana'], [1, 3, 'banana']]);
  walker('toad', 8, 6, 10, 0);
  tree(9.5, 5.6, 3, [[-1, 3.2, 'cherry'], [1, 3.2, 'cherry']]);
  L.solids.push({ x: X(14), y: Y(1.8), w: 1.2 * T, h: 1.8 * T, kind: 'totem' });
  ent('totem', 14, .75, { per: 1.9, ph: 0, reach: 13 * T });
  walker('spiky', 16.6, 15.6, 17.6, 40);
  // 9. Barbecue corner: fire jets, then a cloud with a grudge
  ground(20, 1);
  check(1.4);
  tree(4.2, 5.6, 0, [[-1, 3.1, 'mango'], [1, 3.1, 'mango']]);
  ent('vent', 6.5, 0, { per: 2.6, ph: 0 }); ent('vent', 9.2, 0, { per: 2.6, ph: 1.3 });
  tree(12.4, 5.6, 1, [[-1, 3.1, 'cherry'], [0, 3.7, 'cherry'], [1, 3.1, 'cherry']]);
  ent('cloud', 14.5, 5.3, { a: X(11.5), b: X(18.5), per: 2.7, ph: 0 });
  // 10. The last jump
  pit(11);
  ent('mover', .8, 0, { w: 2 * T, dx: 2.4 * T, dy: 0, per: 4.4 });
  ent('axe', 5.5, 6.2, { len: 4.9 * T, amp: 1.05, per: 2.4, ph: .4 });
  ent('mover', 8, 0, { w: 2 * T, dx: 0, dy: 1.6 * T, per: 3.6 });
  fruit(3, 3, 'mango'); fruit(9, 4, 'gold');
  ground(36, 1);
  check(1.4);
  tree(5, 5.6, 0, [[-1.1, 3.2, 'mango'], [0, 2.7, 'mango'], [1.1, 3.2, 'mango']]);
  L.finish = { x: X(11), y: Y(0) };
  L.end = X(18.5);
  return L;
}

/* ---------- State ---------- */
const clone = o => JSON.parse(JSON.stringify(o));
export function newGame(L) {
  const G = { t: 0, got: {}, fruit: 0, score: 0, deaths: 0, cp: 0, kills: 0, time: 0, won: false, ev: [], blades: [] };
  spawn(G, L);
  return G;
}
export function spawn(G, L) {
  const c = L.cps[G.cp];
  G.p = { x: c.x, y: c.y, vx: 0, vy: 0, face: 1, ground: true, coyote: 0, buf: 0, held: false, on: -1, dead: '', run: 0, safe: .6, swell: 0 };
  G.ents = clone(L.ents); G.blades = [];
  G.ev.push({ e: 'spawn', x: c.x, y: c.y });
}
export const HALF = 15, TALL = 54;       // the hero's hit box

function die(G, kind, x, y, o = {}) {
  const p = G.p;
  if (p.dead || G.won || p.safe > 0) return;
  p.dead = kind; G.deaths++;
  G.ev.push({ e: 'die', kind, x: p.x, y: p.y, face: p.face, dir: Math.sign(p.x - x) || 1, vx: p.vx, sx: x, sy: y, ...o });
}
const wave = (t, per) => .5 - .5 * Math.cos(t / per * Math.PI * 2);

/* where moving things are at time t */
export const axeAt = (e, t) => { const a = e.amp * Math.sin((t / e.per) * 6.2832 + e.ph); return { a, x: e.x + Math.sin(a) * e.len, y: e.y + Math.cos(a) * e.len }; };
export const slideAt = (e, t) => { const w = wave(t + (e.ph || 0), e.per); return { x: e.x0 + e.dx * w, y: e.y0 - e.dy * w }; };
export const crocAt = (e, t) => { const k = ((t + e.ph) % e.per) / e.per; const up = k < .45 ? Math.sin(k / .45 * Math.PI) : 0; return { x: e.x, y: e.y - up * 4.1 * T, up, falling: k > .225 }; };
// 0 = hidden in the stump, 1 = fully out
export const snapAt = (e, t) => { const k = (t + e.phase) % 3.2; return k < 1.5 ? 0 : k < 1.75 ? (k - 1.5) / .25 : k < 2.95 ? 1 : (3.2 - k) / .25; };

// fire: 0 = off, up to .5 = sparks as a warning, 1 = burning
export const ventAt = (e, t) => { const k = (t + e.ph) % e.per; return k < 1.1 ? 0 : k < 1.6 ? .5 : k < 2.45 ? 1 : 0; };
// the cloud: seconds into its cycle; it stops at 1.5, strikes at 2.1
export const cloudAt = (e, t) => (t + e.ph) % e.per;
export const BOLT = [2.1, 2.3];

export const groundAt = (L, x) => { let y = 1e5; for (const s of L.solids) if (s.kind === 'earth' && x >= s.x && x <= s.x + s.w) y = Math.min(y, s.y); return y; };

/* ---------- One step ---------- */
export function step(G, L, inp) {
  const dt = STEP, p = G.p, t0 = G.t; G.t += dt;
  if (!p.dead && !G.won) { G.time += dt; hero(G, L, inp, dt, t0); }
  things(G, L, dt);
}

function hero(G, L, inp, dt, t0) {
  const p = G.p;
  p.safe = Math.max(0, p.safe - dt);
  // stand still for long enough and boredom gets you (once, until you move again)
  if (inp.x || inp.jump) { p.idle = 0; G.dozed = false; } else if (!G.dozed && (p.idle = (p.idle || 0) + dt) > 20 && p.ground) { G.dozed = true; return die(G, 'bored', p.x, p.y); }
  if (p.swell > 0) { p.swell -= dt; inp = { x: 0, jump: false }; if (p.swell <= 0) { p.swell = 0; return die(G, 'burst', p.x, p.y, { swell: 1 }); } }
  const want = inp.x * SPEED, acc = p.ground ? 2600 : 1900;
  p.vx += Math.max(-acc * dt, Math.min(acc * dt, want - p.vx));
  if (inp.x) p.face = Math.sign(inp.x);
  if (inp.jump && !p.held) p.buf = .12;
  p.held = inp.jump;
  p.buf -= dt; p.coyote -= dt;
  if (p.buf > 0 && p.coyote > 0) { p.vy = -JUMP; p.buf = p.coyote = 0; p.ground = false; p.on = -1; G.ev.push({ e: 'jump', x: p.x, y: p.y }); }
  if (p.vy < -260 && !inp.jump && !p.spring) p.vy = -260;      // short tap, short hop
  if (p.vy >= 0) p.spring = false;
  p.vy = Math.min(p.vy + GRAV * dt, 900);

  // ride moving platforms
  if (p.on >= 0) { const e = G.ents[p.on], a = slideAt(e, t0), b = slideAt(e, G.t); p.x += b.x - a.x; p.y += b.y - a.y; }

  p.x += p.vx * dt;
  if (p.x < 20) { p.x = 20; p.vx = 0; }
  if (p.x > L.end) p.x = L.end;
  for (const s of L.solids) if (p.x + HALF > s.x && p.x - HALF < s.x + s.w && p.y > s.y + 1 && p.y - TALL < s.y + s.h) {
    p.x = p.x < s.x + s.w / 2 ? s.x - HALF : s.x + s.w + HALF; p.vx = 0;
  }
  const py = p.y, was = p.ground, vy = p.vy; p.y += p.vy * dt; p.ground = false;
  let on = -1;
  const land = y => { p.y = y; p.vy = 0; p.ground = true; };
  for (const s of L.solids) if (p.x + HALF > s.x && p.x - HALF < s.x + s.w && p.y >= s.y && p.y - TALL < s.y + s.h) {
    if (py <= s.y + 1) land(s.y); else if (p.vy < 0) { p.y = s.y + s.h + TALL; p.vy = 0; }
  }
  if (p.vy >= 0 && !p.ground) {
    for (const s of L.plats) if (p.x + 10 > s.x && p.x - 10 < s.x + s.w && py <= s.y + 1 && p.y >= s.y) land(s.y);
    G.ents.forEach((e, i) => { if (e.type !== 'mover') return; const m = slideAt(e, G.t); if (p.x + 10 > m.x && p.x - 10 < m.x + e.w && py <= m.y + 6 && p.y >= m.y - 1) { land(m.y); on = i; } });
  }
  p.on = on;
  if (p.ground) { p.coyote = .09; if (!was && vy > 250) G.ev.push({ e: 'land', x: p.x, y: p.y, v: vy }); }
  p.run += Math.abs(p.vx) * dt;

  for (const f of L.fruits) if (!G.got[f.id] && Math.abs(f.x - p.x) < 34 && f.y > p.y - TALL - 26 && f.y < p.y + 14) {
    G.got[f.id] = 1; G.fruit++; const v = f.kind === 'gold' ? 100 : 10; G.score += v; G.ev.push({ e: 'fruit', x: f.x, y: f.y, kind: f.kind, v });
  }
  L.cps.forEach((c, i) => { if (i > G.cp && p.x > c.x - 10 && Math.abs(p.y - c.y) < 160) { G.cp = i; G.ev.push({ e: 'check', x: c.x, y: c.y, i }); } });
  for (const r of L.rivers) if (p.x > r.x && p.x < r.x + r.w && p.y > r.y + 26) { p.safe = 0; die(G, 'croc', p.x, p.y, { water: r.y }); }
  for (const r of L.pits) if (p.x > r.x - 5 && p.x < r.x + r.w + 5 && p.y > r.y - 14) { p.safe = 0; p.y = r.y; die(G, 'spike', p.x, p.y); }
  if (p.x > L.finish.x && p.ground && !p.dead) { G.won = true; G.ev.push({ e: 'win', x: p.x, y: p.y }); }
}

// circle against the hero
const hit = (p, x, y, r) => { const dx = Math.max(Math.abs(x - p.x) - HALF, 0), cy = Math.max(p.y - TALL, Math.min(p.y, y)); return dx * dx + (y - cy) * (y - cy) < r * r; };

function things(G, L, dt) {
  const p = G.p, t = G.t, live = !p.dead && !G.won;
  for (const e of G.ents) {
    if (e.gone) continue;
    if (Math.abs(e.x - p.x) > 1500) continue;
    switch (e.type) {
      case 'grumble': case 'spiky': case 'toad': case 'wasp': {
        if (e.type === 'toad') {
          e.vy += 1500 * dt; e.y += e.vy * dt; e.x += e.vx * dt;
          if (e.y >= e.y0) { e.y = e.y0; e.vy = 0; e.vx = 0; e.wait = (e.wait ?? 1) - dt; if (e.wait <= 0) { e.wait = 1.1; e.vy = -620; e.dir = e.x > e.b ? -1 : e.x < e.a ? 1 : (e.dir || -1); e.vx = 110 * e.dir; } }
          else e.x = Math.max(e.a - 10, Math.min(e.b + 10, e.x));
        } else {
          e.x += e.vx * dt; if (e.x < e.a) e.vx = e.v; if (e.x > e.b) e.vx = -e.v;
          if (e.type === 'wasp') e.y = e.y0 + Math.sin(t * 2.4) * 34;
        }
        if (!live) break;
        const cy = e.type === 'wasp' ? e.y : e.y - 20;
        if (hit(p, e.x, cy, 19)) {
          if (e.type !== 'spiky' && p.vy > 40 && p.y < cy + 12) {
            e.gone = true; p.vy = p.held ? -760 : -520; p.spring = true; p.ground = false; G.kills++; G.score += 20;
            G.ev.push({ e: 'stomp', x: e.x, y: e.y, type: e.type });
          } else if (e.type === 'wasp') { if (!p.swell && !p.safe) { p.swell = .75; G.ev.push({ e: 'sting', x: p.x, y: p.y }); } }
          else die(G, e.type === 'spiky' ? 'needles' : 'chomp', e.x, cy, { by: e.type });
        }
        break;
      }
      case 'spikes': if (live && p.x + 6 > e.x && p.x - 6 < e.x + e.w && p.y > e.y - 14) die(G, 'spike', p.x, p.y); break;
      case 'axe': { const a = axeAt(e, t); if (live && hit(p, a.x, a.y, 25)) die(G, 'slice', a.x, a.y); break; }
      case 'saw': { const a = slideAt(e, t); if (live && hit(p, a.x, a.y, e.r - 5)) die(G, 'half', a.x, a.y); break; }
      case 'croc': { const a = crocAt(e, t); if (live && a.up > .1 && hit(p, a.x, a.y - 14, 24)) die(G, 'croc', a.x, a.y, { bite: 1 }); break; }
      case 'snapper': { const s = snapAt(e, t); if (live && s > .5 && hit(p, e.x, e.y - s * 46, 20)) die(G, 'chomp', e.x, e.y, { by: 'snapper' }); break; }
      case 'coconut':
        if (e.fall === undefined) { if (live && Math.abs(p.x - e.x) < 80) { e.fall = 0; e.wob = .42; G.ev.push({ e: 'creak', x: e.x, y: e.y }); } }
        else if (e.wob > 0) e.wob -= dt;
        else if (!e.down) {
          e.fall += 1700 * dt; e.y += e.fall * dt;
          if (live && hit(p, e.x, e.y, 17) && e.y < p.y - 20) die(G, 'squash', e.x, e.y);
          const g = groundAt(L, e.x); if (e.y > g - 14) { e.y = g - 14; e.down = 1; G.ev.push({ e: 'thud', x: e.x, y: g }); }
        }
        break;
      case 'boulder':
        if (!e.on) { if (live && p.x > e.trig) { e.on = 1; e.x = p.x - 300; e.y = p.y - 620; G.ev.push({ e: 'rumble', x: e.x, y: e.y }); } break; }
        e.vy += GRAV * dt; e.y += e.vy * dt;
        { const g = groundAt(L, e.x); if (e.y > g - e.r && e.y < g + 60) { if (e.vy > 300) G.ev.push({ e: 'thud', x: e.x, y: g, big: 1 }); e.y = g - e.r; e.vy = 0; } }
        e.x += 262 * dt; e.rot += 262 / e.r * dt;
        if (e.y > 600) e.gone = true;
        if (live && hit(p, e.x, e.y, e.r - 6)) die(G, 'squash', e.x, e.y, { big: 1 });
        break;
      case 'bomb':
        if (e.fuse === undefined) { if (live && hit(p, e.x, e.y - 14, 18)) { e.fuse = .38; G.ev.push({ e: 'fuse', x: e.x, y: e.y }); } }
        else if ((e.fuse -= dt) <= 0) { e.gone = true; G.ev.push({ e: 'boom', x: e.x, y: e.y - 16 }); if (live && hit(p, e.x, e.y - 16, 72)) die(G, 'burst', e.x, e.y); }
        break;
      case 'vent': if (live && ventAt(e, t) === 1 && hit(p, e.x, Math.max(e.y - 135, Math.min(e.y, p.y - 20)), 17)) die(G, 'ash', e.x, e.y); break;
      case 'cloud': {
        const k = cloudAt(e, t); if (k < 1.5 && live && p.x > e.a - 200 && p.x < e.b + 200) { const to = Math.max(e.a, Math.min(e.b, p.x)); e.x += Math.max(-190 * dt, Math.min(190 * dt, to - e.x)); }
        if (k >= BOLT[0] && k - dt < BOLT[0]) G.ev.push({ e: 'bolt', x: e.x, y: groundAt(L, e.x) });
        if (live && k > BOLT[0] && k < BOLT[1] && Math.abs(p.x - e.x) < 34) die(G, 'zap', e.x, p.y); break;
      }
      case 'totem': {
        const a = Math.floor((t - dt + e.ph) / e.per), b = Math.floor((t + e.ph) / e.per);
        if (b > a) { G.blades.push({ x: e.x, y: e.y, x0: e.x, reach: e.reach }); G.ev.push({ e: 'shoot', x: e.x, y: e.y }); }
      }
    }
  }
  for (const b of G.blades) { b.x -= 330 * dt; if (live && hit(p, b.x, b.y, 12)) die(G, 'slice', b.x + 40, b.y); }
  if (G.blades.length) G.blades = G.blades.filter(b => b.x > b.x0 - b.reach);
}
