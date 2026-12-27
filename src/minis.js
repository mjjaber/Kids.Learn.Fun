// Four small games on plain, quiet stages:
// Feed (add up to a number), Pads (number patterns), Catch (words that fit a rule), Pairs (match two that mean the same).
import { THREE, V3, C, U, std, glow, mesh, group, G, shader, sky, envFrom, lights, cloudGeo, cloudMat, lerp, damp, clamp, smooth, sin, cos, abs, PI, TAU, rnd, wait, tween, ease, canvasTex, drawText, textTex, wordTile, drop } from './kit.js';
import { makeFeed, makeHops, makeCatch, makePairs, shuffle } from './logic.js';
import { bubbleMat } from './hub.js';
import { save, store } from './save.js';
import { sfx, speak } from './audio.js';

// Beat this many seconds in a round for a "Fast!" bonus.
const PAR = { slide: 14, code: 45, cannon: 6, pipes: 30, forge: 60, graph: 22, planet: 14, feed: 14, clock: 14, pizza: 10, train: 18, flip: 7 };
export class Mini {
  constructor(app, { top = [.6, .85, 1], low = [1, .95, .85], wall, body, sun = V3(-5, 10, 12), size = 11, uniforms } = {}) {
    this.app = app; const s = this.scene = new THREE.Scene(), v = a => `vec3(${a.map(n => n.toFixed(3))})`, dome = sky(body ?? `c=mix(${v(low)},${v(top)},smoothstep(-.35,.5,d.y));`, uniforms); if (!wall) s.add(dome);
    s.environment = envFrom(app.engine.renderer, dome); s.environmentIntensity = .55; this.sun = lights(s, { sun: 0xfff1dc, k: 2.5, sky: 0xffffff, ground: 0xe8c8a0, h: 1.2, dir: sun, size, low: app.engine.low });
    if (wall) s.add(mesh(new THREE.PlaneGeometry(90, 70), std(wall, { rough: 1, rim: 0, env: .3 }), 0, 0, -1.6, { cast: false }));
  }
  dims(w = 6.7, h = 8.6) { const asp = this.app.engine.camera.aspect, pt = this.app.engine.portrait, H = pt ? w / asp : h; return { pt, H, W: H * asp, d: H / (2 * Math.tan(17.5 * PI / 180)) }; }
  frame(y = .5) { const c = this.app.engine.camera, d = this.dims(); if (c.fov !== 35) { c.fov = 35; c.updateProjectionMatrix(); } c.position.set(0, y, d.d); c.lookAt(0, 0, 0); return d; }
  start(key, total) { const { app } = this; this.key = key; this.total = total; this.scene.add(app.mango.root, app.fx.points); this.scene.add(app.dragon.root); app.engine.fx.tilt = 0; app.engine.fx.bloom = .5; this.t = 0; this.t0 = 1; this.n = 0; this.slips = 0; this.miss = 0; this.idle = 0; this.busy = true; app.ui.question(null); app.ui.progress(0, total); }
  get live() { return this.app.world === this; }
  // one round finished: coins, a cheer, and on to the next
  async round(at, coins = 4) { const { app } = this, st = save.stats[this.key], quick = !this.slips && this.t - (this.t0 ?? 0) < (PAR[this.key] ?? 0); this.busy = true; st[1]++; if (!this.slips) st[0]++; this.miss += this.slips; this.slips = 0; this.n++; store(); sfx('good', this.n); app.mango.play('yay', 1.1); app.fx.confetti(at, 55); if (this.key !== 'catch' && this.key !== 'pairs') app.hit(at, coins, quick); else app.earn(coins, at); app.ui.progress(this.n, this.total); await wait(.95); if (!this.live) return; this.t0 = this.t; if (this.n < this.total) this.next(); else { sfx('win'); app.ui.question(null); app.win(this.key, this.miss <= 1 ? 3 : this.miss <= 4 ? 2 : 1); } }
  exit() { this.app.mango.look.set(0, 0, 0); this.app.mango.root.scale.setScalar(1); this.app.mango.root.rotation.set(0, 0, 0); this.clear?.(); }
}

