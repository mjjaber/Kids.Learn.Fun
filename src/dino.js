// The three games of Dino Jungle: Fossil Dig (find the bones with number clues), Dino Stomp (from small to big), Who Am I (solve it with few clues).
import { THREE, V3, std, glow, mesh, group, G, clamp, lerp, damp, sin, cos, abs, PI, TAU, rnd, wait, tween, ease, textTex, wordTile, drop, fuse } from './kit.js';
import { makeDig, nearest, makeStomp, makeWho } from './logic3.js';
import { Mini, Rush } from './minis.js';
import { makeDino, model } from './things.js';
import { planeAt } from './frost.js';
import { save } from './save.js';
import { sfx, speak } from './audio.js';

const JUNGLE = `float y=d.y; c=mix(vec3(.13,.42,.2),vec3(.98,.86,.5),smoothstep(-.3,.45,y)); float l=vn(vec2(d.x*7.,y*5.))+.5*vn(vec2(d.x*16.+3.,y*11.)); c=mix(c,vec3(.05,.26,.13),smoothstep(.7,1.05,l)*smoothstep(.5,-.1,y)*.85); float ray=vn(vec2((d.x+y*.6)*8.+uTime*.05,2.)); c+=vec3(1.,.85,.4)*pow(ray,3.)*smoothstep(-.2,.5,y)*.45;`;
const pollen = (fx, W, H, dt) => { if (Math.random() < dt * 5) fx.emit(rnd(-W / 2, W / 2), rnd(-H / 2, H / 2), rnd(-1, 1), { v: .2, vy: .3, color: 0xfff0a0, size: .16, life: 3, drag: .1, k: 1.5 }); };

