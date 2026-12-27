// The three games of Coral Deep: Pearl Market (pay the exact amount), Deep Dive (numbers on a line), Robo Sub (write a little program).
import { THREE, V3, std, glow, mesh, group, G, shader, uni, clamp, lerp, damp, sin, cos, abs, PI, TAU, rnd, wait, tween, ease, textTex, wordTile, drop, fuse } from './kit.js';
import { makeMarket, makeDive, makeSub, subStep, solveSub, money, SUB } from './logic3.js';
import { Mini } from './minis.js';
import { makeHat } from './mango.js';
import { model } from './things.js';
import { planeAt } from './frost.js';
import { save } from './save.js';
import { sfx } from './audio.js';

const WATER = `float y=d.y; c=mix(vec3(.03,.2,.44),vec3(.12,.66,.82),smoothstep(-.4,.5,y)); float ray=vn(vec2((d.x+y*.4)*9.+uTime*.15,1.))*vn(vec2((d.x+y*.4)*21.-uTime*.2,4.)); c+=vec3(.5,1.,.9)*ray*smoothstep(-.3,.5,y)*.55;`;
export const bubbles = (fx, W, H, dt) => { if (Math.random() < dt * 7) fx.emit(rnd(-W / 2, W / 2), -H / 2, rnd(-2, -.5), { v: .15, vy: 2.2, color: 0xbff4ff, size: rnd(.2, .45), life: 4, drag: .05, k: .9 }); };
const face = (s, w, fill = '#14224f') => mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ map: textTex(s, fill, 'rgba(0,0,0,0)'), transparent: true, depthWrite: false }), 0, 0, .2, { cast: false, recv: false });
/** Mango with a diving helmet. */
const dive = m => m.wear({ hat: 'space' });

