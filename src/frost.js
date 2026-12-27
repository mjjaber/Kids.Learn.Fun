// The games of Frost Peaks: Snow Slalom, Snowball Fight, Ice Slide and Code Breaker.
import { THREE, V3, U, uni, std, glow, mesh, group, G, shader, lerp, damp, clamp, sin, cos, abs, PI, TAU, rnd, wait, tween, ease, fuse, seeded, coinGeo, coinMat, wordTile, drop } from './kit.js';
import { makeSlalom, makeHunt, makeSlide, solveSlide, slide, ICE, DIRS, makeCode, checkCode, CODE } from './logic2.js';
import { Mini, Rush } from './minis.js';
import { makePines, makeSnowman } from './lands.js';
import { save, store } from './save.js';
import { sfx } from './audio.js';

const SKY = `float y=d.y; c=mix(vec3(.86,.93,1.),vec3(.3,.62,.95),smoothstep(-.05,.55,y)); c=mix(c,vec3(1.,.74,.82),.5*exp(-abs(y-.04)*9.)); float n=fbm(d.xz/(abs(y)+.25)*1.3+uTime*.02); c=mix(c,vec3(1.),smoothstep(.5,.85,n)*.55*smoothstep(0.,.2,y));`;
export const planeAt = (ray, z) => ray.origin.clone().addScaledVector(ray.direction, (z - ray.origin.z) / ray.direction.z);
export const floorAt = (ray, y = 0) => ray.origin.clone().addScaledVector(ray.direction, (y - ray.origin.y) / ray.direction.y);
const snowfall = (fx, w, h, dt, z = 0) => { if (Math.random() < dt * 14) fx.emit(rnd(-w, w), h, z + rnd(-3, 3), { v: .3, vy: -2.2, vx: .5, color: 0xffffff, size: .2, life: 4, drag: .05, k: .9 }); };