/* ---------- Fossil Dig ---------- */
const HEAT = ['#ffffff', '#ff3d3d', '#ff8a1f', '#d9a400', '#2fae6a', '#2a8fff', '#6a6ad8'], FOSSILS = ['bone', 'shell', 'foot', 'egg', 'amber', 'skull'];
export class Dig extends Mini {
  constructor(app) {
    super(app, { body: JUNGLE }); this.board = group(); this.scene.add(this.board); this.sand = [std(0xf0c070, { rough: .95, rim: .5 }), std(0xe4b060, { rough: .95, rim: .5 })]; this.hole = std(0x8a5a34, { rough: 1, rim: .2 }); this.frameM = std(0x7a4a2a, { rough: .8, rim: .5 }); this.tile = G.box(1, 1, .5, .17); this.rex = makeDino(0); this.scene.add(this.rex); this.found = 0;
    const w = std(0xb8683f, { rough: .7 }), me = std(0xc8d4ea, { metal: .6, rough: .25 }); this.pick = fuse(group(mesh(G.cyl(.07, .07, 1.5, 12), w), mesh(G.torus(.75, .1, 20, PI * .55), me, 0, .1, 0, { r: [0, 0, PI * .225] }))); this.scene.add(this.pick);
  }
  enter() { this.start('dig', 3); this.app.ui.say('Find three bones!'); this.next(); }
  clear() { this.board.clear(); this.cells = []; }
  next() { this.clear(); const q = this.q = makeDig(save.age); this.left = q.bones.slice(); this.digs = q.digs; const n = q.n; this.board.add(mesh(G.box(n + .5, n + .5, .5, .25), this.frameM, 0, 0, -.35)); this.cells = Array.from({ length: n * n }, (_, i) => { const x = i % n - (n - 1) / 2, y = (n - 1) / 2 - (i / n | 0), t = mesh(this.tile, this.sand[(i + (n % 2 ? 0 : i / n | 0)) % 2], x, y, .1); t.scale.setScalar(.95); this.board.add(t, mesh(G.box(.93, .93, .1, .05), this.hole, x, y, -.12, { cast: false })); return { t, x, y, open: false }; }); this.busy = false; this.show(); }
  show(help) { this.app.ui.question({ label: `Bones: ${3 - this.left.length} of 3`, text: `Digs left: ${this.digs}`, count: 0, help: { list: help ?? [] } }, !!help); }
  num(i) { const c = this.cells[i], v = nearest(i, this.left, this.q.n); if (c.v === v) return; c.v = v; if (c.n) this.board.remove(c.n); c.n = mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ map: textTex(String(v), HEAT[Math.min(v, 6)], '#ffffff'), transparent: true, depthWrite: false }), c.x, c.y, .1, { cast: false, recv: false }); this.board.add(c.n); }
  async pointer(type, ray) {
    if (type !== 'down' || this.busy) return; const p = this.board.worldToLocal(planeAt(ray, .3)), i = this.cells.findIndex(c => abs(c.x - p.x) < .5 && abs(c.y - p.y) < .5), c = this.cells[i]; if (!c || c.open) return; const { app, q } = this; c.open = true; this.digs--; const at = this.board.localToWorld(V3(c.x, c.y, .6)); this.pick.position.copy(at).add(V3(.5, .5, .6)); this.hit = 1; sfx('crack'); app.fx.burst(at, 16, { colors: [0xf0c070, 0xc88a4a], v: 3.5, vy: 2, g: -9, size: .35, life: .6, k: .9 }); c.t.visible = false;
    if (this.left.includes(i)) {
      this.left = this.left.filter(b => b !== i); const g = model(FOSSILS[this.found++ % 6]); g.position.set(c.x, c.y, .3); this.board.add(g); c.bone = g; tween(.6, t => { g.scale.setScalar(Math.max(.01, .58 * t)); g.rotation.y = (1 - t) * 7; }, ease.back); sfx('unlock'); app.hit(at, 4); app.ui.pop('Bone!', ''); app.mango.play('yay', .8); app.fx.burst(at, 26, { colors: [0xffffff, 0xffe27a], v: 5, size: .45, life: .8, kind: 2, k: 2 });
      if (!this.left.length) { this.show(); this.busy = true; await wait(.7); return this.live && this.round(at, 6); } this.cells.forEach((o, j) => { if (o.open && !o.bone) this.num(j); });
    } else { this.num(i); if (c.v === 1) { app.ui.pop('Hot!', ''); } if (!this.told) { this.told = true; app.ui.say('The number tells how many steps to the next bone!'); } }
    this.show(); if (!this.digs) { this.busy = true; this.slips++; app.miss(); sfx('bad'); app.mango.play('no', 1); app.ui.say('No more digs! Here is a new place.'); this.left.forEach(b => { const o = this.cells[b]; o.t.visible = false; const g = model('bone'); g.position.set(o.x, o.y, .3); g.scale.setScalar(.5); this.board.add(g); }); await wait(2.2); if (this.live) this.next(); }
  }
  update(dt) {
    const { pt, H, W } = this.frame(0), m = this.app.mango, t = this.t += dt, n = this.q?.n ?? 5, low = this.app.engine.h < 500, k = pt ? Math.min(W * .93 / (n + .5), H * .5 / (n + .5)) : H * (low ? .9 : .76) / (n + .5); this.board.scale.setScalar(k); this.board.position.set(pt ? 0 : low ? W * .03 : 0, pt ? -H * .015 : low ? 0 : -H * .09, 0); this.hit = Math.max(0, (this.hit ?? 0) - dt * 3.5); this.pick.visible = this.hit > 0; this.pick.rotation.z = -.9 + this.hit * 1.2; this.cells?.forEach((c, i) => { if (c.bone && !this.busy) c.bone.rotation.y = sin(t * 1.5 + i) * .4; });
    this.rex.scale.setScalar(pt ? .85 : low ? 1.25 : 1); this.rex.position.set(pt ? W * .3 : low ? W * .37 : W * .5 - 1.2, pt ? -H * .455 : -H * .42, 0); this.rex.rotation.y = -.45 + sin(t) * .1; this.rex.rotation.z = sin(t * 2) * .03; pollen(this.app.fx, W, H, dt); m.root.scale.setScalar(pt ? .95 : low ? 1.1 : .9); m.root.position.set(pt ? -W * .26 : low ? -W * .36 : -W * .5 + 1.3, pt ? -H * .46 : -H * .42, 1); m.root.rotation.y = .4; m.look.set(.3, .5, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? 0 : -W * .5 + (low ? 4.6 : 1.3), pt ? -H * .42 : low ? -H * .32 : H * .06, .8), .2); this.sun.follow(V3(0, 0, 0));
  }
}