/* ---------- Pearl Market ---------- */
const TAG = { shell: 0xff8ac0, starfish: 0xff8a3d, pearl: 0xb08aff, crown: 0xffc21f, kite: 0x3fb8ff, hat: 0xff5a5f };
function goods(k) {
  const m = std(TAG[k], { rough: .35, rim: .8 }), w = std(0xffffff, { rough: .2, rim: .8 });
  if (k === 'shell') return group(...[-2, -1, 0, 1, 2].map(i => mesh(G.sphere(.3, 14), m, i * .24, .1 - abs(i) * .1, 0, { s: [.55, 1.7, .5], r: [0, 0, -i * .28] })), mesh(G.sphere(.16, 12), w, 0, -.42, .05)); if (k === 'starfish') return group(mesh(G.star(.62, .16, .3, 5, .1), m), mesh(G.sphere(.07, 10), w, -.12, .06, .2), mesh(G.sphere(.07, 10), w, .12, .06, .2)); if (k === 'pearl') return group(mesh(G.sphere(.4, 26), w, 0, .1, 0), mesh(G.sphere(.62, 22), m, 0, -.3, 0, { s: [1, .35, .8] }));
  if (k === 'kite') return group(mesh(G.shape(q => { q.moveTo(0, .7); q.lineTo(.48, .1); q.lineTo(0, -.7); q.lineTo(-.48, .1); q.closePath(); }, .06, .04), m), mesh(G.box(.05, 1.35, .05, .02), w, 0, 0, .1), mesh(G.box(.9, .05, .05, .02), w, 0, .1, .1)); const h = makeHat(k === 'crown' ? 'crown' : 'propeller'); h.position.y = -.35; h.scale.setScalar(.95); return group(h);
}
export class Market extends Mini {
  constructor(app) {
    super(app, { body: WATER }); const wood = std(0xb8683f, { rough: .8 }), S = this.stall = group(), a = std(0xff5a8f, { rough: .6, side: 2 }), b = std(0xfff6e8, { rough: .6, side: 2 }), top = group(mesh(G.box(6.2, .3, 1.2, .1), wood, 0, -.95, -.2)); for (let i = 0; i < 10; i++) top.add(mesh(new THREE.CylinderGeometry(.9, .9, .62, 10, 1, true, 0, PI / 2), i % 2 ? a : b, -2.79 + i * .62, 1.5, -.7, { r: [0, 0, PI / 2] }), mesh(G.sphere(.31, 14), i % 2 ? a : b, -2.79 + i * .62, 1.5, .2, { s: [1, 1, .4] })); for (const x of [-3, 3]) top.add(mesh(G.cyl(.09, .09, 3.6), wood, x, .2, -.6)); S.add(fuse(top)); this.keeper = model('octo'); this.keeper.position.set(0, .15, -.9); S.add(this.keeper); this.scene.add(S);
    this.tray = group(mesh(G.box(6, 1.9, .2, .2), std(0x0d3a66, { rough: .7, rim: .6 }), 0, 0, -.3)); this.pay = wordTile('Pay!', 0x22b573, 2.1); this.scene.add(this.tray, this.pay); this.gold = std(0xffc62e, { metal: .5, rough: .25, env: 1.3, rim: .8, emissive: 0xffa000, ei: .15 }); this.silver = std(0xd6e2f5, { metal: .5, rough: .25, env: 1.3, rim: .8 }); this.note = [std(0x5fd08a, { rough: .5, rim: .5 }), std(0x5fb0ff, { rough: .5, rim: .5 })]; this.pale = std(0xf4fff0, { rough: .6 }); this.bank = []; this.paid = [];
  }
  enter() { this.start('market', 5); dive(this.app.mango); this.app.ui.say('Pay the right amount!'); this.next(); }
  coin(c) { const big = c >= 500, g = big ? group(mesh(G.box(1.36, .86, .1, .05), this.note[c >= 1000 ? 1 : 0]), mesh(G.box(1.16, .66, .1, .05), this.pale, 0, 0, .03)) : group(mesh(G.cyl(.5, .5, .14, 34), c >= 100 ? this.gold : this.silver, 0, 0, 0, { r: [PI / 2, 0, 0] }), mesh(G.torus(.45, .06, 34), c >= 100 ? this.gold : this.silver, 0, 0, .07)); g.add(face(c < 100 ? `${c}¢` : money(c), big ? .95 : .82, big ? '#14613a' : c >= 100 ? '#8a4a00' : '#33456f')); g.userData.c = c; return g; }
  clear() { this.bank.forEach(g => this.scene.remove(g)); this.paid.forEach(g => this.tray.remove(g)); this.bank = []; this.paid = []; this.shown?.forEach(o => { this.stall.remove(o.g); drop(o.tag); }); this.shown = []; }
  next() {
    this.clear(); const q = this.q = makeMarket(save.age); this.idle = 0; this.busy = false; this.shown = q.items.map(([k, p], i) => { const g = group(goods(k)), tag = wordTile(money(p), TAG[k], 1.5); g.position.set((i - (q.items.length - 1) / 2) * 3.4 + (q.items.length === 1 ? 1.6 : 0), 0, .4); tag.position.set(0, -1.05, .5); g.add(tag); this.stall.add(g); return { g, tag }; }); this.bank = q.coins.map(c => { const g = this.coin(c); this.scene.add(g); return g; }); this.show(); sfx('whoosh');
  }
  get sum() { return this.paid.reduce((s, g) => s + g.userData.c, 0); }
  show(help) { this.app.ui.question({ label: this.q.label, text: this.q.text, count: 0, help: { list: help ?? [] } }, !!help); }
  pointer(type, ray) {
    if (type !== 'down' || this.busy) return; const near = (o, r) => { const p = o.getWorldPosition(V3()); return ray.distanceToPoint(p) < r * o.getWorldScale(V3()).x; }; this.idle = 0;
    if (near(this.pay, .8)) return this.check(); const b = this.bank.find(g => near(g, .72)); if (b) { if (this.paid.length > 13) return sfx('step'); const g = this.coin(b.userData.c); g.position.copy(this.tray.worldToLocal(b.position.clone())); this.tray.add(g); this.paid.push(g); b.userData.k = 1; return sfx('coin', this.paid.length % 8); }
    const i = this.paid.findIndex(g => near(g, .62)); if (i >= 0) { this.tray.remove(this.paid[i]); this.paid.splice(i, 1); sfx('step'); }
  }
  check() {
    const { app, q } = this, s = this.sum; if (!s) return sfx('step'); this.pay.userData.k = 1; if (s === q.need) { sfx('buy'); this.busy = true; this.shown.forEach((o, i) => { const a = o.g.position.clone(); tween(.7, t => { o.g.position.set(lerp(a.x, i ? 1 : -1, t), a.y + sin(t * PI) * 1.4, a.z + t * 2); o.g.scale.setScalar(1 + t * .25); }); }); this.show(); return this.round(this.stall.position.clone().setZ(1.5), 6); }
    this.slips++; app.miss(); sfx('bad'); app.shake(.1); app.mango.play('no', .8); app.ui.say(s > q.need ? 'That is too much!' : 'That is not enough!'); this.show([`You paid ${money(s)}`, s > q.need ? 'Take some money back' : 'Add some more']);
  }
  update(dt) {
    const { pt, H, W } = this.frame(.3), m = this.app.mango, t = this.t += dt; const k = pt ? 1 : .86; this.stall.scale.setScalar(k); this.stall.position.set(pt ? 0 : -W * .19, pt ? H * .15 : -H * .09, -.4); this.keeper.position.y = .2 + sin(t * 2) * .08; this.keeper.rotation.z = sin(t * 1.4) * .06; this.shown?.forEach((o, i) => { o.g.children[0].rotation.y = sin(t * 1.5 + i) * .35; });
    this.tray.position.set(pt ? 0 : W * .24, pt ? -H * .075 : H * .2, 0); this.tray.scale.setScalar(pt ? 1 : Math.min(1, W * .42 / 6)); const n = this.paid.length, per = n > 6 ? Math.ceil(n / 2) : Math.max(n, 1), z = Math.min(1, 5.6 / (per * 1.3)); this.paid.forEach((g, i) => { const r = i / per | 0, c = i % per, cnt = r ? n - per : per; g.position.x = damp(g.position.x, (c - (cnt - 1) / 2) * 5.6 / Math.max(per, 4.3), 14, dt); g.position.y = damp(g.position.y, n > per ? (r ? -.45 : .45) : 0, 14, dt); g.position.z = damp(g.position.z, .1, 14, dt); g.scale.setScalar(n > per ? Math.min(z, .82) : z); });
    this.bank.forEach((g, i) => { g.userData.k = Math.max(0, (g.userData.k ?? 0) - dt * 5); const nb = this.bank.length, sx = Math.min(1.72, (pt ? W * .95 : W * .42) / nb); g.position.set((pt ? 0 : W * .24) + (i - (nb - 1) / 2) * sx, (pt ? -H * .215 : -H * .08) + sin(t * 2 + i) * .05, .4); g.scale.setScalar(Math.min(1, sx / 1.58) * (1.08 + g.userData.k * .2)); });
    this.pay.userData.k = Math.max(0, (this.pay.userData.k ?? 0) - dt * 4); this.pay.position.set(pt ? W * .16 : W * .24, pt ? -H * .325 : -H * .3, .5); this.pay.scale.setScalar(n ? 1.15 + sin(t * 5) * .04 - this.pay.userData.k * .15 : .85);
    bubbles(this.app.fx, W, H, dt); m.root.scale.setScalar(pt ? .95 : .85); m.root.position.set(pt ? -W * .27 : -W * .5 + 1.55, pt ? -H * .44 : -H * .45, 1); m.root.rotation.y = .45; m.look.set(.3, .5, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .36 : -W * .02, pt ? -H * .43 : -H * .36, .8), -.4); this.sun.follow(V3(0, 0, 0));
  }
  exit() { this.app.mango.wear(save); super.exit(); }
}

