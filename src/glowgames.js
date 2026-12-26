// The five harder games of Glow Land:
// Clock (set the time), Pizza (fractions), Train (build a sentence), Flip (opposites), Tune (repeat a melody).
import { THREE, V3, C, uni, std, glow, mesh, group, G, shader, lerp, damp, clamp, smooth, sin, cos, abs, PI, TAU, rnd, wait, tween, ease, canvasTex, drawText, textTex, fuse, seeded } from './kit.js';
import { makeClock, makePizza, makeTrain, makeFlip, makeTune, SENTENCES, OPPOSITES, TUNES, shuffle } from './logic.js';
import { Mini } from './minis.js';
import { save } from './save.js';
import { sfx, speak, talking } from './audio.js';

const NIGHT = (low, mid, top) => `c=mix(vec3(${low}),vec3(${mid}),smoothstep(-.35,.05,d.y)); c=mix(c,vec3(${top}),smoothstep(.0,.5,d.y)); vec2 sg=vec2(atan(d.x,-d.z)*46.,d.y*50.),si=floor(sg); vec2 sf=fract(sg)-.5-(vec2(hash(si+1.),hash(si+2.))-.5)*.5; c+=step(.93,hash(si))*smoothstep(.13,.02,length(sf))*(.6+.4*sin(uTime*2.+si.x*5.));`;
const PINK = 0xff4f9a, BLUE = 0x12a8ff, planeAt = (ray, z) => ray.origin.clone().addScaledVector(ray.direction, (z - ray.origin.z) / ray.direction.z);
const label = (word, fill = '#14224f') => canvasTex(512, 220, g => { let z = 150; g.font = `${z}px "Lilita One"`; z = Math.min(z, z * 452 / g.measureText(word).width); drawText(g, word, 256, 112, z, { fill }); });
/** A word on a chunky block. */
function wordTile(word, color, w = 1.95) {
  const g = group(mesh(G.box(w, w * .46, .34, .13), std(color, { rough: .35, rim: .6 })), mesh(G.box(w * .92, w * .39, .1, .05), std(0xffffff, { rough: .5, rim: .2 }), 0, 0, .16, { cast: false }), mesh(new THREE.PlaneGeometry(w * .9, w * .9 * 220 / 512), new THREE.MeshBasicMaterial({ map: label(word), transparent: true, depthWrite: false }), 0, 0, .225, { cast: false, recv: false })); return g;
}
// Word blocks and pizzas are made fresh each round, so free the old ones.
const drop = o => { o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); if (m.material.map) { m.material.map.dispose(); m.material.dispose(); } } }); o.removeFromParent(); };
const wiggle = (o, k = .12) => { const x = o.position.x; return tween(.4, t => { o.position.x = x + sin(t * 28) * k * (1 - t); }); };
const near = (ray, list, r) => { let best = null, bd = r; for (const o of list) { const d = ray.distanceToPoint(o.g.getWorldPosition(V3())); if (d < bd) { bd = d; best = o; } } return best; };