/* ---------- Snow Slalom ---------- */
export class Board extends Mini {
  constructor(app) {
    super(app, { body: SKY, size: 14, sun: V3(-6, 12, 8) }); const s = this.scene; s.fog = new THREE.Fog(0xe3eeff, 34, 92); this.off = uni(0);
    s.add(mesh(new THREE.PlaneGeometry(130, 190).rotateX(-PI / 2), shader('', `uniform float off; void main(){ vec2 q=vec2(vW.x,vW.z-off); float n=fbm(q*.35),m=vn(q*vec2(5.,.7)); vec3 c=mix(vec3(.66,.8,1.),vec3(1.),smoothstep(.2,.7,n)); c-=vec3(.1,.07,.02)*smoothstep(.62,.8,m)*smoothstep(5.,3.,abs(vW.x)); vec2 g=floor(q*7.); c+=step(.985,hash(g))*(.5+.5*sin(uTime*5.+g.x*9.))*.6; float z=length(vW-cameraPosition); c=mix(c,vec3(.89,.94,1.),smoothstep(34.,88.,z)); gl_FragColor=vec4(c,1.); }`, { off: this.off }), 0, 0, -40, { cast: false, recv: false }));
    const r = seeded(4); this.woods = [0, 1, 2].map(i => { const l = []; for (let k = 0; k < 13; k++) { const side = k % 2 ? 1 : -1; l.push([side * (6.4 + r() * 9), 0, -k * 3.5 - r() * 2, 1.1 + r() * .9]); } const g = makePines(l); g.position.z = -i * 46; s.add(g); return g; });
    this.deck = fuse(group(mesh(G.box(.75, .1, 2.7, .05), std(0xff3f78, { rough: .25, rim: .8 }), 0, .1, 0), mesh(G.box(.4, .04, 2, .02), std(0xffd23f, { rough: .3 }), 0, .17, 0), mesh(G.box(.7, .1, .5, .05), std(0xff3f78, { rough: .25 }), 0, .2, 1.4, { r: [-.5, 0, 0] }))); s.add(this.deck);
    this.shade = mesh(new THREE.CircleGeometry(.95, 28).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a5a9a, transparent: true, opacity: .3, depthWrite: false }), 0, .03, 0, { cast: false, recv: false }); s.add(this.shade); this.pole = std(0xff4f6e, { rough: .4 }); this.things = [];
  }
  enter() { U.hero.value.set(999, 0, 0); this.start('board', 12); this.rows = makeSlalom(save.age); this.gates = []; this.x = this.tx = 0; this.y = this.vy = 0; this.speed = 9; this.spin = 0; this.go = 0; this.far = -52; this.next = 0; this.busy = false; this.app.engine.fx.speed = .12; for (let i = 0; i < 3; i++) this.add(); this.ask(); this.app.ui.say('Drag to steer! Ride through the right gate!'); }
  clear() { this.gates?.forEach(g => g.signs.forEach(drop)); this.gates = []; this.things.forEach(o => this.scene.remove(o.g)); this.things = []; this.app.engine.fx.speed = 0; }
  get lane() { return this.app.engine.portrait ? 2 : 2.7; }
  add() {
    const q = this.rows[this.next]; if (!q) return; const L = this.lane, z = this.far, i = this.next++;
    const signs = q.opts.map((o, k) => { const w = L * .88, g = wordTile(o, [0xff5d8f, 0x2aa9ff, 0xffa62b][k], w); g.children.forEach(m => { m.position.y += 2.35; }); for (const s of [-1, 1]) g.add(mesh(G.cyl(.07, .07, 2.7, 10), this.pole.clone(), s * w * .47, 1.35, -.05)); g.position.set((k - 1) * L, 0, z); this.scene.add(g); return g; }); this.gates.push({ q, z, signs, done: false });
    if (i < 11) { const free = [-1, 0, 1], o = free.splice(Math.random() * 3 | 0, 1)[0], c = free[Math.random() * 2 | 0]; const b = makeSnowman(.75); b.position.set(o * L, 0, z - 20); this.scene.add(b); this.things.push({ g: b, x: o * L, bad: true }); for (let k = 0; k < 4; k++) { const m = mesh(coinGeo(), coinMat(), c * L, 1, z - 15 - k * 2.6); this.scene.add(m); this.things.push({ g: m, x: c * L }); } }
    this.far -= 40;
  }
  ask() { const g = this.gates.find(g => !g.done); if (g && this.shown !== g.q.rule || this.n === 0) { this.shown = g.q.rule; this.app.ui.question({ label: 'Ride through', text: g.q.rule, count: 0 }); } }
  pointer(type, ray) { if (type === 'up') return; this.tx = clamp(floorAt(ray, .4).x, -this.lane * 1.25, this.lane * 1.25); }
  onkey(k) { const L = this.lane; if (k === 'ArrowLeft' || k === 'a') this.tx = clamp((Math.round(this.x / L) - 1) * L, -L, L); if (k === 'ArrowRight' || k === 'd') this.tx = clamp((Math.round(this.x / L) + 1) * L, -L, L); }
  cross(g) {
    g.done = true; const { app } = this, L = this.lane, k = clamp(Math.round(this.x / L), -1, 1) + 1, ok = g.q.opts[k] === g.q.right, st = save.stats.board; this.n++; st[1]++; app.ui.progress(this.n, 12); const at = V3(this.x, 2.2, 0);
    if (ok) { st[0]++; app.hit(at, 3, true); sfx('jump'); this.vy = 8.5; this.spin = TAU; this.boost = 1; app.fx.burst(at, 34, { colors: [0xffffff, 0x8fe0ff, 0xffd23f], v: 6, size: .5, life: .8, kind: 2, k: 1.8 }); }
    else { this.miss++; app.miss(); sfx('bad'); app.shake(.2); this.speed = 4; app.mango.play('no', .9); app.fx.burst(at.setY(.6), 40, { color: 0xffffff, v: 5, size: .5, life: .7, k: 1 }); const i = g.q.opts.indexOf(g.q.right); app.ui.pop('', g.q.right); g.signs[i].scale.setScalar(1.15); }
    store(); if (this.n === 12) return this.done(); this.ask();
  }
  async done() { const { app } = this; this.busy = true; app.ui.question(null); sfx('win'); app.fx.confetti(V3(this.x, 2, 1), 130); app.mango.play('yay', 1.6); await wait(1.5); if (this.live) app.win('board', this.miss <= 1 ? 3 : this.miss <= 4 ? 2 : 1); }
  update(dt) {
    const { app } = this, m = app.mango, pt = app.engine.portrait, c = app.engine.camera, t = this.t += dt;
    this.boost = Math.max(0, (this.boost || 0) - dt * .8); this.speed = damp(this.speed, 12 + this.n * .28, 1.3, dt); const v = this.speed + this.boost * 7, d = v * dt; this.off.value += d; app.engine.fx.speed = .1 + this.boost * .4;
    const ox = this.x; this.x = damp(this.x, this.tx, 8, dt); const lean = clamp((this.x - ox) / Math.max(dt, .001) * .06, -.6, .6);
    this.vy -= 22 * dt; this.y = Math.max(0, this.y + this.vy * dt); if (!this.y) this.vy = 0; this.spin = damp(this.spin, 0, 4.5, dt); if (this.spin < .03) this.spin = 0;
    this.woods.forEach(g => { g.position.z += d; if (g.position.z > 52) g.position.z -= 138; }); this.far += d;
    for (const g of [...this.gates]) { g.z += d; g.signs.forEach(s => { s.position.z = g.z; }); if (!g.done && g.z > -.4 && !this.busy) this.cross(g); if (g.z > 9) { g.signs.forEach(drop); this.gates.splice(this.gates.indexOf(g), 1); this.add(); } }
    this.things = this.things.filter(o => { o.g.position.z += d; const z = o.g.position.z; if (!o.bad) o.g.rotation.y = t * 3; if (abs(z) < .9 && abs(o.x - this.x) < .95 && this.y < 1.3 && !o.hit) { o.hit = true; const p = o.g.position.clone().setY(1); if (o.bad) { this.speed = 6; app.shake(.15); sfx('crack'); app.fx.burst(p, 34, { color: 0xffffff, v: 5, vy: 3, size: .55, life: .8, k: 1 }); } else app.earn(1, p); this.scene.remove(o.g); return false; } if (z > 9) { this.scene.remove(o.g); return false; } return true; });
    m.root.scale.setScalar(.92); m.root.position.set(this.x, this.y + .2, 0); m.root.rotation.set(0, PI * .78 + this.spin + lean, -lean * .8); m.look.set(-.5, .2, 0); m.update(dt); this.deck.position.set(this.x, this.y, 0); this.deck.rotation.set(this.y > .1 ? -.25 : 0, this.spin + lean * .8, -lean * .7); this.shade.position.x = this.x; this.shade.scale.setScalar(1 - Math.min(.5, this.y * .15));
    if (this.y < .1) for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) app.fx.emit(this.x + rnd(-.3, .3), .15, 1.1, { v: .9, vy: 1.6, vz: 4, vx: -lean * 5, color: 0xffffff, size: .4, life: .5, k: .9 }); snowfall(app.fx, 9, 7, dt, -6);
    app.dragon.update(dt, V3(this.x + 1.7, 2.6 + sin(t * 2) * .2, .4), PI); const f = pt ? 62 : 52; if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } c.position.set(this.x * (pt ? .3 : .55), pt ? 5.1 : 4.2, pt ? 9.6 : 8); c.lookAt(this.x * (pt ? .3 : .6), 1.3, -7); this.sun.follow(V3(this.x, 0, -5));
  }
}