/* ---------- Deep Dive ---------- */
export function makeSubmarine() { const y = std(0xffc21f, { rough: .3, rim: .9 }), o = std(0xff5a3c, { rough: .35 }), w = std(0xffffff, { rough: .4 }), gl = std(0x8ff0ff, { rough: .05, emissive: 0x2ab8ff, ei: .5 }), prop = group(mesh(G.box(.08, .72, .18, .04), o), mesh(G.box(.08, .18, .72, .04), o)); prop.position.set(-1.12, 0, 0); const g = group(fuse(group(mesh(G.sphere(.62, 30), y, 0, 0, 0, { s: [1.65, 1, 1] }), mesh(G.cyl(.26, .32, .45, 22), o, 0, .68, 0), mesh(G.cyl(.05, .05, .4, 10), w, .08, 1, 0), mesh(G.box(.3, .1, .1, .04), w, .2, 1.18, 0), mesh(G.torus(.27, .07, 26), o, .42, .06, .5, { r: [0, .35, 0] }), mesh(G.sphere(.25, 18), gl, .42, .06, .47, { s: [1, 1, .4] }), mesh(G.torus(.2, .06, 24), o, -.28, .06, .58), mesh(G.sphere(.18, 16), gl, -.28, .06, .55, { s: [1, 1, .4] }), mesh(G.box(.4, .75, .08, .04), o, -.95, .1, 0))), prop); g.userData.prop = prop; return g; }
const ANIMALS = ['fish', 'crab', 'jelly', 'turtle', 'octo', 'whale'];
export class Dive extends Mini {
  constructor(app) {
    super(app, { body: `float y=d.y; c=mix(vec3(.015,.05,.2),vec3(.1,.62,.8),smoothstep(-.32,.36,y)); float ray=vn(vec2((d.x+y*.4)*9.+uTime*.15,1.))*vn(vec2((d.x+y*.4)*21.-uTime*.2,4.)); c+=vec3(.5,1.,.9)*ray*smoothstep(-.1,.4,y)*.6;` });
    this.ship = makeSubmarine(); this.scene.add(this.ship); this.line = group(); this.scene.add(this.line); this.bar = std(0xffffff, { rough: .5 }); this.beam = mesh(G.box(1, .06, .05, .02), glow(0xffe27a, 1.8, { transparent: true, opacity: .8 }), 0, 0, 0, { cast: false, recv: false }); this.scene.add(this.beam); this.animals = ANIMALS.map(k => { const g = model(k); g.visible = false; this.scene.add(g); return g; });
    this.go = wordTile('Stop here!', 0x22b573, 2.6); this.scene.add(this.go); this.floor = mesh(G.sphere(8, 30), std(0xe8c98a, { rough: 1 }), 0, 0, -2, { s: [2.4, .2, .5], cast: false }); this.scene.add(this.floor);
  }
  enter() { this.start('dive', 6); this.v = 0; this.y = 0; this.app.ui.say('Drive the submarine to the right number!'); this.next(); }
  clear() { this.line.children.slice().forEach(o => this.line.remove(o)); this.animals.forEach(a => { a.visible = false; }); }
  next() {
    this.clear(); const q = this.q = makeDive(save.age, this.n); this.busy = false; this.L = [mesh(G.box(.12, 1, .12, .05), this.bar)]; this.line.add(this.L[0]); this.ticks = Array.from({ length: 11 }, (_, i) => { const v = i * 10, big = q.marks.includes(v), g = group(mesh(G.box(big ? .7 : .4, .09, .1, .04), this.bar, big ? .3 : .18, 0, 0, { cast: false })); if (big) { const f = face(String(v), 1.15, '#ffffff'); f.position.set(-.62, 0, .1); g.add(f); } this.line.add(g); return { g, v }; }); this.show();
  }
  show(help) { this.app.ui.question({ label: 'Dive to', text: this.q.text, count: 0, help: { list: help ?? [] } }, !!help); }
  at(v) { const { H, pt } = this.dims(); return lerp(pt ? H * .19 : H * .28, pt ? -H * .29 : -H * .37, v / 100); }
  pointer(type, ray) {
    if (type === 'up') { this.held = false; return; } if (this.busy) return; const p = planeAt(ray, .4); if (type === 'down') { if (ray.distanceToPoint(this.go.position) < 1) return this.check(); this.held = true; sfx('tap'); } if (!this.held) return; const a = this.at(0), b = this.at(100); this.v = clamp((p.y - a) / (b - a)) * 100; if (this.guess) { this.guess = 0; this.show(); }
  }
  onkey(k) { if (this.busy) return; if (k === 'ArrowDown') this.v = Math.min(100, this.v + 5); if (k === 'ArrowUp') this.v = Math.max(0, this.v - 5); if (k === 'Enter' || k === ' ') this.check(); }
  async check() {
    const { app, q } = this, off = abs(this.v - q.a); this.held = false; if (off <= 5) { this.busy = true; if (off <= 2) app.ui.pop('Perfect!', ''); this.v = q.a; this.show(); const b = document.querySelector('#q'); if (b) b.insertAdjacentHTML('beforeend', q.text === String(q.a) ? '' : ` = <b>${q.a}</b>`); const g = this.animals[this.n % 6], { W } = this.dims(), y = this.at(q.a), x = this.ship.position.x; g.visible = true; g.scale.setScalar(.01); tween(.9, t => { g.position.set(lerp(W * .7, x + Math.min(2.6, W * .3), t), y + sin(t * 6) * .2, .6); g.scale.setScalar(.95); g.rotation.y = -.5; }, ease.out); sfx('pop', this.n); return this.round(V3(x, y, 1.2), 6); }
    this.slips++; app.miss(); sfx('bad'); app.shake(.1); app.mango.play('no', .8); this.guess = 1; const v = Math.round(this.v); this.show([`You are at ${v}`, this.v < q.a ? 'Go deeper' : 'Go up']); app.ui.say(this.v < q.a ? 'Deeper!' : 'Too deep! Go up!');
  }
  update(dt) {
    const { pt, H, W } = this.frame(0), m = this.app.mango, t = this.t += dt; const lx = pt ? -W * .27 : -W * .1, a = this.at(0), b = this.at(100); this.line.position.set(lx, 0, 0); if (this.ticks?.length && this.line.children.length) { this.L[0].position.y = (a + b) / 2; this.L[0].scale.y = a - b + .2; this.ticks.forEach(o => { o.g.position.y = this.at(o.v); }); }
    const y = this.at(this.v), s = this.ship, was = s.position.y; s.position.set(lx + (pt ? W * .38 : W * .16), damp(s.position.y, y, 12, dt), .5); s.scale.setScalar(pt ? .85 : .95); s.rotation.z = damp(s.rotation.z, clamp((s.position.y - was) / Math.max(dt, .001) * .06, -.4, .4), 8, dt); s.userData.prop.rotation.x += dt * (7 + abs(s.position.y - was) / Math.max(dt, .001) * 3); this.beam.position.set((lx + s.position.x) / 2, s.position.y, .25); this.beam.scale.x = Math.max(.1, s.position.x - lx - .9); if (Math.random() < dt * 14) this.app.fx.emit(s.position.x - 1.1, s.position.y, .5, { v: .3, vx: -1.2, vy: .8, color: 0xd8fbff, size: .3, life: 1, k: 1 });
    this.animals.forEach((g, i) => { if (g.visible) g.rotation.z = sin(t * 4 + i) * .1; }); this.go.position.set(pt ? W * .2 : W * .33, pt ? -H * .4 : -H * .28, .6); this.go.scale.setScalar(this.busy ? .8 : 1 + sin(t * 4) * .03); this.floor.position.y = -H * .5 - 1.3; bubbles(this.app.fx, W, H, dt);
    m.root.scale.setScalar(pt ? .8 : 1); m.root.position.set(pt ? -W * .3 : W * .5 - 1.4, pt ? -H * .47 : -H * .1, 1); m.root.rotation.y = pt ? .3 : -.5; m.look.set(pt ? .3 : -.4, clamp((y - m.root.position.y) * .1, -.4, .5), 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .4 : W * .5 - 3.3, pt ? H * .12 : H * .08, .8), -.4); this.sun.follow(V3(0, 0, 0));
  }
}
/* ---------- Robo Sub ---------- */
const S = 1.2, spot = i => V3((i % SUB - (SUB - 1) / 2) * S, ((SUB - 1) / 2 - (i / SUB | 0)) * S, .35), ANG = [PI / 2, 0, -PI / 2, -PI];
export class Sub extends Mini {
  constructor(app) {
    super(app, { body: WATER }); this.map = group(mesh(G.box(SUB * S + .4, SUB * S + .4, .3, .3), std(0x0a3458, { rough: .7, rim: .7, rimColor: 0x7df4ff }), 0, 0, -.35)); const tile = G.box(S * .93, S * .93, .16, .1), a = std(0x1f7fa8, { rough: .6, rim: .5 }), b = std(0x2a93b8, { rough: .6, rim: .5 }), ts = group(); for (let i = 0; i < SUB * SUB; i++) { const m = mesh(tile, i % 2 ? a : b); m.position.copy(spot(i)).setZ(-.15); ts.add(m); } this.map.add(fuse(ts));
    const rk = std(0x8a6a8a, { flat: 1, rough: .9 }), pk = std(0xff6f9a, { rough: .6, rim: .8 }), one = fuse(group(mesh(new THREE.IcosahedronGeometry(.42, 1), rk, 0, -.05, .1, { s: [1.05, .9, .8] }), mesh(G.cap(.07, .3), pk, -.16, .3, .25, { r: [0, 0, .4] }), mesh(G.cap(.07, .34), pk, .05, .36, .25), mesh(G.cap(.07, .26), pk, .24, .26, .25, { r: [0, 0, -.5] }))); this.rocks = Array.from({ length: 6 }, () => { const r = one.clone(); this.map.add(r); return r; });
    this.pearl = group(mesh(G.sphere(.27, 24), std(0xffffff, { rough: .08, rim: 1.2, rimColor: 0xffb0f0, emissive: 0xffd0f0, ei: .3 })), mesh(G.torus(.42, .045, 34), glow(0xffe27a, 1.7))); this.map.add(this.pearl); this.ship = makeSubmarine(); this.ship.scale.setScalar(.48); this.nose = mesh(G.cone(.16, .3, 4), glow(0xffe27a, 1.8), .72 / .48 * .9, 0, .3, { r: [0, 0, -PI / 2], cast: false }); this.ship.add(this.nose); this.map.add(this.ship); this.scene.add(this.map);
    const ar = std(0xffffff, { rough: .4 }), up = G.shape(q => { q.moveTo(0, .32); q.lineTo(.3, -.02); q.lineTo(.12, -.02); q.lineTo(.12, -.3); q.lineTo(-.12, -.3); q.lineTo(-.12, -.02); q.lineTo(-.3, -.02); q.closePath(); }, .06, .02); this.icon = c => { if (!c) return group(mesh(up, ar)); const s = c === 1 ? -1 : 1; return group(mesh(G.torus(.22, .075, 26, PI), ar, 0, -.02, 0), mesh(G.sphere(.075, 10), ar, -s * .22, -.02, 0), mesh(G.cone(.2, .28, 20), ar, s * .22, -.12, 0, { r: [0, 0, PI], s: [1, 1, .5] })); };
    this.skin = [0x22b573, 0xff9d0a, 0x8b4dff].map(c => std(c, { rough: .35, rim: .7 })); this.dark = std(0x0d3a66, { rough: .7, rim: .5 }); this.lit = std(0xffe27a, { emissive: 0xffa000, ei: .8 }); this.btn = [0, 1, 2].map(c => { const i = this.icon(c); i.position.z = .24; const g = group(mesh(G.box(1.25, 1.05, .32, .16), this.skin[c]), i); this.scene.add(g); return g; }); const x = std(0xff5a5f, { rough: .4 }); this.del = group(mesh(G.box(1.05, .92, .32, .16), std(0xe8eefb, { rough: .5 })), mesh(G.box(.52, .13, .08, .04), x, 0, 0, .2, { r: [0, 0, PI / 4] }), mesh(G.box(.52, .13, .08, .04), x, 0, 0, .2, { r: [0, 0, -PI / 4] })); this.play = wordTile('Go!', 0xff5a3c, 1.9); this.strip = group(); this.scene.add(this.del, this.play, this.strip);
  }
  enter() { this.start('sub', 4); this.app.ui.say('Tell the submarine how to get the pearl!'); this.next(); }
  clear() { this.strip.clear(); this.prog = []; this.cells = []; }
  next() { this.clear(); const q = this.q = makeSub(save.age, this.n); this.cells = Array.from({ length: q.max }, () => { const g = mesh(G.box(.74, .74, .16, .12), this.dark, 0, 0, 0, { cast: false }); this.strip.add(g); return { g, i: null }; }); this.rocks.forEach((r, i) => { r.position.copy(spot(q.rocks[i])).setZ(.1); r.rotation.z = i; r.scale.setScalar(.01); wait(i * .05).then(() => tween(.3, t => r.scale.setScalar(Math.max(.01, ease.back(t))), ease.lin)); }); this.pearl.position.copy(spot(q.goal)); this.pearl.visible = true; this.home(); this.busy = false; this.show(); }
  home() { this.now = [this.q.at, this.q.face]; this.p = spot(this.q.at); this.a = ANG[this.q.face]; }
  show(help) { this.app.ui.question({ label: 'Get the pearl', text: `${this.prog.length} / ${this.q.max}`, count: 0, help: { list: help ?? [] } }, !!help); }
  add(c) { if (this.busy) return; const i = this.prog.length; if (i >= this.q.max) { sfx('step'); return this.show(['The list is full']); } const o = this.icon(c); o.position.z = .14; o.scale.setScalar(.85); this.cells[i].g.add(o); this.cells[i].g.material = this.skin[c]; this.cells[i].i = o; this.prog.push(c); sfx('snap', i % 8); this.show(); }
  undo() { if (this.busy || !this.prog.length) return; this.prog.pop(); const c = this.cells[this.prog.length]; c.g.remove(c.i); c.i = null; c.g.material = this.dark; sfx('step'); this.show(); }
  pointer(type, ray) { if (type !== 'down' || this.busy) return; const hit = (o, r) => ray.distanceToPoint(o.position) < r * o.scale.x; const b = this.btn.findIndex(o => hit(o, .72)); if (b >= 0) { this.btn[b].userData.k = 1; return this.add(b); } if (hit(this.del, .6)) return this.undo(); if (hit(this.play, .95)) this.run(); }
  onkey(k) { if (k === 'ArrowUp') this.add(0); if (k === 'ArrowLeft') this.add(1); if (k === 'ArrowRight') this.add(2); if (k === 'Backspace') this.undo(); if (k === 'Enter' || k === ' ') this.run(); }
  async run() {
    if (this.busy || !this.prog.length) return; const { app, q } = this; this.busy = true; this.home(); sfx('whoosh'); await wait(.25);
    for (let i = 0; i < this.prog.length; i++) {
      if (!this.live) return; const c = this.prog[i], cell = this.cells[i].g, was = cell.material; cell.material = this.lit; const n = subStep(this.now, c, q.rocks), a = this.p.clone(), a0 = this.a;
      if (!n) { const f = [[0, 1], [1, 0], [0, -1], [-1, 0]][this.now[1]], b = a.clone().add(V3(f[0] * .45, f[1] * .45, 0)); await tween(.14, t => this.p.lerpVectors(a, b, t)); sfx('crack'); app.shake(.2); app.fx.burst(this.map.localToWorld(b.clone()), 16, { color: 0xffffff, v: 3, size: .4, life: .5 }); await tween(.2, t => this.p.lerpVectors(b, a, t)); await wait(.3); cell.material = was; if (this.live) this.fail('Bump! Try again!', `Step ${i + 1} hits something`); return; }
      this.now = n; if (c) { const da = c === 1 ? PI / 2 : -PI / 2; sfx('step'); await tween(.24, t => { this.a = a0 + da * t; }); } else { const b = spot(n[0]); sfx('snap', i % 8); await tween(.27, t => this.p.lerpVectors(a, b, t)); } cell.material = was; if (!this.live) return;
      if (n[0] === q.goal) { this.pearl.visible = false; const at = this.map.localToWorld(this.p.clone()).setZ(1); app.fx.burst(at, 40, { colors: [0xffffff, 0xffb0f0, 0xffe27a], v: 5, size: .5, life: 1, kind: 2, k: 2 }); if (this.prog.length <= q.best) app.ui.pop('Perfect!', ''); return this.round(at, 8); }
    }
    await wait(.3); if (this.live) this.fail('Not there yet!', 'Add more steps');
  }
  fail(say, line) { const { app, q } = this; this.slips++; app.miss(); sfx('bad'); app.mango.play('no', .8); app.ui.say(say); this.home(); this.busy = false; const w = solveSub(q.at, q.face, q.goal, q.rocks); this.show(this.slips > 1 ? [line, `Start: ${w.slice(0, 3).map(c => ['forward', 'turn left', 'turn right'][c]).join(', ')}`] : [line]); }
  update(dt) {
    const { pt, H, W } = this.frame(0), m = this.app.mango, t = this.t += dt, low = this.app.engine.h < 500, k = pt ? Math.min(1, W * .94 / 6.4, H * .46 / 6.4) : Math.min(1.2, H * (low ? .92 : .74) / 6.4); this.map.scale.setScalar(k); this.map.position.set(pt ? 0 : low ? -W * .02 : -W * .1, pt ? H * .08 : low ? 0 : -H * .1, 0); this.pearl.rotation.z = t; this.pearl.scale.setScalar(1 + sin(t * 4) * .08); if (this.p) { this.ship.position.copy(this.p); this.ship.rotation.z = this.a; } this.ship.userData.prop.rotation.x += dt * (this.busy ? 22 : 6);
    const cx = pt ? 0 : W * (low ? .35 : .33), n = this.cells?.length ?? 1, per = pt ? Math.min(n, 7) : 4, sz = pt ? Math.min(.86, W * .95 / per) : Math.min(.86, W * .26 / per); this.cells?.forEach((c, i) => { const r = i / per | 0; c.g.position.set((i % per - (per - 1) / 2) * sz, -r * sz, 0); c.g.scale.setScalar(sz / .86); }); this.strip.position.set(cx, pt ? -H * .185 : H * .23, .4);
    const by = pt ? -H * .335 : -H * .14, bs = pt ? 1 : Math.min(1, W * .25 / 4); this.btn.forEach((b, i) => { b.userData.k = Math.max(0, (b.userData.k ?? 0) - dt * 6); b.position.set(cx + ([1, 0, 2][i] - 1) * 1.38 * bs - (pt ? .55 : 0), by, .5); b.scale.setScalar(bs * (1 - b.userData.k * .1)); }); this.del.position.set(pt ? W * .39 : cx - 1.3 * bs, pt ? by : by - 1.3 * bs, .5); this.del.scale.setScalar(bs); this.play.position.set(pt ? W * .24 : cx + .75 * bs, pt ? -H * .435 : by - 1.3 * bs, .5); this.play.scale.setScalar(bs * (this.prog?.length ? 1.05 + sin(t * 5) * .04 : .9));
    bubbles(this.app.fx, W, H, dt); m.root.scale.setScalar(pt ? .72 : low ? .95 : .7); m.root.position.set(pt ? -W * .32 : -W * .5 + (low ? 1.6 : 1), pt ? -H * .49 : -H * .44, 1); m.root.rotation.y = .4; m.look.set(.3, .5, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? -W * .05 : low ? -W * .32 : -W * .5 + 1, pt ? -H * .47 : -H * .12, .8), .3); this.sun.follow(V3(0, 0, 0));
  }
}