/* ---------- Clock Tower: turn the hands to the right time ---------- */
export class Clock extends Mini {
  constructor(app) {
    super(app, { body: NIGHT('.62,.3,.62', '.26,.16,.55', '.05,.07,.28') }); const gold = std(0xffb938, { metal: .7, rough: .25, env: 1.3, rim: .8 }), brick = std(0x7c5ad6, { rough: .7, rim: .6 }), dark = std(0x5a3cb8, { rough: .7, rim: .5 }), F = this.face = group(); this.scene.add(F);
    const tower = group(mesh(G.box(6.7, 16, 1.4, .2), brick, 0, -4.7, -1.1), mesh(G.box(7.3, .5, 1.8, .12), gold, 0, 3.4, -1), mesh(G.cone(5.1, 2.7, 4), std(0xff6fae, { rough: .5, rim: .6, flat: 1 }), 0, 4.95, -1.4, { r: [0, PI / 4, 0], s: [1, 1, .45] })); for (let i = 0; i < 9; i++) tower.add(mesh(G.box(1.1, .5, .2, .08), dark, (i * 37 % 7 - 3) * .85, -3.7 - (i * 23 % 9) * .7, -.38)); F.add(fuse(tower));
    F.add(mesh(G.cyl(2.72, 2.72, .3, 64), gold, 0, 0, -.2, { r: [PI / 2, 0, 0] }), mesh(G.torus(2.72, .17, 64), gold, 0, 0, 0), mesh(G.cyl(2.6, 2.6, .1, 64), std(0xfffaf0, { rough: .5, rim: .2 }), 0, 0, 0, { r: [PI / 2, 0, 0], cast: false }));
    this.nums = Array.from({ length: 12 }, (_, i) => { const a = (i + 1) / 12 * TAU, m = mesh(new THREE.PlaneGeometry(.78, .78), new THREE.MeshBasicMaterial({ map: textTex(i + 1, '#e0287a', '#ffffff'), transparent: true, depthWrite: false }), sin(a) * 1.72, cos(a) * 1.72, .1, { cast: false, recv: false }); F.add(m); return m; });
    this.mins = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, m = mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: textTex(i * 5, '#0b84d8', '#ffffff'), transparent: true, depthWrite: false }), sin(a) * 2.3, cos(a) * 2.3, .1, { cast: false, recv: false }); F.add(m); return m; });
    const hand = (len, w, c) => { const g = group(mesh(G.shape(s => { s.moveTo(-w, -.35); s.lineTo(-w, len - .5); s.lineTo(-w * 2.6, len - .5); s.lineTo(0, len); s.lineTo(w * 2.6, len - .5); s.lineTo(w, len - .5); s.lineTo(w, -.35); s.closePath(); }, .1, .04).translate(0, len / 2 - .175, 0), std(c, { rough: .3, rim: .5, emissive: c, ei: .15 }))); F.add(g); return g; };
    this.big = hand(2.15, .085, BLUE); this.small = hand(1.32, .13, PINK); this.big.position.z = .24; this.small.position.z = .4; F.add(mesh(G.sphere(.2, 24), gold, 0, 0, .5)); this.bell = group(mesh(G.sphere(.5, 24), gold, 0, 0, 0, { s: [1, 1.1, 1] }), mesh(G.torus(.52, .1, 28), gold, 0, -.3, 0, { r: [PI / 2, 0, 0] })); this.bell.position.set(0, 6.6, -1); F.add(this.bell);
  }
  enter() { this.start('clock', 5); this.h = 12; this.m = 0; this.last = 0; this.busy = true; this.app.ui.say('Turn the hands!'); wait(1.1).then(() => this.live && this.next()); }
  next() {
    const q = this.q = makeClock(save.age, this.n, this.last); this.last = q.h; if (this.h === q.h) this.h = q.h % 12 + 1; if (save.age && this.m === q.m) this.m = q.m ? 0 : 20; if (!save.age) this.m = 0; this.ok = { h: false, m: save.age === 0 }; this.tries = 0; this.grab = null; this.busy = false; this.idle = 0; this.mins.forEach(m => { m.visible = save.age > 0; });
    this.app.ui.question({ text: `<span style="color:#e0287a">${q.h}</span>:<span style="color:#0b84d8">${String(q.m).padStart(2, '0')}</span>`, count: 0 }); speak(q.say);
  }
  angle(ray) { const p = this.face.worldToLocal(planeAt(ray, this.face.position.z + .3)); return { a: (Math.atan2(p.x, p.y) + TAU) % TAU, r: Math.hypot(p.x, p.y) }; }
  get ah() { return (this.h % 12 + this.m / 60) / 12 * TAU; } get am() { return this.m / 60 * TAU; }
  pointer(type, ray) {
    if (this.busy) return; const { a, r } = this.angle(ray), off = (x, y) => abs(Math.atan2(sin(x - y), cos(x - y)));
    if (type === 'down') { if (r > 3.4) return; const free = ['h', 'm'].filter(k => !this.ok[k]); if (!free.length) return; const d = { h: off(a, this.ah) + (r > 1.6 ? .5 : 0), m: off(a, this.am) + (r < 1.2 ? .3 : 0) }; this.grab = free.sort((x, y) => d[x] - d[y])[0]; this.moved = false; this.idle = 0; sfx('tap'); }
    if (!this.grab) return;
    if (type !== 'up') { if (this.grab === 'h') { const h = ((Math.round(a / TAU * 12 - this.m / 60) + 11) % 12 + 12) % 12 + 1; if (h !== this.h) { this.h = h; this.moved = true; sfx('tick'); } } else { const st = save.age === 1 ? 15 : 5, m = Math.round(a / TAU * 60 / st) * st % 60; if (m !== this.m) { this.m = m; this.moved = true; sfx('tick'); } } }
    if (type === 'up') { const k = this.grab, good = this[k] === this.q[k]; this.grab = null; if (good) this.set(k); else if (this.moved) { this.slips++; this.app.miss(); this.tries++; sfx('bad'); this.app.mango.play('no', .8); speak(this.q.say); } }
  }
  async set(k) { this.ok[k] = true; this.tries = 0; sfx('snap', 4); const h = k === 'h' ? this.small : this.big, c = this.face.position.clone(); tween(.4, t => h.scale.setScalar(1 + sin(t * PI) * .15)); this.app.fx.burst(c.add(V3(sin(k === 'h' ? this.ah : this.am) * 1.5, cos(k === 'h' ? this.ah : this.am) * 1.5, .6)), 16, { color: k === 'h' ? PINK : BLUE, v: 2.5, size: .35, life: .7, kind: 2, k: 2 }); if (this.ok.h && this.ok.m) { this.busy = true; await wait(.15); if (!this.live) return; sfx('bong'); tween(1.4, t => { this.bell.rotation.z = sin(t * 22) * .5 * (1 - t); }); speak(this.q.say); this.round(this.face.position.clone().setZ(1), 5); } }
  update(dt) {
    const { pt, H, W } = this.frame(.2), m = this.app.mango, t = this.t += dt, k = pt ? 1.05 : .98; this.face.position.set(pt ? 0 : W * .06, pt ? H * .03 : -.62, 0); this.face.scale.setScalar(k);
    const go = (o, a) => { const d = -a - o.rotation.z; o.rotation.z += Math.atan2(sin(d), cos(d)) * (1 - Math.exp(-16 * dt)); }; go(this.small, this.ah); go(this.big, this.am); this.idle += dt; if (this.idle > 9 && !this.busy) { this.idle = 0; speak(this.q.say); }
    const pulse = 1 + abs(sin(t * 5)) * .45, hint = !this.busy && this.tries > 1; this.nums.forEach((n, i) => n.scale.setScalar(hint && !this.ok.h && i + 1 === this.q.h ? pulse : 1)); this.mins.forEach((n, i) => n.scale.setScalar(hint && this.ok.h && !this.ok.m && i * 5 === this.q.m ? pulse : 1));
    m.root.scale.setScalar(pt ? .95 : .9); m.root.position.set(pt ? -W * .24 : -W * .33, pt ? -H * .4 : -H * .36, 2); m.root.rotation.y = .5; m.look.set(.5, .5, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .28 : W * .38, pt ? -H * .33 : -H * .12, 2), -.4); this.sun.follow(V3(0, 0, 0));
  }
}