/** A game against the clock: as many as you can. It always ends in a win; the score decides the stars. */
export class Rush extends Mini {
  rush(key, secs, goals, line) { this.start(key, 1); const id = this.id = (this.id || 0) + 1; Object.assign(this, { full: secs, time: secs, goals, score: 0, run: false, bar: -1 }); this.app.ui.timer(1); this.app.ui.say(line); wait(1.4).then(() => { if (this.live && this.id === id) { this.run = true; this.busy = false; this.go(); } }); }
  exit() { this.id++; this.run = false; super.exit(); }
  clock(dt) { if (!this.run) return; const was = this.time; this.time = Math.max(0, was - dt); if (this.time < 6 && Math.ceil(was) !== Math.ceil(this.time)) sfx('tick'); const n = Math.ceil(this.time * 2); if (n !== this.bar) { this.bar = n; this.app.ui.timer(this.time / this.full, this.time < 8); } if (!this.time) this.over(); }
  async over() { const { app, id } = this, st = save.stats[this.key]; this.run = false; this.busy = true; app.ui.question(null); st[0] = Math.max(st[0], this.score); st[1]++; store(); sfx('win'); app.ui.say('Time is up! Great job!'); app.mango.play('yay', 1.6); app.fx.confetti(V3(0, 1, 1.5), 120); await wait(1.6); if (this.live && this.id === id) app.win(this.key, this.score >= this.goals[1] ? 3 : this.score >= this.goals[0] ? 2 : 1); }
}