/* ---------- Snowball Fight ---------- */
export class Snow extends Rush {
  constructor(app) {
    super(app, { body: SKY }); const white = std(0xf4f8ff, { rough: .9, rim: .5, rimColor: 0x9cc8ff }); this.white = white; this.imps = Array.from({ length: 6 }, (_, i) => {
      const skin = std([0x7a5cff, 0x2fb8d8, 0xff7ab0][i % 3], { rough: .5, rim: .7 }), eye = std(0x14102a, { rough: .05 }), w = std(0xffffff, { rough: .2 }), b = group(mesh(G.sphere(.72, 28), skin, 0, .75, 0, { s: [1, 1.05, .8] }), mesh(G.cone(.42, .8, 20), std(0xff4f5e, { rough: .7 }), 0, 1.65, 0), mesh(G.torus(.4, .12, 22), white, 0, 1.33, 0, { r: [PI / 2, 0, 0] }), mesh(G.sphere(.14, 12), white, 0, 2.07, 0)); for (const s of [-1, 1]) b.add(mesh(G.sphere(.2, 16), w, s * .26, .98, .5), mesh(G.sphere(.1, 12), eye, s * .24, .97, .67)); b.add(mesh(G.sphere(.16, 14), eye, 0, .66, .55, { s: [1.5, .6, .5] }));
      const g = group(b), hill = mesh(G.sphere(1.25, 28), white, 0, -.55, .55, { s: [1.25, .75, .7] }); g.add(hill); this.scene.add(g); return { g, b, up: 0, on: false, t: 0, sign: null };
    });
    this.balls = Array.from({ length: 4 }, () => { const m = mesh(G.sphere(.26, 16), white, 0, -90, 0); this.scene.add(m); return m; });
  }
  enter() { this.rules = makeHunt(save.age); this.k = -1; this.bi = 0; this.rush('snow', 60, [7, 13], 'Snowball fight! Read the rule!'); }
  clear() { this.imps.forEach(i => { if (i.sign) drop(i.sign); i.sign = null; i.on = false; i.up = 0; }); }
  go() { this.rule(); }
  rule() { this.k++; const q = this.q = this.rules[this.k % 3]; this.bag = []; this.imps.forEach(i => { i.on = false; i.t = rnd(.2, 1.2); }); this.app.ui.question({ label: 'Hit the', text: q.text, count: 0 }); this.swap = this.time - 16; }
  pop(i) { const last = this.imps.filter(o => o.on).map(o => o.w); let good = Math.random() < .55; if (!this.imps.some(o => o.on && o.good)) good = true; const l = (good ? this.q.good : this.q.bad).filter(w => !last.includes(w)); if (!l.length) return; if (i.sign) drop(i.sign); i.w = l[Math.random() * l.length | 0]; i.good = good; i.sign = wordTile(i.w, [0xff5d8f, 0x2aa9ff, 0xffa62b][Math.random() * 3 | 0], 2.55); i.sign.position.set(0, .5, 1.05); i.b.add(i.sign); i.on = true; i.t = 3; sfx('step'); }
  pointer(type, ray) { if (type !== 'down' || this.busy) return; let best = null, bd = 1.35; for (const i of this.imps) if (i.on && i.up > .5) { const p = i.b.getWorldPosition(V3()); p.y += .6 * i.g.scale.x; const d = ray.distanceToPoint(p); if (d < bd) { bd = d; best = i; } } if (best) this.fire(best); }
  async fire(i) {
    i.on = false; i.t = 9; const { app, id } = this, b = this.balls[this.bi++ % 4], a = app.mango.root.position.clone().add(V3(.4, 1.4, .6)), e = i.g.position.clone().add(V3(0, 1 * i.g.scale.x, .8)); sfx('whoosh'); app.mango.bump(4); await tween(.2, t => { b.position.lerpVectors(a, e, t); b.position.y += sin(t * PI) * .7; }, ease.lin); b.position.y = -90; if (!this.live || this.id !== id) return;
    app.fx.burst(e, 26, { color: 0xffffff, v: 5, size: .45, life: .6, k: 1 }); if (i.good) { this.score++; app.hit(e, 2); sfx('pop', this.score % 10); i.dizzy = .8; } else { app.miss(); sfx('bad'); app.shake(.16); app.mango.play('no', .7); } i.t = .5 + rnd(.6);
  }
  update(dt) {
    const { pt, H, W } = this.frame(.4), m = this.app.mango, t = this.t += dt; this.clock(dt); if (this.run && this.time < this.swap && this.time > 4) this.rule();
    const cols = pt ? 2 : 3, k = pt ? 1.05 : .84; this.imps.forEach((i, n) => { const c = n % cols, r = n / cols | 0; i.g.scale.setScalar(k); i.g.position.set((c - (cols - 1) / 2) * (pt ? 3.25 : 3.4) + (pt ? 0 : 1), pt ? H * .135 - r * 2.85 : H * .08 - r * 3.2, r * .4); i.t -= dt; if (this.run) { if (i.on && i.t < 0) { i.on = false; i.t = rnd(.2, .9); } else if (!i.on && i.t < 0 && i.up < .05) this.pop(i); } else i.on = false; i.dizzy = Math.max(0, (i.dizzy || 0) - dt); i.up = damp(i.up, i.on ? 1 : 0, i.dizzy ? 4 : 12, dt); i.b.position.y = -2.1 + i.up * 2.1; i.b.visible = i.up > .02; i.b.rotation.z = i.dizzy ? sin(t * 30) * .3 : sin(t * 3 + n) * .05; });
    snowfall(this.app.fx, W / 2, H / 2, dt, 2); m.root.scale.setScalar(pt ? .6 : 1.15); m.root.position.set(pt ? -W * .36 : -W * .36, pt ? -H * .47 : -H * .455, 2); m.root.rotation.y = pt ? .5 : .8; m.look.set(.4, .6, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .27 : -W * .4, -H * (pt ? .4 : .02), 1.5), 0); this.sun.follow(V3(0, 0, 0));
  }
}