/* ---------- Pizza Party: slices and fractions ---------- */
export class Pizza extends Mini {
  constructor(app) {
    super(app, { body: NIGHT('.98,.5,.42', '.5,.2,.5', '.12,.08,.32') }); this.crust = std(0xd98a3c, { rough: .7, rim: .5 }); this.cheese = std(0xffd257, { rough: .45, rim: .4, emissive: 0xffa000, ei: .1 }); this.pep = std(0xe23b3b, { rough: .4, rim: .4 }); this.leaf = std(0x3fae4a, { rough: .5 });
    this.pie = group(); this.scene.add(this.pie); this.pan = group(mesh(G.cyl(2.72, 2.5, .16, 56), std(0x5b4bb8, { rough: .35, rim: .8 }), 0, 0, -.35, { r: [PI / 2, 0, 0] }), mesh(G.torus(2.72, .1, 56), std(0xffb938, { metal: .7, rough: .25, env: 1.3 }), 0, 0, -.28)); this.scene.add(this.pan);
    const b = std(0x2b3a78, { rough: .5, rim: .8 }), w = std(0xffffff, { rough: .5 }), o = std(0xffa02e, { rough: .4 }), eye = std(0x10101f, { rough: .06 }), P = this.guest = group(); this.coat = b;
    P.add(mesh(G.sphere(.85, 64), b, 0, .95, 0, { s: [1, 1.15, .9] }), mesh(G.sphere(.7, 64), w, 0, .82, .18, { s: [.95, 1.12, .95] }), mesh(G.cone(.17, .36, 18), o, 0, 1.3, .92, { r: [PI / 2, 0, 0] })); for (const s of [-1, 1]) P.add(mesh(G.sphere(.17, 18), w, s * .27, 1.55, .66), mesh(G.sphere(.1, 14), eye, s * .25, 1.55, .78, { s: [1, 1.15, .6] }), mesh(G.sphere(.03, 8), glow(0xffffff, 1.4), s * .25 - .03, 1.6, .84), mesh(G.sphere(.28, 18), o, s * .36, .06, .22, { s: [1, .4, 1.5] }), mesh(G.sphere(.3, 18), b, s * .86, .95, 0, { s: [.4, 1.5, .8], r: [0, 0, s * .35] })); this.scene.add(P);
  }
  enter() { this.start('pizza', 5); this.items = []; this.app.ui.say('Pizza Party!'); wait(.9).then(() => this.live && this.next()); }
  clear() { this.items.forEach(i => drop(i.g)); this.items = []; }
  slice(n) {
    const a = PI / n, g = group(), r = 2.45, sec = (r0, h, bv) => { const s = new THREE.Shape(), pad = .035 / sin(Math.min(a, PI / 2)); s.moveTo(0, pad); if (n > 1) { for (let i = 0; i <= 20; i++) { const q = PI / 2 - a + .02 + (i / 20) * (a * 2 - .04); s.lineTo(cos(q) * r0, sin(q) * r0); } } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 2 }); };
    g.add(mesh(sec(r, .16, .03), this.crust, 0, 0, -.16)); g.add(mesh(sec(r * .86, .08, .03), this.cheese, 0, 0, .02)); const rr = seeded(n * 7); for (let i = 0; i < Math.max(2, 10 / n | 0) + 1; i++) { const d = .8 + (i * .47 % 1.1), q = PI / 2 + (i % 2 ? 1 : -1) * Math.max(0, a - .24 / d) * (.35 + rr() * .5) * (n > 6 ? .5 : 1); g.add(mesh(G.cyl(.2, .2, .07, 18), this.pep, cos(q) * d, sin(q) * d, .15, { r: [PI / 2, 0, 0] })); } return fuse(g);
  }
  next() {
    this.clear(); const q = this.q = makePizza(save.age, this.n), n = q.n; this.coat.color.set([0x2b3a78, 0x8a3fc0, 0x0f8a7a, 0xc23a6a, 0xb8641a][this.n % 5]); const geo = this.slice(n);
    for (let i = 0; i < n; i++) { const g = i ? geo.clone() : geo, a = -(i + .5) / n * TAU; g.rotation.z = a; this.pie.add(g); this.items.push({ g, a, on: false, k: 0, gone: 0 }); } this.pie.scale.setScalar(.01); sfx('whoosh'); tween(.6, t => this.pie.scale.setScalar(Math.max(.01, ease.back(t))), ease.lin); this.busy = false; this.idle = 0;
    this.ask(); speak(q.say);
  }
  pointer(type, ray) {
    if (type !== 'down' || this.busy) return; const p = planeAt(ray, .1).sub(this.pie.position).divideScalar(this.size || 1), r = Math.hypot(p.x, p.y); if (r > 3 || r < .1) return; const a = ((PI / 2 - Math.atan2(p.y, p.x)) % TAU + TAU) % TAU, s = this.items[Math.min(this.items.length - 1, a / TAU * this.items.length | 0)]; s.on = !s.on; this.idle = 0; const n = this.items.filter(i => i.on).length; sfx('pop', n); if (!this.q.p && s.on) speak(String(n)); this.app.ui.cta(n ? 'Give' : null, 0x18b56b, () => this.give());
  }
  ask(label) { const { q } = this; this.app.ui.question({ label, text: q.p ? `<span class="fr"><i>${q.p}</i><i>${q.q}</i></span>` : q.text, count: 0 }); }
  async give() {
    if (this.busy || !this.live) return; const n = this.items.filter(i => i.on).length, { app, q } = this;
    if (n !== q.need) { this.slips++; this.app.miss(); sfx('bad'); wiggle(this.guest, .15); app.mango.play('no', .9); speak(n > q.need ? 'Too many slices!' : 'Not enough slices!'); this.ask(n > q.need ? 'Too many!' : 'Not enough!'); if (q.p && this.slips > 1) this.show = 3; this.app.ui.cta('Give', 0x18b56b, () => this.give()); return; }
    this.busy = true; app.ui.cta(null); app.ui.say('Yummy!'); const to = this.guest.position.clone().add(V3(0, 1.2 * this.guest.scale.x, .8)); this.items.filter(i => i.on).forEach((s, j) => { s.gone = 1; const a = s.g.position.clone(), b = this.pie.worldToLocal(to.clone()); wait(j * .09).then(() => tween(.5, t => { s.g.position.lerpVectors(a, b, t); s.g.position.y += sin(t * PI) * .8; s.g.position.z += sin(t * PI); s.g.scale.setScalar(Math.max(.01, 1 - t * .85)); if (t === 1) { s.g.visible = false; sfx('pop', j); } })); });
    await wait(.35 + q.need * .09); if (!this.live) return; tween(.8, t => { this.jump = abs(sin(t * PI * 2)) * .5; }, ease.lin); this.round(to, 5);
  }
  update(dt) {
    const { pt, H, W } = this.frame(.2), m = this.app.mango, t = this.t += dt, k = this.size = pt ? 1.06 : .84; this.pie.position.set(0, pt ? H * .07 : -.32, 0); this.pan.position.copy(this.pie.position); this.pan.scale.setScalar(k); if (this.pie.scale.x > .99) this.pie.scale.setScalar(k);
    this.show = Math.max(0, (this.show || 0) - dt); this.items.forEach((s, i) => { if (s.gone) return; const h = this.show > 0 && this.q.q ? (i * this.q.q / this.q.n | 0) % 2 * .14 : 0; s.k = damp(s.k, s.on ? 1 : 0, 14, dt); s.g.position.set(-sin(s.a) * (s.k * .32 + h), cos(s.a) * (s.k * .32 + h), s.k * .5); s.g.scale.setScalar(1 + s.k * .04); });
    this.idle += dt; if (this.idle > 9 && !this.busy) { this.idle = 0; speak(this.q.say); }
    const gy = pt ? -H * .37 : -H * .36; this.guest.scale.setScalar(pt ? .95 : 1.05); this.guest.position.set(pt ? W * .26 : W * .34, gy + (this.jump || 0) + abs(sin(t * 2.2)) * .05, 1); this.guest.rotation.set(0, -.4, sin(t * 2) * .04); m.root.scale.setScalar(pt ? .85 : .95); m.root.position.set(pt ? -W * .28 : -W * .34, gy, 1); m.root.rotation.y = .45; m.look.set(.6, .3, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? -W * .05 : -W * .2, gy + 2.2, 0), 0); this.sun.follow(V3(0, 0, 0));
  }
}