/* ---------- Hungry Monster ---------- */
export class Feed extends Mini {
  constructor(app) {
    super(app, { wall: 0xb9a6ff }); const skin = std(0x37c978, { rough: .55, rim: .5 }), dark = std(0x4a1030, { rough: .6, rim: 0 }), w = std(0xffffff, { rough: .15 }), eye = std(0x1a0f1f, { rough: .05 }); const m = this.mon = group(); this.scene.add(m);
    this.body = group(mesh(G.sphere(1.75, 44), skin, 0, 0, 0, { s: [1.08, 1, .8] })); m.add(this.body); for (const s of [-1, 1]) this.body.add(mesh(G.cone(.22, .6), std(0xffd23f, { rough: .4 }), s * .85, 1.65, 0, { r: [0, 0, -s * .35] }), mesh(G.sphere(.34), skin, s * 1.8, -.35, .3, { s: [.8, 1.3, .8], r: [0, 0, s * .5] }), mesh(G.sphere(.42), skin, s * .75, -1.6, .5, { s: [1.1, .6, 1.3] }));
    this.eyes = [-1, 1].map(s => { const p = mesh(G.sphere(.2, 18), eye, 0, 0, .3, { s: [1, 1.1, .5] }), g = group(mesh(G.sphere(.42, 24), w, 0, 0, 0, { s: [1, 1.05, .75] }), p, mesh(G.sphere(.06, 8), glow(0xffffff, 1.3), -.07, .09, .4)); g.position.set(s * .5, .98, 1.02); this.body.add(g); return p; });
    this.mouth = group(mesh(G.sphere(.62, 30), dark, 0, 0, 0, { s: [1.25, .75, .3], cast: false }), mesh(G.sphere(.34, 20), std(0xff6b7f, { rim: 0 }), 0, -.22, .12, { s: [1.2, .5, .3], cast: false }), mesh(G.box(.2, .18, .08, .03), w, -.3, .36, .16), mesh(G.box(.2, .18, .08, .03), w, .3, .36, .16)); this.mouth.position.set(0, .12, 1.36); this.body.add(this.mouth);
    this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 256; this.tx = new THREE.CanvasTexture(this.cv); this.tx.colorSpace = THREE.SRGBColorSpace; this.sum = mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: this.tx, transparent: true, depthTest: false }), 0, -.92, 1.5, { cast: false, recv: false }); this.sum.renderOrder = 4; this.body.add(this.sum);
    this.food = group(); this.scene.add(this.food); this.items = []; this.cookie = std(0xe9a552, { rough: .8 }); this.chip = std(0x6b3a1e, { rough: .6 }); this.apple = std(0xff3d4a, { rough: .25, rim: .6 }); this.leaf = std(0x35b45a);
  }
  enter() { this.start('feed', 5); speak('The monster is hungry!'); wait(1.1).then(() => this.live && this.next()); }
  clear() { this.food.clear(); this.items = []; }
  show(n) { const g = this.cv.getContext('2d'); g.clearRect(0, 0, 256, 256); g.fillStyle = 'rgba(255,255,255,.94)'; g.beginPath(); g.arc(128, 128, 112, 0, TAU); g.fill(); drawText(g, String(n), 128, 128, 130, { fill: '#14224f' }); this.tx.needsUpdate = true; }
  next() {
    this.clear(); const q = this.q = makeFeed(save.age, this.n + 1); this.eaten = this.down = 0; this.show(0); this.busy = false; this.app.ui.question({ text: `Feed me ${q.target}`, count: 0 });
    this.items = q.items.map((v, i) => { const g = group(); { g.add(mesh(G.cyl(.74, .74, .26, 36), this.cookie, 0, 0, 0, { r: [PI / 2, 0, 0] }), mesh(G.torus(.72, .12, 36), this.cookie, 0, 0, 0)); for (let k = 0; k < 7; k++) g.add(mesh(G.sphere(.085, 10), this.chip, cos(k * .9 + v) * .62, sin(k * .9 + v) * .62, .14)); g.add(mesh(new THREE.PlaneGeometry(1.05, 1.05), new THREE.MeshBasicMaterial({ map: textTex(v, '#ffffff', '#6b3a1e'), transparent: true, depthWrite: false }), 0, 0, .2, { cast: false, recv: false })); }
      g.position.set(rnd(-2, 2), -12, 0); this.food.add(g); return { g, v, i, state: 'tray' }; });
  }
  spot(i) { const { pt, W, H } = this.dims(), n = this.items.length, per = pt ? 3 : n, r = i / per | 0, c = i % per, inRow = Math.min(per, n - r * per), sx = Math.min(2, W * .94 / per); return V3((c - (inRow - 1) / 2) * sx, (pt ? -H * .15 : -H * .335) - r * 2, .6); }
  pointer(type, ray) { if (type !== 'down' || this.busy) return; let best = null, bd = 1; for (const it of this.items) if (it.state === 'tray') { const d = ray.distanceToPoint(it.g.position); if (d < bd) { bd = d; best = it; } } if (best) this.eat(best); }
  // Food can be thrown in as fast as a child can tap.
  async eat(it) {
    const { app } = this, q = this.q; it.state = 'fly'; this.eaten += it.v; const sum = this.eaten, end = sum >= q.target; if (end) this.busy = true; sfx('whoosh'); const a = it.g.position.clone(), b = this.mon.position.clone().add(V3(0, .15, 1.9)); this.open = 1; await tween(.26, t => { it.g.position.lerpVectors(a, b, t); it.g.position.y += sin(t * PI) * 1.1; it.g.scale.setScalar(lerp(1, .45, t)); it.g.rotation.z = t * 5; }); if (!this.live || this.q !== q) return; this.open = 0; it.g.visible = false; it.state = 'in'; this.show(sum); this.chew = 1; sfx('pop', Math.min(sum, 9)); app.shake(.06); app.fx.burst(b, 16, { color: 0xe9a552, kind: 1, v: 3.5, g: -6, size: .18, life: .7, k: 1 }); if (!end) return; await wait(.3); if (!this.live) return;
    if (sum === q.target) { app.shake(.25); this.burp = 1; this.round(this.mon.position.clone().add(V3(0, 1, 1.5))); wait(.4).then(() => { if (app.streak < 3) speak('Yum! Thank you!'); }); }
    else { this.slips++; app.miss(); sfx('bad'); app.mango.play('no', .8); speak('Too much! Try again.'); app.ui.question({ label: 'Too much! Try again.', text: `Feed me ${q.target}`, count: 0 }); this.burp = 1; app.shake(.2); await wait(.3); this.eaten = 0; this.show(0); for (const o of this.items) if (o.state === 'in') { o.state = 'tray'; o.g.visible = true; o.g.position.copy(b); o.g.rotation.z = 0; } this.busy = false; } store();
  }
  update(dt) {
    const t = this.t += dt, m = this.app.mango, { pt, H, W } = this.frame(); this.mon.position.set(0, pt ? H * .1 : H * .06, -.2); this.mon.scale.setScalar(this.fat = damp(this.fat || .7, .7 + this.n * .075, 5, dt)); this.chew = Math.max(0, (this.chew || 0) - dt * 1.3); this.burp = Math.max(0, (this.burp || 0) - dt * 1.6); const br = sin(t * 2) * .015 + sin(this.chew * 22) * .05 * this.chew + this.burp * .12; this.body.scale.set(1 - br, 1 + br, 1); this.body.rotation.z = sin(this.burp * 30) * .06 * this.burp; this.mouth.scale.y = damp(this.mouth.scale.y, this.open ? 1.25 : .62 + abs(sin(this.chew * 16)) * .5, 14, dt); this.eyes.forEach(e => { e.position.x = sin(t * .7) * .06; e.position.y = this.open ? -.1 : -.04; });
    for (const it of this.items) if (it.state === 'tray') { const p = this.spot(it.i); p.y += sin(t * 2 + it.i) * .05; it.g.position.lerp(p, 1 - Math.exp(-8 * dt)); it.g.scale.setScalar(damp(it.g.scale.x, 1, 8, dt)); it.g.rotation.z = damp(it.g.rotation.z, 0, 8, dt); }
    m.root.scale.setScalar(pt ? .5 : .85); m.root.position.set(pt ? -W * .36 : -W * .36, pt ? H * .1 - 1.9 : -H * .17, .5); m.root.rotation.y = .5; m.look.set(.7, .3, 0); m.update(dt); this.app.dragon.update(dt, V3(W * .34, H * (pt ? .24 : .14), .4), -.4); this.sun.follow(V3(0, 0, 0));
  }
}