/* ---------- Ice Slide ---------- */
const S = 1.06, cell = i => V3((i % ICE - 3) * S, 0, ((i / ICE | 0) - 3) * S);
export class Slide extends Mini {
  constructor(app) {
    super(app, { body: SKY, size: 9, sun: V3(-5, 12, 5) }); const s = this.scene, snow = std(0xf2f7ff, { rough: .9, rim: .4 });
    s.add(mesh(new THREE.PlaneGeometry(90, 90).rotateX(-PI / 2), std(0xdcebff, { rough: 1, rim: 0 }), 0, -.45, 0, { cast: false }), mesh(G.box(S * 7 + .1, .3, S * 7 + .1, .12), shader('', `void main(){ vec2 q=vW.xz; vec2 g=fract((q+${(S * 3.5).toFixed(2)})/${S.toFixed(2)})-.5; float ln=smoothstep(.47,.5,max(abs(g.x),abs(g.y))); float n=fbm(q*1.3); vec3 c=mix(vec3(.42,.78,.98),vec3(.74,.94,1.),n); float cr=pow(1.-abs(vn(q*2.+3.)-vn(q*2.3-5.)),14.); c+=cr*.22; c=mix(c,vec3(.93,.98,1.),ln*.55); float sh=pow(max(dot(reflect(-vV,vec3(0.,1.,0.)),normalize(vec3(-.4,.8,-.5))),0.),24.); gl_FragColor=vec4(c+sh*.35,1.); }`), 0, -.15, 0, { cast: false }));
    const rim = group(); for (let i = 0; i < 32; i++) { const k = i % 8, side = i / 8 | 0, u = (k - 3.5) * S; rim.add(mesh(G.sphere(.52, 14), snow, side < 2 ? u : (side === 2 ? -1 : 1) * S * 3.9, .05, side < 2 ? (side ? -1 : 1) * S * 3.9 : u, { s: [1.15, .7 + (i * 7 % 5) * .09, 1.1] })); } s.add(fuse(rim), makePines([[-3.6, -5.6, 1], [-1.7, -6.8, .8], [1.2, -6, .95], [3.4, -5.5, .75], [-6.3, -2.5, 1], [-7.4, 1.8, 1.1], [6.8, -3.4, 1.05], [-3.2, 6.6, .55], [-1.4, 8.6, .7], [1, 7.2, .5], [8.4, 2.8, .9]].map(([x, z, k]) => [x, -.4, z, k])));
    this.rock = fuse(group(mesh(new THREE.IcosahedronGeometry(.5, 1), std(0x6f8fd0, { flat: 1, rough: .5, rim: .8 }), 0, .32, 0, { s: [1, 1.1, 1] }), mesh(G.sphere(.4, 16), snow, 0, .68, 0, { s: [1, .5, 1] }))); this.rocks = Array.from({ length: 9 }, () => { const r = this.rock.clone(); s.add(r); return r; });
    this.gem = group(mesh(G.gem(.36, .8), std(0xff3f9a, { rough: .08, flat: 1, emissive: 0xff2080, ei: .6, rim: 1.2 }), 0, .7, 0)); s.add(this.gem); this.ring = mesh(new THREE.RingGeometry(.34, .47, 36).rotateX(-PI / 2), glow(0xff5fb0, 1.6), 0, .03, 0, { cast: false, recv: false }); s.add(this.ring);
    this.tip = mesh(G.shape(q => { q.moveTo(-.3, -.25); q.lineTo(0, .3); q.lineTo(.3, -.25); q.closePath(); }, .06, .04).rotateX(-PI / 2), glow(0xffd21f, 1.6), 0, -9, 0, { cast: false, recv: false }); s.add(this.tip);
  }
  enter() { this.start('slide', 4); this.app.ui.say('Swipe to slide! Get the gem!'); this.next(); }
  next() { const q = this.q = makeSlide(this.n); this.at = q.start; this.moves = 0; this.rocks.forEach((r, i) => { r.position.copy(cell(q.rocks[i])); r.rotation.y = i * 2; r.scale.setScalar(.01); wait(i * .04).then(() => tween(.3, t => r.scale.setScalar(Math.max(.01, ease.back(t))), ease.lin)); }); this.gem.position.copy(cell(q.goal)); this.gem.visible = true; this.ring.position.set(this.gem.position.x, .03, this.gem.position.z); this.p = cell(q.start); this.face = 0; this.tip.position.y = -9; this.busy = false; this.show(); }
  show() { const l = this.q.moves - this.moves; this.app.ui.question({ label: l > 0 ? `Can you do it in ${this.q.moves}?` : 'Get the gem!', text: `Slides: ${this.moves}`, count: 0 }); }
  onkey(k) { const d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 }[k]; if (d !== undefined) this.push(d); }
  pointer(type, ray) { if (this.busy) { this.from = null; return; } const p = floorAt(ray), dir = v => abs(v.x) > abs(v.z) ? (v.x > 0 ? 1 : 3) : v.z > 0 ? 2 : 0; if (type === 'down') this.from = p; else if (this.from) { const v = p.clone().sub(this.from); if (v.length() > .85) { this.from = null; this.push(dir(v)); } else if (type === 'up') { this.from = null; const w = p.sub(this.p); if (w.length() > .6) this.push(dir(w)); } } }
  async push(d) {
    if (this.busy) return; const { app } = this, q = this.q, way = slide(this.at, d, q.rocks, q.goal); this.face = [PI, PI / 2, 0, -PI / 2][d]; this.tip.position.y = -9; if (!way.length) { sfx('step'); app.shake(.05); return; }
    this.busy = true; this.moves++; sfx('whoosh'); const a = this.p.clone(), b = cell(way.at(-1)); await tween(.1 + way.length * .055, t => { this.p.lerpVectors(a, b, t); if (Math.random() < .5) app.fx.emit(this.p.x, .15, this.p.z, { v: .8, vy: 1, color: 0xffffff, size: .3, life: .4, k: 1 }); }, ease.lin); if (!this.live) return; this.at = way.at(-1);
    if (this.at === q.goal) { this.gem.visible = false; this.slips = this.moves > q.moves + 2 ? 1 : 0; this.show(); if (this.moves <= q.moves) app.ui.pop('Perfect!', ''); return this.round(b.clone().setY(1), 6); }
    sfx('snap', this.moves % 8); app.shake(.06); app.fx.burst(b.clone().setY(.3), 10, { color: 0xffffff, v: 2.5, size: .3, life: .4, k: 1 }); this.busy = false; this.show();
    if (this.moves >= q.moves + 3) { const h = solveSlide(this.at, q.rocks, q.goal); if (h) { const [x, y] = DIRS[h.dir]; this.tip.position.copy(b).add(V3(x * .85, .25, y * .85)); this.tip.rotation.y = [0, -PI / 2, PI, PI / 2][h.dir]; } }
  }
  update(dt) {
    const { app } = this, m = app.mango, c = app.engine.camera, t = this.t += dt, asp = c.aspect, pt = app.engine.portrait, d = pt ? 8.6 / asp / .6 : 14.8; if (c.fov !== 35) { c.fov = 35; c.updateProjectionMatrix(); } c.position.set(0, d * .87, d * .5); c.lookAt(0, 0, pt ? -1.35 : -.55);
    this.gem.rotation.y = t * 1.8; this.gem.position.y = sin(t * 3) * .08; this.ring.scale.setScalar(1 + sin(t * 4) * .1); if (this.tip.position.y > 0) this.tip.position.y = .25 + abs(sin(t * 5)) * .2; m.root.scale.setScalar(.56); m.root.position.set(this.p.x, 0, this.p.z); let f = this.face - m.root.rotation.y; f = Math.atan2(sin(f), cos(f)); m.root.rotation.set(0, m.root.rotation.y + f * (1 - Math.exp(-14 * dt)), 0); m.update(dt); app.dragon.update(dt, V3(pt ? 2.6 : 6.4, .8, pt ? 5.6 : 1), -.3); snowfall(app.fx, 5, 5, dt); this.sun.follow(V3(0, 0, 0));
  }
}

