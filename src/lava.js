// The games of Dragon Volcano: Angle Cannon, Lava Pipes, Meteor Storm and Word Forge.
import { THREE, V3, U, uni, std, glow, mesh, group, G, lerp, damp, clamp, sin, cos, abs, PI, TAU, rnd, wait, tween, ease, fuse, textTex, wordTile, drop } from './kit.js';
import { makeAngle, makePipes, flow, turn, makeMeteor, TARGETS, makeForge } from './logic2.js';
import { shuffle } from './logic.js';
import { Mini, Rush } from './minis.js';
import { planeAt } from './frost.js';
import { makeImp } from './lands.js';
import { save } from './save.js';
import { sfx } from './audio.js';

const FIRE = `float y=d.y; c=mix(vec3(.62,.13,.08),vec3(.12,.03,.12),smoothstep(-.4,.5,y)); float n=fbm(vec2(d.x*3.,d.y*4.-uTime*.12)); c+=vec3(1.,.35,.06)*pow(n,4.)*2.2*smoothstep(.5,-.4,y); float m=fbm(d.xy*5.+vec2(uTime*.03,uTime*.05)); c=mix(c,vec3(.05,.02,.07),smoothstep(.45,.8,m)*.55);`;
const embers = (fx, W, H, dt) => { if (Math.random() < dt * 9) fx.emit(rnd(-W / 2, W / 2), -H / 2, rnd(-1, 1), { v: .4, vy: 2.6, color: [0xff8a2a, 0xffc24a][Math.random() * 2 | 0], size: .22, life: 3, drag: .1, k: 1.8 }); };