/* ---------- Dino Stomp ---------- */
export class Stomp extends Rush {
  constructor(app) { super(app, { body: JUNGLE }); this.rex = makeDino(0); this.scene.add(this.rex); this.rock = [0xffa62b, 0x3fb8ff, 0xff6fae, 0x8b6bff, 0x3fc87a].map(c => std(c, { rough: .4, rim: .8 })); this.base = G.cyl(.92, 1.02, .4, 30).rotateX(PI / 2); this.white = std(0xffffff, { rough: .5 }); this.done = std(0x7a8aa8, { rough: .7 }); this.tiles = []; this.p = V3(); this.from = V3(); this.jump = 1; }
  enter() { this.rush('stomp', 55, [3, 6], 'Stomp from small to big!'); }
  clear() { this.tiles.forEach(o => this.scene.remove(o.g)); this.tiles = []; }
  go() { this.deal(); }
  deal() {
    this.clear(); const q = this.set = makeStomp(save.age); this.at = 0; this.lock = false; const { pt } = this.dims(), pos = pt ? [[-.27, .16], [.24, .2], [0, .02], [-.27, -.13], [.27, -.11]] : [[-.3, .12], [-.1, -.12], [.06, .2], [.2, -.1], [.36, .14]]; this.tiles = q.tiles.map((s, i) => { const g = group(mesh(this.base, this.rock[i]), mesh(G.cyl(.76, .76, .1, 30), this.white, 0, 0, .2, { r: [PI / 2, 0, 0], cast: false }), mesh(new THREE.PlaneGeometry(1.35, 1.35), new THREE.MeshBasicMaterial({ map: textTex(s, '#14224f', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false }), 0, 0, .27, { cast: false, recv: false })); g.scale.setScalar(.01); wait(i * .05).then(() => tween(.28, t => g.scale.setScalar(Math.max(.01, ease.back(t))), ease.lin)); this.scene.add(g); return { g, s, u: pos[i], k: 0 }; }); this.app.ui.question({ label: 'Small to big', text: '&nbsp;'.repeat(3) + `${this.score} ${this.score === 1 ? 'row' : 'rows'}` + '&nbsp;'.repeat(3), count: 0 });
  }
  async pointer(type, ray) {
    if (type !== 'down' || !this.run || this.lock) return; const o = this.tiles.find(x => !x.done && ray.distanceToPoint(x.g.position) < 1.05 * this.k); if (!o) return; const { app } = this, at = o.g.position.clone().setZ(.7);
    if (o.s !== this.set.right[this.at]) { app.miss(); sfx('bad'); o.k = -1; app.shake(.08); app.mango.play('no', .6); return; }
    o.done = true; this.at++; this.from.copy(this.p); this.to = o; this.jump = 0; o.g.children[0].material = this.done; sfx('good', this.at); app.fx.burst(at, 14, { colors: [0xffe27a, 0xffffff], v: 4, size: .4, life: .5, kind: 2, k: 2 }); wait(.2).then(() => { app.shake(.12); sfx('boom'); o.k = 1; });
    if (this.at === this.set.right.length) { this.lock = true; this.score++; app.hit(at, 6); const id = this.id; await wait(.55); if (!this.run || this.id !== id) return; app.shake(.25); this.roar = 1; sfx('power', 2); this.tiles.forEach(x => app.fx.burst(x.g.position, 10, { colors: [0xffa62b, 0x3fc87a, 0xffffff], v: 5, size: .5, life: .6 })); await wait(.2); if (this.run && this.id === id) this.deal(); }
  }
  update(dt) {
    const { pt, H, W } = this.frame(0), m = this.app.mango, t = this.t += dt; this.clock(dt); const k = this.k = pt ? Math.min(1.18, W / 5.7) : 1.12; this.tiles.forEach((o, i) => { o.g.position.set(o.u[0] * W, o.u[1] * H + sin(t * 2 + i) * .06, -Math.max(0, o.k) * .4); if (o.g.scale.x > .9) o.g.scale.setScalar(k); o.g.rotation.z = o.k < 0 ? sin(t * 50) * .15 * -o.k : 0; o.k = damp(o.k, 0, 7, dt); });
    this.jump = Math.min(1, this.jump + dt * 4.6); const rest = V3(pt ? -W * .22 : -W * .5 + 1.4, -H * .4, .6), goal = this.to && this.tiles.includes(this.to) && this.run ? this.to.g.position.clone().add(V3(0, .1, .7)) : rest; if (goal === rest && this.p.distanceTo(rest) > .2 && this.jump >= 1) { this.from.copy(this.p); } this.p.lerpVectors(this.from, goal, goal === rest ? 1 : ease.io(this.jump)); m.root.scale.setScalar(goal === rest ? .95 : .72); m.root.position.copy(this.p).add(V3(0, sin(this.jump * PI) * (goal === rest ? 0 : 1.1) - .25, .2)); m.root.rotation.y = .1; m.look.set(0, .1, 0); m.update(dt);
    this.roar = Math.max(0, (this.roar ?? 0) - dt * 1.4); this.rex.scale.setScalar((pt ? 1.15 : 1.3) * (1 + sin(this.roar * PI) * .18)); this.rex.position.set(pt ? W * .23 : W * .38, pt ? -H * .44 : -H * .45, -.5); this.rex.rotation.set(-sin(this.roar * PI) * .3, -.4 + sin(t) * .1, sin(t * 3) * .03); pollen(this.app.fx, W, H, dt); this.app.dragon.update(dt, V3(pt ? -W * .38 : -W * .27, pt ? -H * .3 : -H * .3, .8), .3); this.sun.follow(V3(0, 0, 0));
  }
}

/* ---------- Who Am I? ---------- */
export class Who extends Mini {
  constructor(app) {
    super(app, { body: JUNGLE }); const p = std(0x7a4dff, { rough: .35, rim: .9 }), g0 = std(0xffc62e, { metal: .5, rough: .25, rim: .8 }); this.box = group(fuse(group(mesh(G.box(2, 1.7, 1.7, .18), p, 0, 0, 0), mesh(G.box(2.1, .22, 1.8, .08), g0, 0, .5, 0), mesh(G.box(2.1, .22, 1.8, .08), g0, 0, -.6, 0))), mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: textTex('?', '#ffffff', '#3a1a90'), transparent: true, depthWrite: false }), 0, -.05, .95, { cast: false })); this.lid = mesh(G.box(2.15, .4, 1.85, .12), p, 0, .98, 0); this.box.add(this.lid); this.scene.add(this.box); this.more = wordTile('Next clue', 0xff9d0a, 2.5); this.scene.add(this.more); this.opts = [];
  }
  enter() { this.start('who', 5); this.qs = makeWho(save.age); this.app.ui.say('Who am I? Read the clues!'); this.next(); }
  clear() { this.opts.forEach(o => drop(o.g)); this.opts = []; if (this.prize) { this.scene.remove(this.prize); drop(this.prize); this.prize = null; } }
  next() { this.clear(); this.q = this.qs[this.n]; this.c = 1; this.open = 0; this.opts = this.q.options.map((s, i) => { const g = wordTile(s, [0xff4f9a, 0x12a8ff, 0x22b573, 0x8b4dff][i], 2.9); this.scene.add(g); return { g, s, k: 1 }; }); this.busy = false; this.show(); this.read(this.n ? 0 : 1.9); }
  read(d = 0) { const n = this.n, c = this.c; wait(d).then(() => { if (this.live && this.n === n && this.c === c && !this.busy) speak(this.q.clues[c - 1]); }); }
  show() { this.app.ui.question({ text: `<span class="sent clue">${this.q.clues.slice(0, this.c).join('<br>')}</span>`, count: 0 }); }
  pointer(type, ray) {
    if (type !== 'down' || this.busy) return; const { app, q } = this; if (this.c < 4 && ray.distanceToPoint(this.more.position) < 1.1) { this.c++; sfx('snap', this.c); this.show(); return this.read(); }
    const p = planeAt(ray, .3), o = this.opts.find(x => !x.out && abs(p.x - x.g.position.x) < 1.5 * x.g.scale.x && abs(p.y - x.g.position.y) < .75 * x.g.scale.y); if (!o) return;
    if (o.s === q.name) { this.busy = true; speak(q.name); this.prize = wordTile(q.name, 0xffc21f, 3); this.prize.position.copy(this.box.position); this.scene.add(this.prize); const y = this.box.position.y; sfx('unlock'); tween(.6, t => { this.open = t; if (this.prize) { this.prize.position.y = y + t * 1.7; this.prize.position.z = t * 1.4; this.prize.scale.setScalar(Math.max(.01, t)); } }, ease.back); if (this.c === 1) app.ui.pop('Super detective!', '+10'); this.round(V3(0, y + 1, 1.2), 12 - this.c * 2 + (this.c === 1 ? 10 : 0)); }
    else { o.out = true; this.slips++; app.miss(); sfx('bad'); app.mango.play('no', .8); if (this.c < 4) { this.c++; this.show(); this.read(.5); } }
  }
  update(dt) {
    const { pt, H, W } = this.frame(0), m = this.app.mango, t = this.t += dt; const bx = pt ? 0 : -W * .27, by = pt ? H * .03 : -H * .02; this.box.position.set(bx, by + sin(t * 2) * .05, 0); this.box.scale.setScalar(pt ? 1.05 : .95); this.box.rotation.y = sin(t * .8) * .25; this.lid.position.set(0, .98 + this.open * 1.1, -this.open * .9); this.lid.rotation.x = -this.open * 1.3; if (!this.open && Math.random() < dt * 5) this.app.fx.emit(bx + rnd(-1, 1), by + 1, .8, { v: .2, vy: .8, color: 0xd0b0ff, size: .3, life: .9, kind: 2, k: 2 });
    this.opts.forEach((o, i) => { const sx = pt ? W * .49 : Math.min(3.5, W * .24), w = pt ? Math.min(1.08, W * .46 / 2.9) : Math.min(1.08, sx * .94 / 2.9); o.k = damp(o.k, o.out ? 0 : 1, 9, dt); o.g.position.set((pt ? 0 : W * .19) + (i % 2 - .5) * sx, (pt ? -H * .165 : H * .06) - (i / 2 | 0) * (pt ? 1.6 : 1.7), .3); o.g.scale.setScalar(Math.max(.01, w * o.k)); }); this.more.visible = this.c < 4 && !this.busy; this.more.position.set(pt ? W * .17 : W * .19, pt ? -H * .4 : -H * .37, .4); this.more.scale.setScalar(1 + sin(t * 4) * .03);
    pollen(this.app.fx, W, H, dt); m.root.scale.setScalar(pt ? .72 : .85); m.root.position.set(pt ? -W * .3 : -W * .5 + 1.3, pt ? -H * .475 : -H * .45, 1); m.root.rotation.y = .35; m.look.set(.2, .5, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .37 : -W * .12, pt ? H * .1 : -H * .38, .8), -.3); this.sun.follow(V3(0, 0, 0));
  }
}