/* ---------- Lily Hop: count on, away from the crocodile ---------- */
const HOPS = 12;
export class Pads extends Mini {
  constructor(app) {
    super(app, { top: [.35, .7, .95], low: [.85, .96, .92], sun: V3(-6, 13, 7), size: 13 }); const s = this.scene; s.fog = new THREE.Fog(0xcdeee6, 26, 60);
    s.add(mesh(new THREE.PlaneGeometry(120, 120).rotateX(-PI / 2), shader('', `void main(){ float a=vn(vW.xz*.7+uTime*.25),b=vn(vW.xz*.8-uTime*.22+9.); float ca=pow(1.-abs(a-b),12.); float z=length(vW.xz-cameraPosition.xz); vec3 c=mix(vec3(.05,.5,.62),vec3(.1,.62,.66),a); c+=ca*.07; c=mix(c,vec3(.61,.85,.79),smoothstep(16.,55.,z)); gl_FragColor=vec4(c,1.); }`), 0, -.3, 0, { cast: false, recv: false })); const sh = mesh(new THREE.PlaneGeometry(60, 60).rotateX(-PI / 2), new THREE.ShadowMaterial({ opacity: .2 }), 0, -.28, 0, { cast: false }); s.add(sh); this.sh = sh;
    this.padM = [std(0x4fcf6f, { rough: .5 }), std(0x9be36a, { rough: .5 })]; this.rows = group(); s.add(this.rows); this.pads = [];
    const gr = std(0x3f9a3a, { rough: .6, rim: .6 }), lt = std(0xd9e88a, { rough: .6 }), wh = std(0xffffff, { rough: .2 }), bk = std(0x1a0f1f, { rough: .05 }), jaw = top => { const g = group(mesh(G.box(top ? 1.2 : 1.45, .34, top ? 1.85 : 2.05, .14), top ? gr : lt, 0, 0, top ? -.92 : -1.02)); for (let i = 0; i < 5; i++) for (const q of [-1, 1]) g.add(mesh(G.cone(.09, .24, 8), wh, q * (top ? .6 : .66), top ? -.16 : .24, -.35 - i * .36, { r: [top ? PI : 0, 0, 0], s: 1.35 })); if (!top) g.add(mesh(G.box(1, .08, 1.7, .03), std(0xff6b7f, { rough: .5 }), 0, .17, -.95)); if (top) for (const q of [-1, 1]) g.add(mesh(G.sphere(.25, 18), wh, q * .38, .32, -.1), mesh(G.sphere(.13, 14), bk, q * .38, .4, -.27), mesh(G.box(.5, .1, .16, .04), gr, q * .38, .58, -.2, { r: [0, 0, q * .35] }), mesh(G.sphere(.1, 10), gr, q * .3, .2, -1.75)); return g; };
    this.jawT = jaw(true); this.jawB = jaw(false); this.jawB.position.y = -.2; this.croc = group(this.jawT, this.jawB, mesh(G.cap(.75, 2.2), gr, 0, -.1, 1.7, { r: [PI / 2, 0, 0], s: [1, 1, .7] }), ...[0, 1, 2, 3].map(i => mesh(G.cone(.2, .4, 4), lt, 0, .55, .7 + i * .6))); this.jawT.position.y = .12; s.add(this.croc);
  }
  enter() { this.start('pads', HOPS); this.gap = 5; this.bite = 0; this.seq = makeHops(save.age, Math.min(3, save.stats.pads[1] / HOPS | 0)); this.clear(); this.row = 0; this.at = V3(0, 0, 0); this.cz = 0; this.addRow(0, true); this.addRow(1); this.addRow(2); this.hop = null; this.busy = false; this.ask(); this.app.ui.say(`${this.seq.name}! Watch out for the crocodile!`, false, 'Hop away from the crocodile!'); }
  clear() { this.rows.clear(); this.pads = []; }
  addRow(i, solo) { const v = this.seq.list[i], opts = solo ? [v] : this.seq.rows[i - 1]; opts.forEach((n, k) => { const x = solo ? 0 : (k - 1) * 2.25, g = group(mesh(G.cyl(1.02, .92, .16, 36), this.padM[0]), mesh(G.torus(.98, .08, 40), this.padM[1], 0, .06, 0, { r: [PI / 2, 0, 0] })), tx = mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-PI / 2 + .35), new THREE.MeshBasicMaterial({ map: textTex(n < 0 ? `\u2212${-n}` : n, '#ffffff', '#14532d'), transparent: true, depthWrite: false }), 0, .45, 0, { cast: false, recv: false }); g.add(tx); g.position.set(x, -3, -i * 3.3 + (k === 1 ? -.25 : 0)); this.rows.add(g); this.pads.push({ g, tx, n, i, ok: n === v, y: 0, p: rnd(TAU), sink: 0 }); }); }
  ask() { const s = this.seq, a = []; for (let k = Math.max(0, this.row - 2); k <= this.row; k++) a.push(s.list[k] < 0 ? `\u2212${-s.list[k]}` : s.list[k]); this.app.ui.question({ label: s.name, text: a.join(', ') + ', ?', count: 0 }); }
  pointer(type, ray) { if (type !== 'down' || this.busy) return; let best = null, bd = 1.35; for (const p of this.pads) if (p.i === this.row + 1) { const d = ray.distanceToPoint(p.g.position.clone().setY(.3)); if (d < bd) { bd = d; best = p; } } if (best) this.jump(best); }
  async jump(p) {
    const { app } = this; this.busy = true; if (!p.ok) { app.miss(); this.gap = Math.max(1.8, this.gap - 1); this.slips++; this.miss++; sfx('bad'); p.sink = 1; app.mango.play('no', .8); app.fx.burst(p.g.position, 14, { color: 0xc8f8ff, v: 2, vy: 3, g: -8, size: .3, life: .7 });  await wait(.3); this.busy = false; return; }
    const a = this.at.clone(), b = p.g.position.clone().setY(0); sfx('jump'); app.mango.bump(-6); const quick = this.t - (this.tq || 0) < 3; this.gap = Math.min(5, this.gap + 1.5); await tween(.27, t => { this.at.lerpVectors(a, b, t); this.at.y = sin(t * PI) * 1.7; }, ease.lin); if (!this.live) return; sfx('good', Math.min(this.row, 6)); app.mango.bump(-7); p.tx.visible = false; app.fx.burst(b.clone().setY(.2), 10, { color: 0xffffff, v: 2, size: .25, life: .5 }); this.row++; this.n++; const st = save.stats.pads; st[1]++; if (!this.slips) st[0]++; this.slips = 0; app.hit(b.clone().setY(1), 1, quick); this.tq = this.t; app.ui.progress(this.n, HOPS); store();
    for (const q of this.pads) if (q.i < this.row || (q.i === this.row && q !== p)) q.gone = 1; if (this.n >= HOPS) { app.ui.question(null); app.fx.confetti(b.clone().setY(2), 130); sfx('win'); app.mango.play('yay', 1.6); await wait(1.3); if (this.live) app.win('pads', this.miss <= 1 ? 3 : this.miss <= 4 ? 2 : 1); return; } if (this.row + 2 <= HOPS) this.addRow(this.row + 2); this.ask(); this.busy = false;
  }
  update(dt) {
    const t = this.t += dt, m = this.app.mango, c = this.app.engine.camera, pt = this.app.engine.portrait; this.cz = damp(this.cz, -this.row * 3.3, 3.5, dt); if (c.fov !== 40) { c.fov = 40; c.updateProjectionMatrix(); } c.position.set(0, pt ? 11.5 : 7.8, this.cz + (pt ? 13.6 : 8.6)); c.lookAt(0, pt ? .4 : .6, this.cz - 2.6); this.sh.position.z = this.cz;
    this.idle = this.busy ? 0 : this.idle + dt; for (const p of this.pads) { p.sink = Math.max(0, p.sink - dt * 1.2); const hint = this.miss && this.idle > 5 && p.ok && p.i === this.row + 1 ? abs(sin(t * 4)) * .25 : 0; const y = p.gone ? -2.5 : sin(t * 1.6 + p.p) * .05 - sin(p.sink * PI) * .7 + hint; p.g.position.y = damp(p.g.position.y, y, p.gone ? 1.6 : 6, dt); p.g.scale.setScalar(p.i > this.row + 1 ? .8 : 1); p.tx.material.opacity = p.i > this.row + 1 ? .35 : 1; }
    // The crocodile swims closer while you think. It can only scare you: a snap, a jump, and it drops back.
    if (!this.busy && this.row > 0 && this.n < HOPS) { this.gap -= dt * [.4, .45, .5, .28][save.age]; if (this.gap < 1.7) { this.busy = true; this.bite = 1; this.app.miss(); sfx('jump'); this.app.shake(.3); wait(.22).then(() => { sfx('boom'); this.app.fx.burst(this.at.clone().setY(.3), 40, { color: 0xc8f8ff, v: 4, vy: 5, g: -10, size: .4, life: .8 }); }); tween(.55, q => { this.at.y = sin(q * PI) * 2.4; }, ease.lin).then(() => { this.gap = 5; this.busy = false; }); } }
    this.bite = Math.max(0, this.bite - dt * 1.5); const cg = this.n >= HOPS ? 9 : this.gap - .1 - this.bite * .5, open = this.bite > .55 ? .75 : clamp((5 - this.gap) / 4) * .4 + abs(sin(t * 5)) * .1, C0 = this.croc.position; C0.set(damp(C0.x, this.at.x * .74, 3, dt), -.05 + sin(t * 3) * .05 + this.bite * .3, damp(C0.z, this.at.z + cg, 5, dt)); this.jawT.rotation.x = open; this.jawB.rotation.x = -open * .4; this.croc.rotation.y = sin(t * 4) * .08; if (Math.random() < dt * 14) this.app.fx.emit(C0.x + rnd(-.8, .8), 0, C0.z + 1, { v: .4, vy: .8, color: 0xe8fcff, size: .35, life: .6, k: 1 });
    m.root.scale.setScalar(.72); m.root.position.set(this.at.x, this.at.y + .1, this.at.z); m.root.rotation.y = damp(m.root.rotation.y, PI * .82, 6, dt); m.update(dt); this.app.dragon.update(dt, V3(this.at.x + 1.7, 1.5, this.at.z + 1.3), PI); this.sun.follow(V3(0, 0, this.cz - 3));
  }
}