/* ---------- Word Train: put the words in order ---------- */
export class Train extends Mini {
  constructor(app) {
    super(app, { body: NIGHT('.24,.62,.72', '.12,.3,.58', '.04,.08,.28') }); const red = std(0xff4d5e, { rough: .35, rim: .7 }), gold = std(0xffc02e, { metal: .6, rough: .25, env: 1.2 }), dark = this.dark = std(0x2a2560, { rough: .5, rim: .7 }), blue = std(0x2aa9ff, { rough: .35, rim: .7 });
    this.wheel = fuse(group(mesh(G.cyl(.3, .3, .16, 24), dark, 0, 0, 0, { r: [PI / 2, 0, 0] }), mesh(G.cyl(.12, .12, .2, 14), gold, 0, 0, .02, { r: [PI / 2, 0, 0] }), mesh(G.box(.5, .07, .19, .02), gold, 0, 0, .01))); this.train = group(); this.scene.add(this.train);
    const L = this.loco = group(fuse(group(mesh(G.cap(.52, .9), red, -.42, .72, 0, { r: [0, 0, PI / 2] }), mesh(G.box(1, 1.15, 1.1, .12), blue, .55, .85, 0), mesh(G.box(2.2, .24, 1.05, .08), dark, 0, .2, 0), mesh(G.cyl(.24, .15, .5, 20), gold, -.75, 1.4, 0), mesh(G.sphere(.17, 16), gold, -.15, 1.24, 0), mesh(G.cone(.42, .5, 4), gold, -1.3, .2, 0, { r: [0, 0, PI / 2] }), mesh(G.sphere(.16, 16), std(0xfff6c8, { emissive: 0xffe08a, ei: 1.5 }), -1.38, .8, 0)))); this.spin = []; for (const x of [-.75, 0, .7]) { const w = this.wheel.clone(); w.position.set(x, .12, .56); L.add(w); this.spin.push(w); } this.train.add(L);
    this.car = fuse(group(mesh(G.box(2.06, .5, 1, .1), std(0x8b5cff, { rough: .4, rim: .7 }), 0, .45, 0), mesh(G.box(2.12, .12, 1.06, .05), gold, 0, .7, 0), mesh(G.box(.4, .1, .2, .03), dark, -1.14, .25, 0))); const rail = group(mesh(G.box(80, .1, .12, .03), std(0xb9c4ff, { metal: .6, rough: .3 }), 0, -.22, .56), mesh(G.box(80, .1, .12, .03), std(0xb9c4ff, { metal: .6, rough: .3 }), 0, -.22, -.4)); for (let i = 0; i < 80; i++) rail.add(mesh(G.box(.34, .1, 1.5, .03), std(0x7a5a9a, { rough: .9 }), i - 40, -.32, .1)); 
    this.rail = fuse(rail); this.bank = mesh(G.box(80, .85, 3.4, .3), std(0x2f9a7a, { rough: .95, rim: .4 }), 0, 0, -.7); this.scene.add(this.rail, this.bank); this.tray = group(); this.scene.add(this.tray); this.cars = []; this.items = []; this.x = 20;
  }
  enter() { this.start('train', 4); this.set = shuffle(SENTENCES[save.age]).slice(0, 4); this.app.ui.say('Put the words in order!'); this.x = 20; wait(1.2).then(() => this.live && this.next()); }
  clear() { this.items.forEach(i => drop(i.g)); this.cars.forEach(c => this.train.remove(c)); this.cars = []; this.items = []; }
  title() { const { words } = this.q; this.app.ui.question({ text: `<span class="sent">${words.map((w, i) => i < this.i ? w : i === this.i ? '<b class="gap"></b>' : '<b class="gap dim"></b>').join(' ')}</span>`, count: 0 }); }
  next() {
    this.clear(); this.text = this.set[this.n]; const q = this.q = makeTrain(save.age, this.text); this.i = 0; this.bye = false; this.x = 14; q.words.forEach((_, i) => { const c = group(this.car.clone()); c.w = [-.6, .6].map(x => { const w = this.wheel.clone(); w.position.set(x, .12, .56); c.add(w); return w; }); c.position.x = 2.45 + i * 2.3; this.train.add(c); this.cars.push(c); });
    const col = [0xff5d8f, 0x2aa9ff, 0xffa62b, 0x2fbf71, 0x8b5cff]; this.items = q.mix.map((w, i) => { const g = wordTile(w, col[i % 5]); g.position.set(0, -14, .6); this.tray.add(g); return { g, w, i, in: true }; }); this.title(); this.busy = false; this.idle = 0; sfx('toot'); speak(this.text);
  }
  spot(i) { const { pt, W, H } = this.dims(), n = this.items.length, per = pt ? 3 : n > 5 ? 4 : n, r = i / per | 0, c = i % per, k = Math.min(per, n - r * per); return V3((c - (k - 1) / 2) * 2.12, (pt ? -H * .17 : n > 5 ? -H * .19 : -H * .25) - r * 1.12, .6); }
  pointer(type, ray) { if (type !== 'down' || this.busy) return; const it = near(ray, this.items.filter(o => o.in), 1.05); if (it) this.pick(it); else if (planeAt(ray, 0).y > this.train.position.y - .3) { this.idle = 0; speak(this.text); } }
  async pick(it) {
    const { words } = this.q; this.idle = 0; if (it.w !== words[this.i]) { this.slips++; this.app.miss(); this.tries = (this.tries || 0) + 1; sfx('bad'); this.app.mango.play('no', .7); wiggle(it.g); speak(it.w.toLowerCase()); return; }
    const car = this.cars[this.i], last = ++this.i === words.length; it.in = false; this.tries = 0; speak(it.w.toLowerCase()); sfx('snap', this.i); this.title(); if (last) this.busy = true; const a = it.g.position.clone(); car.attach(it.g); const p = it.g.position.clone(), b = V3(0, 1.18, .1); tween(.45, t => { it.g.position.lerpVectors(p, b, t); it.g.position.y += sin(t * PI) * .9; it.g.rotation.z = sin(t * PI) * .2; if (t === 1) this.app.fx.burst(it.g.getWorldPosition(V3()), 10, { color: 0xffd23f, v: 2.5, size: .3, life: .6, kind: 2, k: 2 }); }); void a;
    if (!last) return; await wait(.5); if (!this.live) return; speak(this.text); for (const c of this.cars) { tween(.4, t => { c.position.y = sin(t * PI) * .35; }, ease.lin); await wait(.11); if (!this.live) return; } for (let i = 0; i < 20 && talking(); i++) await wait(.1); if (!this.live) return; sfx('toot'); await wait(.1); this.bye = true; this.round(V3(0, 1.5, 1), 6);
  }
  update(dt) {
    const { pt, H, W } = this.frame(.2), m = this.app.mango, t = this.t += dt, n = this.cars.length, len = 2.4 + n * 2.3, y = pt ? H * .08 : H * .06; this.idle += dt; if (this.idle > 10 && !this.busy) { this.idle = 0; speak(this.text); }
    // keep the next empty carriage in view
    const fit = len + 1 < W, focus = 2.45 + Math.min(this.i ?? 0, n - 1) * 2.3, goal = this.bye ? -W / 2 - len - 6 : fit ? -len / 2 + 1.35 : Math.min(-W / 2 + 1.7, W * .16 - focus), x0 = this.x; if (this.bye) this.x -= dt * (3 + (this.v = Math.min(22, (this.v || 0) + dt * 26))); else { this.v = 0; this.x = damp(this.x, goal, 3.2, dt); } const dx = this.x - x0; this.train.position.set(this.x, y + abs(sin(this.x * 3)) * .03, 0); for (const w of [...this.spin, ...this.cars.flatMap(c => c.w)]) w.rotation.z -= dx / .3; this.rail.position.set(0, y, 0); this.bank.position.y = y - .78;
    if ((abs(dx) > dt * .8 ? 9 : 2) * dt > Math.random()) this.app.fx.emit(this.x - .75, y + 1.8, 0, { v: .25, vy: 1.3, color: 0xe8ecff, size: .5, life: 1.3, k: .35 });
    for (const o of this.items) if (o.in) { const p = this.spot(o.i); o.g.position.y = damp(o.g.position.y, p.y + sin(t * 2 + o.i) * .04, 7, dt); if (abs(o.g.position.x - p.x) > .2) o.g.position.x = p.x; const h = this.tries > 1 && o.w === this.q.words[this.i]; o.g.scale.setScalar(h ? 1.05 + abs(sin(t * 5)) * .12 : 1); }
    m.root.scale.setScalar(.56); m.root.position.set(this.x + .55, y + 1.42, 0); m.root.rotation.y = .15; m.look.set(.4, -.3, 0); m.update(dt); this.app.dragon.update(dt, V3(this.x - .2, y + 3, -.4), -.5); this.sun.follow(V3(0, 0, 0));
  }
}