/* ---------- Angle Cannon ---------- */
export class Cannon extends Mini {
  constructor(app) {
    super(app, { body: FIRE }); const s = this.scene, iron = std(0x4a5a8c, { metal: .5, rough: .3, rim: 1, env: 1.3 }), gold = std(0xffb938, { metal: .7, rough: .25, env: 1.3 }), dial = group(mesh(G.torus(1.75, .07, 60, PI), gold), mesh(G.box(3.6, .09, .1, .03), gold));
    for (let i = 0; i <= 12; i++) { const a = i / 12 * PI, l = i % 6 ? i % 3 ? .16 : .26 : .4; dial.add(mesh(G.box(l, i % 3 ? .05 : .09, .08, .02), gold, cos(a) * (1.75 + l / 2), sin(a) * (1.75 + l / 2), 0, { r: [0, 0, a] })); }
    this.base = group(fuse(dial)); for (const [n, x, y] of [[0, 2.5, .12], [90, 0, 2.5], [180, -2.55, .12]]) this.base.add(mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ map: textTex(n, '#ffffff', '#5a1420'), transparent: true, depthWrite: false }), x, y, .2, { cast: false, recv: false }));
    this.gun = fuse(group(mesh(G.cyl(.36, .48, 1.55, 28), iron, .72, 0, 0, { r: [0, 0, -PI / 2] }), mesh(G.torus(.39, .1, 28), gold, 1.48, 0, 0, { r: [0, PI / 2, 0] }), mesh(G.sphere(.5, 26), iron))); this.base.add(this.gun, mesh(G.cyl(.62, .8, .5), std(0x8a3a4a, { rough: .6, rim: .7 }), 0, -.35, 0)); s.add(this.base);
    this.dots = Array.from({ length: 9 }, (_, i) => { const m = mesh(G.sphere(.075, 10), glow(0xffe08a, 1.5), 0, -90, .2, { cast: false }); s.add(m); return m; }); this.ball = mesh(G.sphere(.3, 20), std(0x232a4a, { rough: .2, rim: 1.2, emissive: 0xff5a1a, ei: .5 }), 0, -90, 0); s.add(this.ball); this.imps = [0, 1, 2, 3].map(i => { const g = makeImp([0xff4f6e, 0x9a5cff, 0x19c9b2, 0xff9a2a][i], true); s.add(g); return g; }); this.a = PI / 2;
  }
  enter() { this.start('cannon', 8); this.app.ui.say('Aim at the angle and let go!'); this.next(); }
  next() { const q = this.q = makeAngle(save.age); this.busy = false; this.aim = false; this.imps.forEach((g, i) => { g.visible = true; g.userData.a = q.all[i]; g.userData.gone = 0; g.scale.setScalar(.01); }); this.k = 0; tween(.4, t => { this.k = ease.back(t); }, ease.lin); this.ask(); }
  ask(label = 'Fire at') { this.app.ui.question({ label, text: this.q.text.replace(/\?$/, '<b>?</b>'), count: 0 }); }
  spot(deg, r) { const a = deg * PI / 180; return V3(this.base.position.x + cos(a) * r, this.base.position.y + sin(a) * r, 0); }
  pointer(type, ray) { if (this.busy) return; if (type !== 'up' || this.aim) { const p = planeAt(ray, 0).sub(this.base.position); if (type === 'down') this.aim = true; if (p.length() > .5) this.a = clamp(Math.atan2(p.y, p.x) < -PI / 2 ? PI : Math.atan2(p.y, p.x), .02, PI - .02); } if (type === 'up' && this.aim) { this.aim = false; this.fire(); } }
  onkey(k) { if (this.busy) return; if (k === 'ArrowLeft') this.a = Math.min(PI - .02, this.a + PI / 36); if (k === 'ArrowRight') this.a = Math.max(.02, this.a - PI / 36); if (k === ' ' || k === 'ArrowUp') this.fire(); }
  async fire() {
    const { app, q } = this, deg = this.a * 180 / PI, i = q.all.findIndex(x => abs(x - deg) < 9), hit = i >= 0, R = this.R; this.busy = true; if (hit) this.a = q.all[i] * PI / 180; const at = hit ? q.all[i] : deg; sfx('boom'); app.shake(.14); this.kick = 1; const a = this.spot(at, 1.6 * this.base.scale.x), b = this.spot(at, hit ? R : R * 1.6); app.fx.burst(a, 16, { colors: [0xffb52e, 0xff5a1f], v: 4, size: .5, life: .4 });
    await tween(hit ? .28 : .42, t => { this.ball.position.lerpVectors(a, b, t); app.fx.emit(this.ball.position.x, this.ball.position.y, 0, { v: .3, color: 0xff8a2a, size: .5, life: .35 }); }, ease.lin); this.ball.position.y = -90; if (!this.live) return;
    if (hit && at === q.a) { this.imps[i].visible = false; sfx('pop', this.n); app.fx.burst(b, 40, { colors: [0xff5a1f, 0xffd23f, 0xffffff], v: 7, size: .6, life: .8, kind: 2, k: 2 }); this.imps.forEach((g, k) => { if (k !== i) g.userData.gone = 1; }); return this.round(b, 5); }
    this.slips++; app.miss(); sfx('bad'); app.mango.play('no', .8); if (hit) this.imps[i].userData.laugh = 1; this.ask(hit ? `That was ${at}\u00b0` : 'Missed!'); this.busy = false;
  }
  update(dt) {
    const { pt, H, W } = this.frame(.4), m = this.app.mango, t = this.t += dt, k = pt ? 1 : 1.05, R = this.R = pt ? W * .43 : Math.min(W * .38, H * .58); this.kick = Math.max(0, (this.kick || 0) - dt * 4); this.base.scale.setScalar(pt ? .82 : .92); this.base.position.set(0, pt ? -H * .13 : -H * .33, 0); this.gun.rotation.z = this.a; this.gun.position.set(-cos(this.a) * this.kick * .4, -sin(this.a) * this.kick * .4, 0);
    this.imps.forEach((g, i) => { const u = g.userData; if (u.a === undefined) return; const p = this.spot(u.a, R); u.laugh = Math.max(0, (u.laugh || 0) - dt); if (u.gone) { u.gone += dt * 7; p.y += u.gone * u.gone * .4; } g.position.set(p.x, p.y + sin(t * 3 + i) * .08 - .35 * k, 0); g.scale.setScalar(Math.max(.01, this.k * (pt ? .5 : .62))); g.rotation.z = u.laugh ? sin(t * 26) * .25 : sin(t * 2 + i) * .08; u.wings?.forEach((w, s) => { w.rotation.y = (s ? -1 : 1) * (.2 + sin(t * 12 + i) * .6); }); });
    this.dots.forEach((d, i) => { if (!this.aim) { d.position.y = -90; return; } const p = this.spot(this.a * 180 / PI, lerp(1.75, R * 1.02, i / 8)); d.position.set(p.x, p.y, .2); }); embers(this.app.fx, W, H, dt); m.root.scale.setScalar(pt ? .95 : 1.1); m.root.position.set(pt ? -W * .24 : -W * .41, pt ? -H * .4 : -H * .43, .8); m.root.rotation.y = .5; m.look.set(.5, .6, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .27 : W * .31, pt ? -H * .34 : -H * .3, .8), -.4); this.sun.follow(V3(0, 0, 0));
  }
}