/* ---------- Code Breaker ---------- */
const HUE = [0xff3d6e, 0x18b4ff, 0xffd21f, 0x2fd46a, 0x9a5cff, 0xff8a1f], ROWS = 7;
export class Code extends Mini {
  constructor(app) {
    super(app, { body: `c=mix(vec3(.05,.12,.32),vec3(.16,.42,.72),smoothstep(-.4,.5,d.y+fbm(d.xy*4.)*.3)); c+=vec3(.5,.8,1.)*pow(1.-abs(vn(d.xy*7.)-vn(d.xy*8.+4.)),16.)*.16;` }); this.kinds = HUE.map((c, i) => ({ geo: [G.sphere(.42, 26), G.box(.72, .72, .5, .14), new THREE.CylinderGeometry(.46, .4, .42, 6).rotateX(PI / 2), new THREE.OctahedronGeometry(.52).scale(1, 1, .7), G.star(.52, .22, .27, 5, .08), new THREE.CylinderGeometry(.44, .44, .4, 3).rotateX(PI / 2)][i], mat: std(c, { rough: .12, rim: 1, env: 1.4, emissive: c, ei: .3, flat: i === 2 || i === 3 }) }));
    this.hole = std(0x0d2350, { rough: .8, rim: .3 }); this.bar = std(0xdcefff, { rough: .3, rim: .8, env: 1.2 }); this.lit = std(0xffe08a, { rough: .3, rim: .8, emissive: 0xffa000, ei: .35 }); this.gold = glow(0xffc21f, 1.5); this.pearl = glow(0xffffff, 1.1); this.wall = group(); this.pal = group(); this.scene.add(this.wall, this.pal);
  }
  gem(i) { const k = this.kinds[i], m = mesh(k.geo, k.mat); if (i === 5) m.rotation.z = PI; return m; }
  enter() { this.start('code', 2); this.app.ui.say('Crack the secret code!'); this.next(); }
  clear() { this.wall.clear(); this.pal.clear(); this.rows = []; }
  next() {
    this.clear(); const { size, colors } = CODE[save.age]; this.size = size; this.code = makeCode(save.age); this.r = 0; this.row = []; const w = size * 1.02 + 1.9; for (let y = 0; y < ROWS; y++) { const g = group(), b = mesh(G.box(w, .94, .3, .2), this.bar, .15, 0, -.35); g.add(b); const slots = Array.from({ length: size }, (_, x) => { const h = mesh(G.cyl(.4, .4, .1, 26), this.hole, this.sx(x), 0, -.18, { r: [PI / 2, 0, 0], cast: false }); g.add(h); return h; }); g.position.y = (3 - y) * 1.02; this.wall.add(g); this.rows.push({ g, b, slots }); }
    this.picks = Array.from({ length: colors }, (_, i) => { const g = group(mesh(G.cyl(.62, .62, .16, 30), this.bar, 0, 0, -.35, { r: [PI / 2, 0, 0] }), this.gem(i)); this.pal.add(g); return g; }); this.busy = false; this.hint();
  }
  sx(x) { return (x - (this.size - 1) / 2) * 1.02 - .72; }
  hint() { this.app.ui.question({ label: `${ROWS - this.r} tries left`, text: '<span class="sent clue"><b>Gold</b>: right place. White: wrong place.</span>', count: 0 }); }
  pointer(type, ray) {
    if (type !== 'down' || this.busy) return; const near = (o, r) => ray.distanceToPoint(o.getWorldPosition(V3())) < r; const i = this.picks.findIndex(p => near(p, .68 * this.pal.scale.x)); if (i >= 0) { if (this.row.length < this.size) this.put(i); return; }
    const x = this.rows[this.r].slots.findIndex(s => near(s, .5 * this.wall.scale.x)); if (x >= 0 && this.row[x]) { this.row.splice(x, 1)[0].m.removeFromParent(); this.row.forEach((o, k) => { o.m.position.x = this.sx(k); }); sfx('step'); }
  }
  put(c) { const m = this.gem(c), x = this.row.length; m.position.set(this.sx(x), 0, 0); m.scale.setScalar(.01); this.rows[this.r].g.add(m); this.row.push({ c, m }); sfx('snap', x * 2); tween(.25, t => m.scale.setScalar(Math.max(.01, .84 * ease.back(t))), ease.lin); if (this.row.length === this.size) { this.busy = true; wait(.4).then(() => this.live && this.check()); } }
  async check() {
    const { app } = this, g = this.rows[this.r].g, { gold, white } = checkCode(this.code, this.row.map(o => o.c)), n = this.size; for (let i = 0; i < gold + white; i++) { const d = mesh(G.sphere(.16, 14), i < gold ? this.gold : this.pearl, n * .51 + .32 + (i % 2) * .42 - .28, i > 1 ? -.21 : .21, .05, { cast: false }); g.add(d); sfx(i < gold ? 'good' : 'tick', i); if (i < gold) app.fx.burst(d.getWorldPosition(V3()), 8, { color: 0xffc21f, v: 2.5, size: .3, life: .5, kind: 2 }); await wait(.16); if (!this.live) return; }
    if (gold === n) { this.slips = this.r > 5 ? 1 : 0; sfx('unlock'); this.app.shake(.12); return this.round(g.getWorldPosition(V3()), 12); }
    this.r++; this.row = []; if (this.r === ROWS) { this.slips = 2; app.miss(); sfx('locked'); app.ui.question({ label: 'The code was', text: '<span class="sent clue">Look! Now try a new one.</span>', count: 0 }); const last = this.rows[ROWS - 1].g; last.children.slice(1 + n).forEach(o => last.remove(o)); this.code.forEach((c, x) => { const m = this.gem(c); m.position.set(this.sx(x), 0, 0); m.scale.setScalar(.84); last.add(m); }); await wait(2.4); if (this.live) this.next(); return; }
    this.busy = false; this.hint();
  }
  update(dt) {
    const { pt, H, W } = this.frame(.3), m = this.app.mango, t = this.t += dt, k = pt ? .98 : .8; this.wall.scale.setScalar(k); this.wall.position.set(pt ? 0 : -W * .04, pt ? H * .02 : -H * .1, 0); this.rows?.forEach((r, y) => { r.b.material = y === this.r ? this.lit : this.bar; r.g.scale.setScalar(damp(r.g.scale.x, y === this.r ? 1.05 : 1, 10, dt)); });
    const n = this.picks?.length ?? 5; this.pal.scale.setScalar(pt ? .88 : .95); this.pal.position.set(pt ? 0 : W * .33, pt ? -H * .325 : -H * .06, .3); this.picks?.forEach((p, i) => { p.position.set(pt ? (i - (n - 1) / 2) * Math.min(1.45, 7 / n) : (i % 2 - .5) * 1.5, pt ? 0 : 1.4 - (i / 2 | 0) * 1.45, 0); p.children[1].rotation.y = sin(t * 1.5 + i) * .4; });
    m.root.scale.setScalar(pt ? .72 : 1.05); m.root.position.set(pt ? -W * .22 : -W * .37, pt ? -H * .47 : -H * .42, 1); m.root.rotation.y = pt ? .2 : .5; m.look.set(.4, .5, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .27 : -W * .35, pt ? -H * .43 : H * .1, .8), -.3); this.sun.follow(V3(0, 0, 0));
  }
}