/* ---------- Opposites: Mango acts out a word ---------- */
const PAL = { size: [0x8b5cff, 0x2a1a6e], high: [0x2aa9ff, 0x16306e], speed: [0x13a5b8, 0x123a6e], turn: [0xe0559a, 0x4a1a6e], dist: [0x3f7af0, 0x1a1a5e], noise: [0xff8a4a, 0x7a1f6e], heat: [[0xffb347, 0xe0432f], [0xbfeaff, 0x2f6fd0]], mood: [[0xffd76a, 0xff7ab8], [0x6f86b0, 0x2a3560]], sky: [[0xfff0b0, 0x4fb8ff], [0x4a3a9a, 0x090c34]], rain: [[0x6a86a8, 0x2f4568], [0xfff0c0, 0x5ac8ff]] };
export class Flip extends Mini {
  constructor(app) {
    super(app, { top: [.3, .4, .8], low: [.6, .5, .9] }); this.bu = { a: uni(C(0x8b5cff)), b: uni(C(0x2a1a6e)) }; this.scene.add(mesh(new THREE.PlaneGeometry(130, 90), shader('', `uniform vec3 a,b; void main(){ vec2 p=(vUv-.5)*vec2(130.,90.); float r=length(p-vec2(0.,2.)); vec3 c=mix(a,b,smoothstep(1.,15.,r)); gl_FragColor=vec4(c,1.); }`, this.bu), 0, 0, -16, { cast: false, recv: false }));
    this.stage = group(mesh(G.cyl(2.3, 2.5, .4, 52), std(0xffffff, { rough: .5, rim: .5 }), 0, -.2, 0), mesh(G.torus(2.32, .09, 52), std(0xffc02e, { metal: .6, rough: .3 }), 0, 0, 0, { r: [PI / 2, 0, 0] })); this.scene.add(this.stage);
    this.balls = group(...[[-.55, 0xff4d6d], [0, 0xffc62e], [.55, 0x2aa9ff]].map(([x, c]) => group(mesh(G.sphere(.5, 26), std(c, { rough: .15, rim: .9 }), x, 3.8 + (x ? 0 : .35), 0, { s: [1, 1.18, 1] }), mesh(G.cyl(.015, .015, 1.7, 6), std(0xffffff), x * .55, 2.6, 0, { r: [0, 0, -x * .4] })))); this.sunny = mesh(G.sphere(.9, 30), glow(0xffd24a, 1.5), 0, 0, -6, { cast: false, recv: false }); this.moon = mesh(G.sphere(.8, 30), std(0xf2f4ff, { emissive: 0xb8c8ff, ei: .7 }), 0, 0, -6, { cast: false }); this.scene.add(this.balls, this.sunny, this.moon);
    this.rings = [0, 1, 2].map(() => { const m = mesh(new THREE.RingGeometry(.9, 1, 48), glow(0xffffff, 1.2, { transparent: true, depthWrite: false }), 0, 0, 0, { cast: false, recv: false }); this.scene.add(m); return m; }); this.lines = Array.from({ length: 9 }, (_, i) => { const m = mesh(G.box(1.3, .06, .06, .02), glow(0xffffff, 1.1, { transparent: true, opacity: .75 }), 0, 0, 0, { cast: false, recv: false }); m.userData.i = i; this.scene.add(m); return m; });
    this.tray = group(); this.scene.add(this.tray); this.items = []; this.s = 0; this.act = 'size'; this.on = 0;
  }
  enter() { this.start('flip', 5); this.set = shuffle(OPPOSITES[save.age]).slice(0, 5); this.act = 'none'; this.s = this.k = 0; this.on = 0; this.app.ui.say('Find the opposite!'); wait(1).then(() => this.live && this.next()); }
  clear() { this.items.forEach(i => drop(i.g)); this.items = []; this.app.mango.mouth.rotation.z = 0; }
  async next() {
    this.clear(); const q = this.q = makeFlip(save.age, this.set[this.n]); this.act = q.act; this.k = this.s = q.side; this.on = 0; this.busy = false; this.idle = 0; const col = [0xff5d8f, 0x2aa9ff, 0xffa62b]; this.items = q.options.map((w, i) => { const g = wordTile(w, col[i], 2.05); g.position.set(0, -14, 1.5); this.tray.add(g); return { g, w, i, up: 0 }; });
    this.app.ui.question({ label: 'Opposite of', text: q.show, count: 0 }); speak(`What is the opposite of ${q.show}?`); const n = this.n;
    // read the choices aloud for children who cannot read yet
    if (save.age < 2) { await wait(1.4); for (let i = 0; i < 25 && talking(); i++) await wait(.1); for (const o of this.items) { if (!this.live || this.n !== n || this.busy || this.idle < 1) return; o.up = 1; speak(o.w); await wait(.9); } }
  }
  spot(i) { const { pt, H } = this.dims(), n = this.items.length; return pt && n > 2 ? V3((i % 2 ? 1 : -1) * (i === 2 ? 0 : 1.2), -H * .27 - (i / 2 | 0) * 1.2, 1.5) : V3((i - (n - 1) / 2) * (pt ? 2.4 : 2.6), -H * (pt ? .3 : .37), 1.5); }
  pointer(type, ray) { if (type !== 'down' || this.busy) return; const it = near(ray, this.items, 1.15); if (it) this.pick(it); }
  async pick(it) {
    this.idle = 0; if (it.w !== this.q.answer) { this.slips++; this.app.miss(); sfx('bad'); this.app.mango.play('no', .8); wiggle(it.g); speak(it.w); return; }
    this.busy = true; it.up = 2; sfx('snap', 3); speak(it.w); this.app.ui.question({ label: this.q.show, text: it.w, count: 0 }); await wait(.25); sfx('whoosh'); this.s = 1 - this.q.side; await wait(.95); if (this.live) this.round(V3(0, this.floor + 2, 2), 5);
  }
  update(dt) {
    const { pt, H, W } = this.frame(.2), { app, act } = this, m = app.mango, t = this.t += dt, k = this.k = damp(this.k, this.s, 5, dt), fy = this.floor = pt ? -H * .1 : -H * .22; this.on = damp(this.on, 1, 4, dt); this.idle += dt; if (this.idle > 10 && !this.busy) { this.idle = 1; speak(`What is the opposite of ${this.q.show}?`); }
    const is = (a, s) => act === a ? (s === undefined ? 1 : s ? k : 1 - k) * this.on : 0, up = is('high', 0), P = PAL[act] ?? PAL.size, pal = Array.isArray(P[0]) ? P : [P, P]; for (const [u, i] of [['a', 0], ['b', 1]]) this.bu[u].value.lerp(C(pal[0][i]).lerp(C(pal[1][i]), k), 1 - Math.exp(-5 * dt)); this.stage.position.set(0, fy, 0);
    let x = 0, y = fy, z = 0, s = pt ? 1.05 : .95, ry = 0, o = {}, mt = dt; m.look.set(0, 0, 0);
    if (act === 'size') s *= lerp(1.55, .4, k); if (act === 'high') y += up * (pt ? 1.9 : 1.35) + sin(t * 2) * .1 * up; if (act === 'speed') { ry = 1.1; o = { speed: 6 }; mt = dt * lerp(1.5, .28, k); } if (act === 'turn') ry = k * PI; if (act === 'dist') { z = lerp(3.4, -12, k); y = lerp(fy + .3, fy + .8, k); s *= lerp(1.15, .9, k); }
    if (is('heat', 1) > .5) x = sin(t * 60) * .025; if (is('mood', 1) > .5) { m.look.set(0, -1, 0); if (Math.random() < dt * 9) app.fx.emit((Math.random() < .5 ? -.32 : .32) * s, fy + 1.15 * s, .9 * s, { v: .1, vy: .2, g: -5, color: 0x7fd4ff, size: .22, life: .8, k: 1.3 }); } if ((is('mood', 0) > .7 || is('noise', 0) > .7) && m.poseT <= 0) m.play(act === 'mood' ? 'yay' : 'wave', 1.2);
    m.mouth.rotation.z = is('mood', 1) > .5 ? PI : 0; m.root.scale.setScalar(s); m.root.position.set(x, y, z); m.root.rotation.y = act === 'turn' ? ry : damp(m.root.rotation.y, ry, 8, dt); m.update(mt, o); this.stage.visible = act !== 'dist';
    this.balls.visible = up > .02; this.balls.position.set(0, y - .5, -.2); this.balls.scale.setScalar(Math.max(.01, up) * s); const sx = pt ? W * .27 : W * .24, sy = pt ? H * .17 : H * .16, hot = Math.max(is('heat', 0), is('sky', 0), is('rain', 1)); this.sunny.position.set(sx, sy, -5); this.sunny.scale.setScalar(Math.max(.01, hot * (1.1 + sin(t * 3) * .04))); this.moon.position.set(-sx, sy, -5); this.moon.scale.setScalar(Math.max(.01, is('sky', 1)));
    const spray = (r, f) => { if (Math.random() < dt * r) f(); }; if (is('heat', 1) > .3) spray(40, () => app.fx.emit(rnd(-W / 2, W / 2), H * .4, rnd(-3, 2), { v: .3, vy: -1.6, color: 0xffffff, size: .2, life: 3.2, drag: .1, k: 1.2 })); if (is('rain', 0) > .3) spray(70, () => app.fx.emit(rnd(-W / 2, W / 2), H * .4, rnd(-2, 2), { v: .1, vy: -7, color: 0x8fd8ff, size: .2, life: 1.3, drag: 0, k: 1.1 })); if (is('heat', 0) > .3) spray(12, () => app.fx.emit(rnd(-2, 2), fy, rnd(-1, 1), { v: .2, vy: 1.4, color: 0xffb347, size: .28, life: 1.4, k: 1.2 })); if (is('sky', 1) > .3) spray(14, () => app.fx.emit(rnd(-W / 2, W / 2), rnd(-1, H * .35), -4, { v: 0, color: 0xffffff, size: .3, life: 1.2, kind: 2, k: 1.4 }));
    const loud = is('noise', 0); this.rings.forEach((r, i) => { const q = (t * .9 + i / 3) % 1; r.visible = loud > .1; r.position.set(0, fy + 1.1 * s, .9 * s); r.scale.setScalar(.4 + q * 3.4); r.material.opacity = (1 - q) * loud * .8; }); const run = is('speed'); this.lines.forEach(l => { const i = l.userData.i, v = lerp(16, 1.6, k); l.visible = run > .1; l.userData.x = ((l.userData.x ?? i * 1.7) - dt * v); if (l.userData.x < -W / 2 - 1) l.userData.x += W + 2; l.position.set(l.userData.x, fy + .3 + (i * 37 % 9) * .38, -1.6); l.scale.x = lerp(1.6, .35, k); });
    for (const q of this.items) { const p = this.spot(q.i); q.g.position.y = damp(q.g.position.y, p.y, 7, dt); if (abs(q.g.position.x - p.x) > .3) q.g.position.x = p.x; q.up = q.up > 1 ? q.up : Math.max(0, q.up - dt * 1.3); q.g.scale.setScalar(damp(q.g.scale.x, this.busy && q.up < 2 ? .01 : q.up > .2 ? 1.16 : 1, 10, dt)); }
    app.dragon.update(dt, V3(pt ? W * .36 : W * .34, fy + 1.1, -1), -.5); this.sun.follow(V3(0, 0, 0));
  }
  exit() { super.exit(); this.app.mango.mouth.rotation.z = 0; }
}