/* ---------- Lava Pipes ---------- */
const KIND = [1, 5, 3, 7];
export class Pipes extends Mini {
  constructor(app) {
    super(app, { body: FIRE }); this.cold = std(0x6f7fae, { rough: .35, metal: .35, rim: .9, env: 1.2 }); this.hot = std(0xff8a1f, { rough: .4, rim: 1, emissive: 0xff5a00, ei: 1.3 }); this.slab = std(0x3a2a52, { rough: .7, rim: .8, rimColor: 0xff9a5a }); this.box = G.box(1.1, 1.1, .3, .14);
    this.geo = KIND.map(k => { const g = group(mesh(G.sphere(k === 1 ? .34 : .23, 22), this.cold)); for (let d = 0; d < 4; d++) if (k >> d & 1) { const a = d * PI / 2; g.add(mesh(G.cyl(.17, .17, .56, 16), this.cold, sin(a) * .28, cos(a) * .28, 0, { r: [0, 0, -a] }), mesh(G.cyl(.215, .215, .12, 18), this.cold, sin(a) * .48, cos(a) * .48, 0, { r: [0, 0, -a] })); } return fuse(g).children[0].geometry; });
    this.wall = group(); this.scene.add(this.wall); this.pot = group(mesh(G.torus(.4, .1, 30), std(0xffd23f, { metal: .6, rough: .25 }), 0, 0, .3)); this.wall.add(this.pot);
  }
  enter() { this.start('pipes', 3); this.app.ui.say('Tap the pipes! Let the lava reach every tile!'); this.next(); }
  clear() { this.tiles?.forEach(o => this.wall.remove(o.g)); this.tiles = []; }
  next() {
    this.clear(); const [a, b] = [[3, 4], [4, 4], [4, 5]][this.n], pt = this.app.engine.portrait, q = this.q = makePipes(pt ? a : b, pt ? b : a); this.cells = q.cells.slice(); this.taps = 0;
    this.tiles = q.cells.map((m, i) => { let n = 0, k = KIND.findIndex(x => { for (n = 0; n < 4; n++) if (turn(x, n) === m) return true; }); const pipe = mesh(this.geo[k], this.cold, 0, 0, .22), g = group(mesh(this.box, this.slab), pipe); g.position.set((i % q.cols - (q.cols - 1) / 2) * 1.16, ((q.rows - 1) / 2 - (i / q.cols | 0)) * 1.16, 0); pipe.rotation.z = -n * PI / 2; this.wall.add(g); return { g, pipe, r: -n * PI / 2, k: 0 }; }); this.pot.position.copy(this.tiles[q.src].g.position); this.busy = false; this.heat(true); this.app.ui.question({ label: 'Lava to every tile', text: `${this.lit} / ${this.tiles.length}`, count: 0 });
  }
  heat(first) { const q = this.q, f = flow(this.cells, q.cols, q.rows, q.src), was = this.lit; this.lit = f.length; this.tiles.forEach((o, i) => { const at = f.indexOf(i); if (at < 0) { o.pipe.material = this.cold; o.on = false; } else if (!o.on) { o.on = true; const n = this.taps; wait(first ? 0 : Math.min(.35, at * .015)).then(() => { if (o.on && this.live) { o.pipe.material = this.hot; if (this.taps === n && !first) o.k = 1; } }); } }); if (!first && this.lit > was) sfx('good', Math.min(6, (this.lit - was) / 2 | 0)); }
  pointer(type, ray) {
    if (type !== 'down' || this.busy) return; const p = this.wall.worldToLocal(planeAt(ray, .2)), i = this.tiles.findIndex(o => abs(o.g.position.x - p.x) < .58 && abs(o.g.position.y - p.y) < .58); if (i < 0) return; const o = this.tiles[i]; this.taps++; this.cells[i] = turn(this.cells[i]); o.r -= PI / 2; o.k = .6; sfx('snap', this.taps % 6); this.heat(); this.app.ui.question({ label: 'Lava to every tile', text: `${this.lit} / ${this.tiles.length}`, count: 0 }); if (this.lit === this.tiles.length) this.win();
  }
  async win() { this.busy = true; const { app } = this; sfx('boom'); await wait(.45); if (!this.live) return; app.shake(.25); this.tiles.forEach((o, i) => wait(i * .02).then(() => { if (!this.live) return; o.k = 1; const p = o.g.getWorldPosition(V3()); app.fx.burst(p.setZ(.6), 7, { colors: [0xff5a1f, 0xffd23f], v: 4, vy: 3, size: .5, life: .7, k: 1.8 }); })); this.round(V3(0, 0, 1), 10); }
  update(dt) {
    const { pt, H, W } = this.frame(.3), m = this.app.mango, t = this.t += dt, q = this.q; const k = q ? Math.min((pt ? W * .96 : W * .56) / (q.cols * 1.16), (pt ? H * .52 : H * .74) / (q.rows * 1.16)) : 1; this.wall.scale.setScalar(Math.min(k, 1.4)); this.wall.position.set(pt ? 0 : W * .04, pt ? -H * .075 : -H * .09, 0); this.pot.rotation.z = t; this.pot.scale.setScalar(1 + sin(t * 4) * .06); this.hot.emissiveIntensity = 1.15 + sin(t * 3) * .2;
    this.tiles?.forEach(o => { o.pipe.rotation.z = damp(o.pipe.rotation.z, o.r, 18, dt); o.k = Math.max(0, o.k - dt * 3); o.g.scale.setScalar(1 + o.k * .1); o.g.position.z = o.k * .3; }); embers(this.app.fx, W, H, dt); m.root.scale.setScalar(pt ? .85 : 1.05); m.root.position.set(pt ? -W * .22 : -W * .38, pt ? -H * .46 : -H * .42, 1); m.root.rotation.y = pt ? .2 : .5; m.look.set(.4, .5, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .26 : W * .42, pt ? -H * .41 : -H * .1, .8), -.4); this.sun.follow(V3(0, 0, 0));
  }
}