/* ---------- Word Catch: catch the words that fit the rule ---------- */
export class Catch extends Mini {
  constructor(app) {
    super(app, { top: [.16, .5, .95], low: [.75, .93, 1] }); const cm = cloudMat(0xffffff, 0xbcdcf5, 0xe8f6ff, .006); this.clouds = [0, 1, 2, 3].map(i => { const c = mesh(cloudGeo(i + 3, 3), cm, (i - 1.5) * 9, [-3, 4, 1, -5][i], -13, { s: 1.5, cast: false, recv: false }); this.scene.add(c); return c; }); this.scene.add(mesh(new THREE.SphereGeometry(40, 60, 30), std(0x7fd06a, { rough: 1, rim: 0, env: .3 }), 0, 0, 0, { cast: false })); this.hill = this.scene.children.at(-1);
    const wv = std(0xd99a4e, { rough: .8 }); this.basket = group(mesh(new THREE.CylinderGeometry(1.05, .72, .75, 28, 1, true), Object.assign(wv, { side: 2 })), mesh(G.torus(1.05, .1, 36), std(0xf0b45f, { rough: .7 }), 0, .38, 0, { r: [PI / 2, 0, 0] }), mesh(G.torus(.9, .06, 36), std(0xc07f3a, { rough: .7 }), 0, 0, 0, { r: [PI / 2, 0, 0] })); this.scene.add(this.basket); this.fall = group(); this.scene.add(this.fall); this.drops = [];
  }
  enter() { this.start('catch', 3); this.x = this.tx = 0; this.rounds = makeCatch(save.age); this.next(); }
  clear() { this.drops.forEach(d => drop(d.g)); this.drops = []; }
  next() { this.clear(); this.q = this.rounds[this.n]; this.got = 0; this.busy = false; this.timer = .9; this.bag = []; const q = this.q; this.app.ui.question({ text: q.text, label: q.label, count: 0 }); if (!this.n) speak('Catch the right words!'); }
  pointer(type, ray) { if (type === 'up') return; const t = (0 - ray.origin.z) / ray.direction.z; this.tx = ray.origin.x + ray.direction.x * t; }
  onkey(k) { if (k === 'ArrowLeft') this.tx -= 1.6; if (k === 'ArrowRight') this.tx += 1.6; }
  update(dt) {
    const t = this.t += dt, { app } = this, m = app.mango, { pt, H, W } = this.frame(.2), lim = W / 2 - 1, y0 = -H * (pt ? .3 : .34); this.hill.position.set(0, y0 - 40.1, -6); this.tx = clamp(this.tx, -lim, lim); const ox = this.x; this.x = damp(this.x, this.tx, 12, dt); const v = (this.x - ox) / Math.max(dt, .001);
    this.timer -= dt; if (!this.busy && this.timer <= 0) { this.timer = [1.35, 1.2, 1.1, 1.6][save.age] * (1 - this.n * .1); this.seen = (this.seen || 0) + 1; if (this.seen % 6 === 0) { const g = group(mesh(G.star(.75, .22, .4, 5, .1), this.gold ??= std(0xffcf2e, { emissive: 0xffa200, ei: .8, rough: .25, rim: 1 }))); g.position.set(rnd(-lim + .4, lim - .4), H / 2 + 1.5, 0); this.fall.add(g); this.drops.push({ g, w: '*', p: rnd(TAU), v: 1.5 }); return; } if (!this.bag.length) this.bag = shuffle([...shuffle(this.q.good).slice(0, 2), this.q.good[0], ...shuffle(this.q.bad).slice(0, 2)]); const w = this.bag.pop(), g = wordTile(w, [0xff5d8f, 0x2aa9ff, 0xffa62b, 0x2fbf71, 0x8b5cff][this.seen % 5], 2.5); g.position.set(rnd(-lim + .4, lim - .4), H / 2 + 1.5, 0); this.fall.add(g); this.drops.push({ g, w, p: rnd(TAU) }); }
    for (const d of this.drops) { const g = d.g; if (d.out) { d.vy -= 14 * dt; g.position.x += d.vx * dt; g.position.y += d.vy * dt; g.rotation.z += dt * 6; } else { g.position.y -= [2.2, 2.5, 2.8, 1.9][save.age] * (d.v || 1) * (1 + this.n * .08) * (pt ? 1.15 : 1) * dt; if (d.v && Math.random() < dt * 30) app.fx.emit(g.position.x, g.position.y, 0, { v: .5, color: 0xffd23f, size: .4, life: .6, kind: 2 }); g.rotation.y = sin(t * 1.2 + d.p) * .2; g.rotation.z = sin(t * 1.7 + d.p) * .12; if (!this.busy && g.position.y < y0 + 3.3 && g.position.y > y0 + 2.2 && abs(g.position.x - this.x) < 1.25) this.take(d); } if (g.position.y < -H / 2 - 2) d.dead = 1; } this.drops = this.drops.filter(d => { if (d.dead) drop(d.g); return !d.dead; });
    m.root.scale.setScalar(.85); m.root.position.set(this.x, y0, 0); m.root.rotation.y = clamp(v * .07, -.8, .8); m.look.set(0, .9, 0); if (m.poseT <= 0) m.play('push', .2); m.update(dt, { speed: Math.min(abs(v), 6) }); this.basket.position.set(this.x + clamp(v * .03, -.3, .3), y0 + 2.08, .1); this.basket.rotation.z = clamp(-v * .015, -.2, .2); this.clouds.forEach((c, i) => { c.position.x += dt * .25; if (c.position.x > 20) c.position.x = -20; }); app.dragon.update(dt, V3(clamp(this.x + 1.7, -lim, lim), y0 + 2.4, -1.2), 0); this.sun.follow(V3(0, 0, 0));
  }
  async take(d) {
    const { app } = this, at = d.g.position.clone(); if (d.v) { d.dead = 1; sfx('power', 3); app.mango.bump(-8); app.earn(8, at); app.ui.pop('Gold star!', '+8'); app.fx.burst(at, 40, { color: 0xffd23f, v: 6, size: .5, kind: 2, life: .9 }); return; } if (this.q.good.includes(d.w)) { d.dead = 1; this.got++; sfx('pop', this.got * 2); app.mango.bump(-5); app.fx.burst(at, 20, { color: 0xffd23f, v: 3.5, size: .4, kind: 2, life: .7 }); app.hit(at, 1); if (this.got >= 5) { this.busy = true; for (const o of this.drops) if (!o.dead) Object.assign(o, { out: 1, vx: 0, vy: 0 }); this.round(V3(this.x, at.y + 1, 1)); } }
    else { Object.assign(d, { out: 1, vx: (at.x > this.x ? 1 : -1) * 3, vy: 6 }); app.miss(); this.slips++; sfx('bad'); app.mango.play('no', .7); }
  }
}