/* ---------- Singing Mushrooms: listen, then play it back ---------- */
export class Tune extends Mini {
  constructor(app) {
    super(app, { body: NIGHT('.1,.42,.5', '.16,.14,.5', '.04,.03,.2') }); const pts = [[0, 1.02], [.3, .99], [.65, .84], [.98, .52], [1.14, .14], [1.05, -.06], [.5, .06], [0, .1]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), cap = new THREE.LatheGeometry(pts, 40), stem = std(0xe6ddff, { rough: .7, rim: .5 }), white = std(0xffffff, { rough: .3, emissive: 0xffffff, ei: .25 }), eye = std(0x17102c, { rough: .1 });
    this.rock = std(0x2f8f9a, { rough: .9, flat: 1, rim: .6 }); this.cols = [0xff4f8b, 0xffb020, 0x35d07a, 0x25b4ff, 0xa66bff]; this.caps = this.cols.map((c, i) => {
      const m = std(c, { rough: .35, rim: .9, emissive: c, ei: .2 }), top = group(mesh(cap, m)), mouth = mesh(G.sphere(.13, 16), eye, 0, .5, .44, { s: [1, .35, .5] }), isle = mesh(G.cyl(1, .35, .7, 9), this.rock, 0, -.34, 0); for (let j = 0; j < 7; j++) { const a = j * 2.4 + .6, e = .35 + (j % 3) * .33; top.add(mesh(G.sphere(.14, 12), white, cos(a) * sin(e) * 1.08, cos(e) * .98 + .02, sin(a) * sin(e) * 1.08, { cast: false, s: [1, .7, 1] })); } top.position.y = 1.05;
      const g = group(mesh(G.cyl(.36, .52, 1.25, 26), stem, 0, .62, 0), top, mouth, mesh(G.sphere(.075, 12), eye, -.17, .74, .4), mesh(G.sphere(.075, 12), eye, .17, .74, .4), isle); this.scene.add(g); return { g, m, top, mouth, i, lit: 0, sq: 0 };
    });
    this.hill = mesh(G.sphere(20, 60), std(0x145a86, { rough: 1, rim: .3, env: .15 }), 0, -24, -7, { cast: false }); this.scene.add(this.hill);
  }
  enter() { this.start('tune', 5); this.tune = makeTune(save.age); this.num = TUNES[save.age].keys; this.caps.forEach((c, i) => { c.g.visible = i < this.num; }); this.app.ui.say('Listen to the mushrooms!'); wait(1.4).then(() => this.live && this.next()); }
  sing(c, k = 1) { c.lit = 1; c.sq = 1; sfx('sing', c.i); const p = c.g.position; for (let i = 0; i < 9 * k; i++) this.app.fx.emit(p.x + rnd(-.5, .5), p.y + 1.9 * c.g.scale.x, p.z + .3, { v: 1, vy: 2, color: this.cols[c.i], size: .35, life: .9, kind: 2, k: 2 }); }
  next() { this.len = TUNES[save.age].len[this.n]; this.play(); }
  async play() { this.busy = true; this.at = 0; this.idle = 0; const id = this.id = {}, ok = () => this.live && this.id === id; await wait(.35); for (const n of this.tune.slice(0, this.len)) { if (!ok()) return; this.sing(this.caps[n]); await wait([.62, .5, .4][save.age]); } if (!ok()) return; await wait(.15); if (!ok()) return; this.app.ui.say('Your turn!'); this.busy = false; }
  pointer(type, ray) { if (type !== 'down' || this.busy) return; let c = null, bd = 1.35; for (const q of this.caps) if (q.g.visible) { const d = ray.distanceToPoint(q.g.position.clone().add(V3(0, 1.1 * q.g.scale.x, 0))); if (d < bd) { bd = d; c = q; } } if (c) this.tap(c); }
  async tap(c) {
    this.idle = 0; if (c.i !== this.tune[this.at]) { this.busy = true; this.slips++; this.app.miss(); c.sq = 1; sfx('bad'); this.app.mango.play('no', .9); await wait(.45); if (!this.live) return; this.app.ui.say('Listen again!'); await wait(.8); if (this.live) this.play(); return; }
    this.sing(c, 2); this.app.mango.bump(-6); if (++this.at < this.len) return; this.busy = true; await wait(.4); if (this.live) this.round(V3(0, 1.5, 2), 5);
  }
  update(dt) {
    const { pt, H, W } = this.frame(.4), m = this.app.mango, t = this.t += dt, n = this.num, k = pt ? .92 : Math.min(1.12, W * .62 / n / 2.36); this.idle += dt; if (this.idle > 9 && !this.busy) this.play();
    for (const c of this.caps) { const i = c.i, top = pt && n > 3 ? 2 : 0, row = i < top ? 0 : 1, cnt = row ? n - top : top, j = row ? i - top : i, x = (j - (cnt - 1) / 2) * (pt ? 2.2 : Math.min(2.7, W * .62 / n)) + (pt ? 0 : W * .1); c.lit = Math.max(0, c.lit - dt * 1.9); c.sq = Math.max(0, c.sq - dt * 2.6); const q = sin(c.sq * PI * 2) * .16 * c.sq, y = (pt ? (row ? -H * .13 : H * .075) : -H * .24 + (abs(j - (cnt - 1) / 2) * -.12)); c.g.position.set(x, y, row ? .8 : -.6); c.g.scale.set(k * (1 + q), k * (1 - q + c.lit * .08), k * (1 + q)); c.m.emissiveIntensity = .16 + c.lit * 1.5; c.mouth.scale.y = .35 + c.lit * 1.3; c.g.rotation.z = sin(t * 1.5 + i) * .03; }
    m.root.scale.setScalar(pt ? .95 : 1); m.root.position.set(pt ? -W * .2 : -W * .36, pt ? -H * .39 : -H * .33, 1.6); m.root.rotation.y = pt ? .15 : .5; m.look.set(pt ? .2 : .7, .7, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .25 : -W * .2, pt ? -H * .32 : H * .02, 1), -.2); this.sun.follow(V3(0, 0, 0));
  }
}