/* ---------- Meteor Storm ---------- */
export class Meteor extends Rush {
  constructor(app) {
    super(app, { body: FIRE }); this.rock = std(0x6b4152, { flat: 1, rough: .8, rim: 1, rimColor: 0xff8a4a, emissive: 0xff3a00, ei: .12 }); this.ball = new THREE.IcosahedronGeometry(.92, 1); const p = this.ball.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + sin(p.getX(i) * 7) * cos(p.getY(i) * 6) * .13; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k * .8); } this.ball.computeVertexNormals();
    this.ray = mesh(G.cyl(.09, .09, 1, 12), glow(0x7df4ff, 2.6, { transparent: true }), 0, -90, .5, { cast: false, recv: false }); this.scene.add(this.ray); this.list = [];
  }
  enter() { this.list = []; this.targets = shuffle(TARGETS[save.age]); this.k = -1; this.rush('meteor', 60, [7, 13], 'Blast the right meteors!'); }
  clear() { this.list.forEach(o => drop(o.g)); this.list = []; this.ray.position.y = -90; }
  go() { this.aim(); this.gap = 0; }
  aim() { this.k++; this.target = this.targets[this.k % this.targets.length]; this.hits = 0; this.list.forEach(o => { o.old = true; }); this.app.ui.question({ label: 'Blast', text: `= <b>${this.target}</b>`, count: 0 }); }
  spawn() { const { pt, H, W } = this.dims(), n = pt ? 3 : 5, free = Array.from({ length: n }, (_, i) => i).filter(i => !this.list.some(o => o.c === i && o.g.position.y > H * .5 - 1.6)); if (!free.length) return; const c = free[Math.random() * free.length | 0], live = this.list.filter(o => !o.old), good = !live.some(o => o.good) || Math.random() < .42, s = makeMeteor(save.age, this.target, good), body = mesh(this.ball.clone(), this.rock, 0, 0, 0, { r: [rnd(6), rnd(6), 0] }), tile = wordTile(s, 0xff7a2f, pt ? 2.05 : 2.2); tile.position.set(0, 0, .85); const g = group(body, tile); g.position.set((c - (n - 1) / 2) * Math.min(2.2, W * .32) + (pt ? 0 : 1), H / 2 + 1, 0); this.scene.add(g); this.list.push({ g, body, c, good, v: rnd(1.5, 1.9) * (H / 10) }); }
  pointer(type, ray) { if (type !== 'down' || this.busy) return; let best = null, bd = 1.2; for (const o of this.list) { if (o.old) continue; const d = ray.distanceToPoint(o.g.position); if (d < bd) { bd = d; best = o; } } if (best) this.zap(best); }
  zap(o) {
    const { app } = this, p = o.g.position.clone(), a = this.app.dragon.p.clone().add(V3(0, .3, .5)), d = p.clone().sub(a), L = d.length(); this.ray.position.copy(a).addScaledVector(d, .5).setZ(1.3); this.ray.scale.set(1, L, 1); this.ray.quaternion.setFromUnitVectors(V3(0, 1, 0), d.setZ(0).normalize()); this.ray.material.opacity = 1; sfx('zap'); app.shake(.08); this.list.splice(this.list.indexOf(o), 1); drop(o.g);
    app.fx.burst(p.setZ(.6), 30, { colors: o.good ? [0xff5a1f, 0xffd23f, 0x7df4ff] : [0x8a7a90, 0x5a4a60], v: 6.5, size: .55, life: .7, kind: o.good ? 2 : 0, k: 1.8 }); if (o.good) { this.score++; this.hits++; sfx('pop', this.score % 10); app.hit(p, 2); if (this.hits === 5) this.aim(); } else { app.miss(); sfx('bad'); app.mango.play('no', .7); }
  }
  update(dt) {
    const { pt, H, W } = this.frame(.4), m = this.app.mango, t = this.t += dt; this.clock(dt); if (this.run && (this.gap -= dt) < 0) { this.gap = pt ? 1 : .8; this.spawn(); } const floor = pt ? -H * .24 : -H * .3;
    this.list = this.list.filter(o => { o.g.position.y -= o.v * dt * (o.old ? 3 : 1); o.body.rotation.x += dt; o.body.rotation.y += dt * .7; if (Math.random() < dt * 14) this.app.fx.emit(o.g.position.x + rnd(-.5, .5), o.g.position.y + .8, -.4, { v: .3, vy: 1.4, color: [0xff5a1f, 0xffb52e][Math.random() * 2 | 0], size: .6, life: .5 }); if (o.g.position.y > floor) return true; if (this.run && !o.old && o.good) { this.app.miss(); this.app.shake(.22); sfx('crack'); } this.app.fx.burst(o.g.position, 14, { color: 0xff7a2f, v: 4, size: .5, life: .5 }); drop(o.g); return false; });
    this.ray.material.opacity = Math.max(0, this.ray.material.opacity - dt * 6); if (!this.ray.material.opacity) this.ray.position.y = -90; embers(this.app.fx, W, H, dt); m.root.scale.setScalar(1); m.root.position.set(pt ? -W * .22 : -W * .38, pt ? -H * .44 : -H * .42, 1); m.root.rotation.y = .3; m.look.set(.2, .9, 0); m.update(dt); this.app.dragon.root.visible = true; this.app.dragon.update(dt, V3(pt ? W * .2 : -W * .3, pt ? -H * .38 : -H * .1, 1), 0); this.sun.follow(V3(0, 0, 0));
  }
  exit() { this.app.dragon.wear(save.pet); super.exit(); }
}

