// Toy Builder (shapes): drag the pieces into the outline and the toy comes alive.
import { THREE, V3, C, U, uni, std, glow, mesh, group, G, sky, envFrom, lights, lerp, damp, clamp, smooth, sin, cos, abs, PI, TAU, rnd, wait, tween, ease } from './kit.js';
import { pickToys, outline, pieceKey, shuffle } from './logic.js';
import { save, store } from './save.js';
import { sfx, speak } from './audio.js';
export const COL = [0xff5d8f, 0xff5340, 0xffc421, 0xff8a2b, 0x2aa9ff, 0x6a5cff, 0x2fbf71];
const shapeOf = p => { const s = new THREE.Shape(); outline(p[0], p[1], p[2]).forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](p[7] ? -x : x, y)); s.closePath(); return s; };

export class Build {
  constructor(app) {
    this.app = app; const s = this.scene = new THREE.Scene();
    const dome = sky(`c=mix(vec3(1.,.72,.36),vec3(1.,.93,.78),smoothstep(-.5,.6,d.y));`); s.environment = envFrom(app.engine.renderer, dome); s.environmentIntensity = .55;
    this.sun = lights(s, { sun: 0xfff1dc, k: 2.5, sky: 0xffffff, ground: 0xffc98a, h: 1.25, dir: V3(-5, 9, 13), size: 11, low: app.engine.low });
    // a plain wall keeps every eye on the toy
    s.add(mesh(new THREE.PlaneGeometry(80, 60), std(0x7fd3d0, { rough: 1, rim: 0, env: .3 }), 0, 0, -.9, { cast: false }));
    this.wood = std(0xffffff, { rough: .55, rim: .2 }); this.frame = std(0xffb23e, { rough: .4, rim: .4 });
    this.stage = group(mesh(G.box(6.3, 6.3, .5, .24), this.frame, 0, 0, -.32), mesh(G.box(5.8, 5.8, .3, .13), this.wood, 0, 0, -.16)); s.add(this.stage);
    this.slotG = group(); this.toy = group(); this.stage.add(this.slotG, this.toy); this.loose = group(); s.add(this.loose);
    this.ghost = null; this.items = []; this.slots = [];
  }
  dims() { const pt = this.app.engine.portrait, asp = this.app.engine.camera.aspect, T = 2 * Math.tan(17.5 * PI / 180), H = pt ? 6.7 / asp : 8.4; return { pt, H, W: H * asp, d: H / T }; }
  enter() {
    const { app } = this; this.scene.add(app.mango.root, app.fx.points); this.scene.add(app.dragon.root); app.engine.fx.tilt = 0; app.engine.fx.bloom = .45; this.toys = pickToys(save.age); this.i = -1; this.t = 0; this.fails = 0; app.ui.question(null); app.ui.progress(0, 3); this.next(); app.ui.say('Drag the shapes to build a toy!');
  }
  clear() { this.slotG.clear(); this.toy.clear(); this.loose.clear(); this.toy.position.set(0, 0, 0); this.toy.rotation.set(0, 0, 0); this.toy.scale.setScalar(1); this.held = null; this.dropGhost(); }
  next() {
    this.clear(); this.i++; const t = this.def = this.toys[this.i], age = save.age; this.busy = false; this.idle = 0; this.placed = 0; this.shown = false; this.t0 = this.t;
    // Younger players see each hole in its own colour. The oldest see only the whole outline.
    this.slots = t.p.map(p => { const c = C(COL[p[5]]).lerp(C(0xffffff), .62), g = group(), sh = shapeOf(p), m = new THREE.MeshBasicMaterial({ color: age === 0 ? c : C(0xb9c7dd), fog: false }); g.add(new THREE.Mesh(new THREE.ShapeGeometry(sh), m));
      if (age < 2) { const pts = sh.getPoints().map(q => V3(q.x, q.y, .012)); g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: age === 0 ? C(COL[p[5]]) : C(0x7f90b0) }))); }
      g.position.set(p[3], p[4], .004); g.rotation.z = (p[6] || 0) * PI / 2; this.slotG.add(g); return { p, g, m, base: m.color.clone(), key: pieceKey(p), full: false }; });
    this.items = shuffle(t.p.map((p, i) => i)).map((pi, n) => { const p = t.p[pi], b = .07, geo = new THREE.ExtrudeGeometry(shapeOf(p), { depth: .26, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 5 }), m = mesh(geo, std(COL[p[5]], { rough: .28, rim: .35, env: .9 })); m.rotation.z = (p[6] || 0) * PI / 2; const g = group(m), q = p[6] % 2 ? [p[2], p[1]] : [p[1], p[2]]; g.position.set(0, -14 - n, .3); this.loose.add(g); return { g, p, n, key: pieceKey(p), w: q[0], h: q[1], state: 'tray', wig: 0 }; });
    sfx('whoosh');
  }
  home(it) { // where a piece waits
    const { pt, W, H } = this.dims(), n = this.items.length, per = pt ? (n > 6 ? 4 : n > 4 ? 3 : Math.min(n, 3)) : 2, rows = Math.ceil(n / per), row = it.n / per | 0, inRow = Math.min(per, n - row * per), c = it.n % per;
    const area = pt ? { x: 0, y: this.boardAt.y - 3.3 * this.boardAt.k, w: W * .96, h: 0 } : { x: this.boardAt.x + 3.4 + (W / 2 - this.boardAt.x - 3.6) / 2, y: H * .36, w: Math.min(W / 2 - this.boardAt.x - 3.9, 4.4), h: H * .82 };
    if (pt) area.h = area.y + H / 2 - .7; const cw = area.w / per, ch = area.h / Math.max(rows, 2), k = Math.min(.8, cw * .8 / it.w, ch * .84 / it.h);
    return { x: area.x + (c - (inRow - 1) / 2) * cw, y: area.y - (row + .5) * ch, k };
  }
  at(ray) { const t = (.8 - ray.origin.z) / ray.direction.z; return ray.origin.clone().addScaledVector(ray.direction, t); }
  pointer(type, ray) {
    if (this.busy) return; const q = this.at(ray);
    if (type === 'down') { let best = null, bd = 1.15; for (const it of this.items) if (it.state === 'tray') { const d = q.distanceTo(it.g.position.clone().setZ(.8)); if (d < bd) { bd = d; best = it; } } if (best) { this.held = best; best.state = 'held'; this.idle = 0; this.dropGhost(); sfx('tap'); this.drag = q; } }
    if (!this.held) return; if (type !== 'up') { this.drag = q; return; }
    const it = this.held, s = this.near(it); this.held = null; if (s) this.fit(it, s); else { it.state = 'tray'; const b = this.boardAt; if (abs(it.g.position.x - b.x) < 2.8 && abs(it.g.position.y - b.y) < 2.8) { this.fails++; app.miss(); it.wig = 1; sfx('step'); } }
  }
  near(it) { const b = this.boardAt; let best = null, bd = save.age === 2 ? .75 : 1; for (const s of this.slots) if (!s.full && s.key === it.key) { const d = Math.hypot(it.g.position.x - b.x - s.p[3] * b.k, it.g.position.y - b.y - s.p[4] * b.k); if (d < bd * b.k) { bd = d / b.k; best = s; } } return best; }
  async fit(it, s) {
    const { app } = this; s.full = true; it.state = 'set'; sfx('snap', this.placed++); this.loose.remove(it.g); this.toy.add(it.g); const b = this.boardAt, a = it.g.position.clone().sub(V3(b.x, b.y, 0)).divideScalar(b.k); it.g.scale.setScalar(1.08); app.mango.bump(-6); app.shake(.1); app.earn(1, null); const last = this.placed === this.items.length; if (last) this.busy = true;
    await tween(.2, t => { it.g.position.set(lerp(a.x, s.p[3], t), lerp(a.y, s.p[4], t), lerp(.8, .07, t)); it.g.scale.setScalar(lerp(1.08, 1, t)); }); app.fx.burst(V3(b.x + s.p[3] * b.k, b.y + s.p[4] * b.k, .6), 10, { color: COL[it.p[5]], v: 2.4, size: .3, life: .5, kind: 2, k: 1.4 }); if (last) this.finish();
  }
  // The finished toy gets eyes and jumps for joy.
  async finish() {
    const { app } = this, [ex, ey, gap] = this.def.eyes, st = save.stats.build; st[0]++; st[1]++; store(); this.slotG.visible = false; const r = gap * .8, white = std(0xffffff, { rough: .1 }), dark = std(0x1a0f1f, { rough: .06 }), eyes = group(...[-1, 1].map(s => group(mesh(G.sphere(r, 20), white, 0, 0, 0, { s: [1, 1.1, .45] }), mesh(G.sphere(r * .58, 16), dark, 0, 0, r * .3, { s: [1, 1.1, .5] }), mesh(G.sphere(r * .17, 8), glow(0xffffff, 1.3), -r * .18, r * .24, r * .58)))); eyes.children.forEach((e, i) => { e.position.x = (i ? 1 : -1) * gap; }); eyes.position.set(ex, ey, .44); this.toy.add(eyes);
    await tween(.35, t => eyes.scale.setScalar(Math.max(.01, ease.back(t)))); sfx('win'); app.mango.play('yay', 1.4); const n = this.def.name; app.ui.say(`You built ${/^[aeiou]/.test(n) ? 'an' : 'a'} ${n}!`); app.hit(V3(this.boardAt.x, this.boardAt.y, 1), 4 + save.age, this.t - this.t0 < 5 + this.items.length * 2.2); app.fx.confetti(V3(this.boardAt.x, this.boardAt.y + 1, 1.2), 70); app.ui.progress(this.i + 1, 3);
    await tween(1.25, t => { const h = abs(sin(t * PI * 3)) * (1 - t * .5); this.toy.position.set(0, h * .5, .5 * smooth(0, .2, t) * (1 - smooth(.85, 1, t))); this.toy.rotation.set(0, sin(t * PI * 2) * .45, sin(t * PI * 6) * .07); this.toy.scale.set(1 - h * .05, 1 + h * .08, 1); }, ease.lin); await wait(.15);
    this.slotG.visible = true; if (app.world !== this) return; if (this.i < 2) this.next(); else app.win('build', 3);
  }
  dropGhost() { if (this.ghost) { this.scene.remove(this.ghost.o); this.ghost = null; } }
  // Shows the idea without words: a see-through copy slides from the tray into its hole.
  demo() { const it = this.items.find(i => i.state === 'tray'), s = it && this.slots.find(q => !q.full && q.key === it.key); if (!s) return; const o = it.g.clone(true); o.traverse(m => { if (m.isMesh) { m.material = new THREE.MeshBasicMaterial({ color: COL[it.p[5]], transparent: true, opacity: .5 }); m.castShadow = false; } }); this.scene.add(o); this.ghost = { o, it, s, t: 0 }; }
  update(dt) {
    const { app } = this, m = app.mango, cam = app.engine.camera, t = this.t += dt, { pt, W, H, d } = this.dims(); if (cam.fov !== 35) { cam.fov = 35; cam.updateProjectionMatrix(); } cam.position.set(0, .6, d); cam.lookAt(0, 0, 0);
    const k = pt ? Math.min(1, H * .5 / 6.3) : 1, b = this.boardAt = { k, x: pt ? 0 : -Math.min(.5, W * .04), y: pt ? H * .5 - 6.3 * k * .5 - (H * .165) : -.15 }; this.stage.position.set(b.x, b.y, 0); this.stage.scale.setScalar(k);
    this.idle = this.held || this.busy ? 0 : this.idle + dt; if (this.idle > (this.placed || this.i ? 7 : 2.4) && !this.ghost) { this.demo(); this.idle = 0; }
    const near = this.held && this.near(this.held);
    for (const it of this.items) { if (it.state === 'set') continue; const g = it.g; if (it.state === 'held') { const p = this.drag; g.position.lerp(V3(p.x, p.y + (pt ? .75 : .35), .8), 1 - Math.exp(-24 * dt)); g.scale.setScalar(damp(g.scale.x, k * 1.05, 16, dt)); g.rotation.z = damp(g.rotation.z, clamp((g.position.x - p.x) * .3, -.25, .25), 10, dt); } else { const h = this.home(it); it.wig = Math.max(0, it.wig - dt * 1.8); g.position.lerp(V3(h.x + sin(it.wig * 26) * it.wig * .15, h.y, .1), 1 - Math.exp(-9 * dt)); g.scale.setScalar(damp(g.scale.x, h.k, 9, dt)); g.rotation.z = damp(g.rotation.z, 0, 8, dt); } }
    for (const s of this.slots) s.m.color.copy(s.base).lerp(C(0xffffff), s === near ? .55 + sin(t * 10) * .25 : 0);
    if (this.ghost) { const G0 = this.ghost; G0.t += dt / 1.7; const h = this.home(G0.it), q = ease.io(clamp(G0.t * 1.25)); G0.o.position.set(lerp(h.x, b.x + G0.s.p[3] * k, q), lerp(h.y, b.y + G0.s.p[4] * k, q), .9); G0.o.scale.setScalar(lerp(h.k, k, q)); if (G0.t >= 1.15) this.dropGhost(); }
    const mk = pt ? .5 : .95; m.root.scale.setScalar(mk); if (pt) m.root.position.set(-1.9, b.y + 3.12 * k, -.3); else m.root.position.set((b.x - 3.15 - W / 2) / 2, -H * .36, .3); m.root.rotation.y = damp(m.root.rotation.y, pt ? .1 : .45, 5, dt); const lk = this.held ? this.held.g.position : V3(b.x, b.y, 0); m.look.set(clamp((lk.x - m.root.position.x) * .25, -1, 1), clamp((lk.y - m.root.position.y - 1) * .25, -1, 1), 0); m.update(dt, {}); U.hero.value.set(0, -99, 0);
    { app.dragon.root.scale.setScalar(pt ? .7 : 1); app.dragon.update(dt, pt ? V3(1.9, b.y + 3.6 * k, 0) : V3(m.root.position.x, H * .14, .4), 0); } this.sun.follow(V3(0, 0, 0));
  }
  exit() { this.app.mango.look.set(0, 0, 0); this.app.mango.root.scale.setScalar(1); this.app.dragon.root.scale.setScalar(1); this.clear(); }
}