/* ---------- Match Up: two cards that mean the same ---------- */
export class Pairs extends Mini {
  constructor(app) { super(app, { wall: 0x9fd8ff }); this.cards = group(); this.scene.add(this.cards); this.items = []; this.back = std(0x3d6bff, { rough: .4, rim: .4 }); this.face = std(0xffffff, { rough: .5, rim: .2 }); this.starM = std(0xffd23f, { rough: .3 }); }
  enter() { this.start('pairs', 2); this.decks = makePairs(save.age); this.app.ui.say('Find two cards that match!'); this.next(); }
  clear() { this.items.forEach(c => { c.front.children[0].material.map.dispose(); }); this.cards.clear(); this.items = []; }
  next() {
    this.clear(); this.open = []; this.busy = true; const pool = this.decks[this.n], deck = shuffle(pool.flatMap(([a, b]) => [[a, a, 0], [a, b, 1]])), w = 1.75, h = 1.9;
    this.items = deck.map(([word, text, txt], i) => { const g = group(mesh(G.box(w, h, .1, .05), this.face, 0, 0, .05), mesh(G.box(w, h, .1, .05), this.back, 0, 0, -.05), mesh(G.star(.42, .04, .21, 5, .03), this.starM, 0, 0, -.13, { cast: false })); const front = group(mesh(new THREE.PlaneGeometry(1.62, .81), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(512, 256, c => drawText(c, text, 256, 128, Math.min(170, 860 / text.length), { fill: txt ? '#0b6fc4' : '#c2256b' })) }), 0, 0, .115, { cast: false, recv: false })); g.add(front); front.visible = false; g.rotation.y = PI; g.position.set(0, -12, 0); this.cards.add(g); return { g, front, word, txt, i, up: 0, state: 'peek' }; }); sfx('whoosh');
    // a quick look at every card first
    const now = this.items; wait(2.6).then(() => { if (!this.live || this.items !== now) return; for (const c of now) c.state = 'down'; sfx('turn'); this.busy = false; });
  }
  spot(i) { const { pt, W, H } = this.dims(), n = this.items.length, per = pt ? (n > 8 ? 3 : 2) : n > 8 ? 4 : n / 2, rows = Math.ceil(n / per), k = Math.min(1.25, W * (pt ? .95 : .7) / per / 1.95, H * (pt ? .72 : .84) / rows / 2.08); return { x: ((i % per) - (per - 1) / 2) * 1.95 * k + (pt ? 0 : W * .07), y: ((rows - 1) / 2 - (i / per | 0)) * 2.08 * k - H * (pt ? .02 : .03), k }; }
  pointer(type, ray) { if (type !== 'down' || this.busy || this.open.length > 1) return; let best = null, bd = 1; for (const c of this.items) if (c.state === 'down') { const d = ray.distanceToPoint(c.g.position); if (d < bd * this.spot(c.i).k) { bd = d; best = c; } } if (best) this.flip(best); }
  async flip(c) {
    const { app } = this; c.state = 'up'; this.open.push(c); sfx('tap'); if (this.open.length < 2) return; const [a, b] = this.open; await wait(.45); if (!this.live) return;
    if (a.word === b.word) { this.open = []; a.state = b.state = 'done'; a.pop = b.pop = 1; sfx('good', this.items.filter(q => q.state === 'done').length / 2); for (const q of [a, b]) app.fx.burst(q.g.position.clone().setZ(.6), 14, { color: 0xffd23f, v: 3, size: .35, kind: 2, life: .7 }); app.hit(a.g.position.clone().setZ(1), 2); if (this.items.every(q => q.state === 'done')) { await wait(.4); if (this.live) this.round(V3(0, 1, 1.5), 6); } else app.mango.bump(4); }
    else { if (a.seen || b.seen) this.slips += .34; if (a.seen && b.seen) app.miss(); a.seen = b.seen = 1; await wait(.45); if (!this.live) return; a.state = b.state = 'down'; this.open = []; }
  }
  update(dt) {
    const t = this.t += dt, m = this.app.mango, { pt, H, W } = this.frame(.3); for (const c of this.items) { const p = this.spot(c.i), g = c.g; c.up = damp(c.up, c.state === 'down' ? 0 : 1, 10, dt); c.pop = Math.max(0, (c.pop || 0) - dt * 1.6); g.rotation.y = PI * (1 - c.up); c.front.visible = c.up > .5; g.position.lerp(V3(p.x, p.y, sin(c.up * PI) * .9 + sin(c.pop * PI) * .7), 1 - Math.exp(-(8 - c.i * .3) * dt)); g.scale.setScalar(p.k * (c.state === 'done' ? .94 : 1)); }
    m.root.scale.setScalar(pt ? .6 : 1); m.root.position.set(pt ? -W * .3 : -W * .37, pt ? -H * .46 : -H * .34, .6); m.root.rotation.y = pt ? .2 : .55; m.look.set(.6, .5, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .3 : -W * .37 + .3, pt ? -H * .42 : H * .12, .6), 0); this.sun.follow(V3(0, 0, 0));
  }
}