/* ---------- Word Forge ---------- */
const NEED = 5;
export class Forge extends Mini {
  constructor(app) {
    super(app, { body: FIRE }); this.wheel = group(mesh(G.cyl(2.5, 2.5, .2, 60), std(0x2c1b3e, { rough: .5, rim: 1, rimColor: 0xff8a4a }), 0, 0, -.3, { r: [PI / 2, 0, 0] }), mesh(G.torus(2.5, .12, 60), std(0xffb938, { metal: .7, rough: .25, env: 1.3 }), 0, 0, -.2)); this.mix = group(mesh(G.cyl(.55, .55, .14, 30), std(0x5a3a78, { rough: .4, rim: .8 }), 0, 0, -.12, { r: [PI / 2, 0, 0] }), mesh(G.torus(.27, .07, 30, PI * 1.5), glow(0xffe08a, 1.2), 0, 0, .05), mesh(G.cone(.16, .24, 16), glow(0xffe08a, 1.2), .27, .03, .05, { r: [0, 0, PI] })); this.wheel.add(this.mix); this.scene.add(this.wheel);
    this.shelf = group(); this.scene.add(this.shelf); this.stone = std(0xffa62b, { rough: .3, rim: .8 }); this.on = std(0xff4f3a, { rough: .3, rim: .9, emissive: 0xff3a00, ei: .7 }); this.bars = Array.from({ length: 7 }, () => { const b = mesh(G.box(1, .2, .1, .04), glow(0xffb52e, 1.6), 0, 0, .1, { cast: false, recv: false }); b.visible = false; this.wheel.add(b); return b; }); this.ends = V3();
  }
  enter() { this.start('forge', 2); this.sets = makeForge(save.age); this.app.ui.say('Swipe the letters to make words!'); this.next(); }
  clear() { this.balls?.forEach(b => this.wheel.remove(b.g)); this.balls = []; this.found?.forEach(f => f.g && drop(f.g)); this.found = []; this.shelf.clear(); }
  next() {
    this.clear(); const q = this.q = this.sets[this.n]; this.words = []; this.chain = []; this.busy = false; this.idle = 0; this.balls = q.letters.map((ch, i) => { const b = mesh(G.cyl(.56, .56, .26, 34), this.stone, 0, 0, 0, { r: [PI / 2, 0, 0] }), g = group(b, mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ map: textTex(ch, '#ffffff', '#7a2410'), transparent: true, depthWrite: false }), 0, 0, .16, { cast: false, recv: false })); this.wheel.add(g); return { g, b, ch, i, k: 0 }; }); this.found = Array.from({ length: NEED }, (_, i) => { const s = mesh(G.box(1.9, .74, .16, .12), std(0x2c1b3e, { rough: .6, rim: .8, rimColor: 0xff8a4a }), 0, 0, -.1); this.shelf.add(s); return { s, g: null }; }); this.show();
  }
  spotOf(i) { const n = this.balls.length, a = PI / 2 - i / n * TAU; return V3(cos(a) * 1.72, sin(a) * 1.72, 0); }
  show(label) { const w = this.chain.map(i => this.balls[i].ch).join(''); this.app.ui.question({ label: label ?? `${this.words.length} of ${NEED} words, 4 letters or more`, text: w || '&nbsp;_&nbsp;_&nbsp;_&nbsp;_&nbsp;', count: 0 }); }
  pointer(type, ray) {
    if (this.busy) return; if (type === 'up') return this.release(); const p = this.wheel.worldToLocal(planeAt(ray, .1)); this.ends.copy(p); if (type === 'down') { this.held = true; if (Math.hypot(p.x, p.y) < .6) { const l = shuffle(this.balls.map((_, i) => i)); this.balls = l.map(i => this.balls[i]); sfx('whoosh'); return; } } else if (!this.held) return;
    const i = this.balls.findIndex((_, k) => { const s = this.spotOf(k); return Math.hypot(p.x - s.x, p.y - s.y) < .62; }); if (i < 0) return; const c = this.chain, at = c.indexOf(i); if (at >= 0 && at === c.length - 2) c.pop(); else if (at < 0) c.push(i); else return; this.balls[i].k = 1; this.idle = 0; sfx('snap', c.length); this.show();
  }
  async release() {
    this.held = false; const { app, q } = this, w = this.chain.map(i => this.balls[i].ch).join(''); this.chain = []; if (!w) return; if (w.length < 3) return this.show();
    if (this.words.includes(w)) { sfx('step'); return this.show('You have that one!'); } if (w.length < 4) { sfx('step'); return this.show('4 letters or more!'); } if (!q.all.has(w)) { sfx('bad'); app.miss(); app.shake(.06); this.slips += .5; return this.show('Not in the word list'); }
    const f = this.found[this.words.length], big = w === q.word; this.words.push(w); f.g = wordTile(w, big ? 0xff4f9a : 0xffa62b, 1.9); f.g.position.copy(f.s.position); this.shelf.add(f.g); const g = f.g; tween(.35, t => g.scale.setScalar(Math.max(.01, ease.back(t))), ease.lin); const at = f.s.getWorldPosition(V3()).setZ(.7); sfx('unlock'); sfx('good', this.words.length); app.shake(.1); app.fx.burst(at, 26, { colors: [0xff5a1f, 0xffd23f, 0xffffff], v: 5, size: .45, life: .7, kind: 2, k: 2 }); app.hit(at, big ? 10 : w.length - 2); if (big) app.ui.pop('Big word!', '+10'); this.show();
    if (this.words.length === NEED) { this.busy = true; await wait(.5); if (this.live) { this.slips = this.slips > 3 ? 1 : 0; this.round(V3(0, 1, 1), 6); } }
  }
  update(dt) {
    const { pt, H, W } = this.frame(.3), m = this.app.mango, t = this.t += dt; this.idle += dt; if (this.idle > 13 && !this.busy && this.q) { this.idle = 0; const h = this.q.common.find(w => !this.words.includes(w)); if (h) this.show(`Try a word like ${h.slice(0, 2)}${' _'.repeat(h.length - 2)}`); }
    this.wheel.scale.setScalar(pt ? 1.12 : 1); this.wheel.position.set(pt ? 0 : W * .16, pt ? -H * .16 : -H * .12, 0); this.balls?.forEach((b, i) => { const s = this.spotOf(i), on = this.chain.includes(i); b.g.position.x = damp(b.g.position.x, s.x, 12, dt); b.g.position.y = damp(b.g.position.y, s.y, 12, dt); b.g.position.z = damp(b.g.position.z, on ? .3 : 0, 12, dt); b.k = Math.max(0, b.k - dt * 5); b.g.scale.setScalar((on ? 1.12 : 1) + b.k * .12); b.b.material = on ? this.on : this.stone; });
    this.bars.forEach((b, i) => { const c = this.chain; b.visible = i < c.length && (i < c.length - 1 || this.held); if (!b.visible) return; const p = this.balls[c[i]].g.position, q = i < c.length - 1 ? this.balls[c[i + 1]].g.position : this.ends; b.position.set((p.x + q.x) / 2, (p.y + q.y) / 2, .08); b.rotation.z = Math.atan2(q.y - p.y, q.x - p.x); b.scale.x = Math.hypot(q.x - p.x, q.y - p.y); });
    this.shelf.position.set(pt ? 0 : -W * .3, pt ? H * .235 : H * .2, 0); this.found?.forEach((f, i) => { const x = pt ? (i < 3 ? (i - 1) * 2.12 : (i - 3.5) * 2.12) : 0, y = pt ? (i < 3 ? 0 : -1) : -i * .98; f.s.position.set(x, y, -.1); if (f.g) f.g.position.set(x, y, 0); });
    embers(this.app.fx, W, H, dt); m.root.scale.setScalar(pt ? .72 : .95); m.root.position.set(pt ? -W * .3 : W * .4, pt ? -H * .47 : -H * .42, 1); m.root.rotation.y = pt ? .3 : -.4; m.look.set(pt ? .3 : -.4, .4, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .33 : W * .41, pt ? -H * .43 : H * .1, .8), -.3); this.sun.follow(V3(0, 0, 0));
  }
}
