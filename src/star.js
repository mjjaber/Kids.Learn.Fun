// The games of Star Kingdom: Constellations, Planet Math and True or False.
import { THREE, V3, std, glow, mesh, group, G, shader, lerp, damp, clamp, sin, cos, abs, PI, TAU, rnd, wait, tween, ease, fuse, canvasTex, drawText, textTex, wordTile, drop } from './kit.js';
import { makeStars, makePlanets, makeTruth } from './logic2.js';
import { Mini, Rush } from './minis.js';
import { planeAt } from './frost.js';
import { save } from './save.js';
import { sfx } from './audio.js';

export const SPACE = `float a=atan(d.x,-d.z); float n=fbm(d.xy*3.+vec2(uTime*.012,0.)),n2=fbm(d.yx*4.+7.); c=mix(vec3(.05,.03,.2),vec3(.015,.015,.07),smoothstep(-.4,.6,d.y)); c+=vec3(.75,.2,.7)*pow(n,3.)*1.5+vec3(.1,.45,.9)*pow(n2,4.)*1.8; vec2 g=vec2(a*34.,d.y*38.); vec2 q=floor(g),f=fract(g)-.5; c+=step(.93,hash(q))*smoothstep(.17,0.,length(f))*(1.+.8*sin(uTime*2.+q.x*5.))*mix(vec3(1.),vec3(1.,.85,.5),hash(q+2.));`;
const twinkle = (fx, W, H, dt) => { if (Math.random() < dt * 5) fx.emit(rnd(-W / 2, W / 2), rnd(-H / 2, H / 2), -1, { v: .1, color: [0xffe9a0, 0xbfd8ff, 0xffb0f4][Math.random() * 3 | 0], size: .35, life: 1.4, kind: 2 }); };

/* ---------- Constellations ---------- */
export class Graph extends Mini {
  constructor(app) {
    super(app, { body: SPACE }); this.board = group(); this.scene.add(this.board); this.line = glow(0x5a78d8, .55, { transparent: true, opacity: .5 }); this.axis = glow(0xbfd8ff, 1); this.gold = std(0xffc62e, { rough: .15, emissive: 0xffa000, ei: .9, rim: 1 }); this.starG = G.star(.3, .1, .14, 5, .04); this.wire = glow(0xffe08a, 1.7); this.cursor = mesh(new THREE.RingGeometry(.2, .29, 30), glow(0xffffff, 1.4, { transparent: true }), 0, -90, .2, { cast: false, recv: false }); this.art = group(); this.board.add(this.art, this.cursor);
  }
  enter() { this.start('graph', 3); this.set = makeStars(save.age); this.grid(); this.app.ui.say('Tap the points and see what appears!'); this.next(); }
  grid() { if (this.net) this.board.remove(this.net); const neg = save.age === 1 || save.age === 2, o = this.o = neg ? 0 : 4, g = group(); for (let i = -4; i <= 4; i++) { const ax = neg ? i === 0 : i === -4; g.add(mesh(G.box(ax ? .06 : .025, 8.3, .02, .005), ax ? this.axis : this.line, i, 0, 0, { cast: false, recv: false }), mesh(G.box(8.3, ax ? .06 : .025, .02, .005), ax ? this.axis : this.line, 0, i, 0, { cast: false, recv: false })); } const net = this.net = fuse(g); for (let i = -4; i <= 4; i++) for (const s of [0, 1]) { const v = i + o; if (v === 0 && s) continue; const b = neg ? 0 : -4, l = mesh(new THREE.PlaneGeometry(.62, .62), new THREE.MeshBasicMaterial({ map: textTex(v < 0 ? `\u2212${-v}` : v, s ? '#8ff0ff' : '#ffd0f0', '#10103a'), transparent: true, depthWrite: false }), s ? b - .36 : i + (v === 0 ? -.3 : 0), s ? i : b - .36, .05, { cast: false, recv: false }); net.add(l); } this.board.add(net); }
  clear() { this.art.clear(); this.cursor.position.y = -90; }
  next() { this.clear(); this.art.scale.setScalar(1); this.q = this.set[this.n]; this.i = 0; this.pos = null; this.busy = false; this.ask(); }
  ask(label) { const q = this.q; this.app.ui.question({ label: label ?? `Point ${this.i + 1} of ${q.pts.length}`, text: q.text[this.i].replace('(', '<span>(').replace(')', ')</span>'), count: 0 }); }
  dot(x, y) { return V3(x - this.o, y - this.o, .1); }
  wireTo(a, b) { const m = mesh(G.box(1, .09, .06, .02), this.wire, 0, 0, .06, { cast: false, recv: false }), l = a.distanceTo(b); m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); this.art.add(m); tween(.22, t => { m.scale.x = Math.max(.01, l * t); m.position.lerpVectors(a, b, t / 2).setZ(.06); }, ease.lin); }
  pointer(type, ray) {
    if (type !== 'down' || this.busy) return; const { app, q } = this, p = this.board.worldToLocal(planeAt(ray, 0)), x = Math.round(p.x), y = Math.round(p.y); if (abs(x) > 4 || abs(y) > 4) return; const [wx, wy] = q.pts[this.i], at = V3(x, y, .1), w = this.board.localToWorld(at.clone()).setZ(.6); this.cursor.position.set(x, y, .2); this.ping = 1;
    if (x + this.o !== wx || y + this.o !== wy) { this.slips++; app.miss(); sfx('bad'); app.mango.play('no', .7); const n = v => v < 0 ? `\u2212${-v}` : v; return this.ask(`That is (${n(x + this.o)}, ${n(y + this.o)})`); }
    const s = mesh(this.starG, this.gold, x, y, .12); this.art.add(s); tween(.3, t => s.scale.setScalar(Math.max(.01, ease.back(t))), ease.lin); if (this.pos) this.wireTo(this.pos, at); this.pos = at; sfx('sing', this.i % 5); app.fx.burst(w, 16, { colors: [0xffd23f, 0xffffff], v: 3.5, size: .4, life: .6, kind: 2, k: 2 }); this.i++; app.earn(1, w, true); if (this.i < q.pts.length) this.ask(); else this.finish();
  }
  async finish() { this.busy = true; const { app, q } = this; app.ui.question({ label: 'You found the', text: q.name + '!', count: 0 }); this.cursor.position.y = -90; this.wireTo(this.pos, this.dot(...q.pts[0])); await wait(.35); if (!this.live) return; sfx('power', 3); app.shake(.15); tween(.9, t => this.art.scale.setScalar(1 + sin(t * PI) * .12)); for (const [x, y] of q.pts) app.fx.burst(this.board.localToWorld(this.dot(x, y)).setZ(1), 12, { colors: [0xffd23f, 0xff7ad8, 0x7df4ff], v: 5, size: .5, life: 1, kind: 2, k: 2 }); this.round(V3(0, 0, 1), 8); }
  update(dt) {
    const { pt, H, W } = this.frame(.3), m = this.app.mango, t = this.t += dt; this.board.scale.setScalar(pt ? W * .88 / 8.7 : H * (innerHeight < 500 ? .84 : .71) / 8.7); this.board.position.set(pt ? W * .025 : W * .05, pt ? -H * .01 : innerHeight < 500 ? -H * .02 : -H * .12, 0); this.ping = Math.max(0, (this.ping || 0) - dt * 2); this.cursor.scale.setScalar(1 + (1 - this.ping) * .8); this.cursor.material.opacity = this.ping; this.art.children.forEach((o, i) => { if (o.geometry === this.starG) o.rotation.z = sin(t * 2 + i) * .2; });
    twinkle(this.app.fx, W, H, dt); m.root.scale.setScalar(pt ? .95 : 1.1); m.root.position.set(pt ? -W * .22 : -W * .37, pt ? -H * .45 : -H * .42, 1); m.root.rotation.y = pt ? .2 : .5; m.look.set(.4, .5, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .26 : W * .4, pt ? -H * .4 : -H * .1, .8), -.4); this.sun.follow(V3(0, 0, 0));
  }
}

/* ---------- Planet Math ---------- */
export class Planets extends Mini {
  constructor(app) {
    super(app, { body: SPACE }); const ball = (a, b, k) => shader('', `void main(){ float n=fbm(vec2(vN.x*2.+uTime*.08,vN.y*${k})); vec3 c=mix(vec3(${a}),vec3(${b}),smoothstep(.3,.65,n)); float l=dot(vN,normalize(vec3(-.5,.6,.6)))*.5+.5; c*=mix(.35,1.25,l); c+=pow(1.-max(dot(vN,vV),0.),3.)*vec3(.6,.7,1.); gl_FragColor=vec4(c,1.); }`);
    this.mats = [ball('1.,.32,.2', '1.,.78,.3', '7.'), ball('.1,.5,1.', '.4,1.,.8', '3.'), ball('.65,.25,1.', '1.,.55,.9', '5.')]; this.ring = std(0xffd98a, { rough: .4, emissive: 0xffa040, ei: .3 }); this.moon = std(0xe8ecff, { rough: .8 }); this.geo = G.sphere(.52, 34); this.rows = group(); this.scene.add(this.rows); this.items = []; this.balls = [];
  }
  planet(k) { const i = 'ABC'.indexOf(k), g = group(mesh(this.geo, this.mats[i])); if (i === 0) g.add(mesh(G.torus(.76, .07, 40), this.ring, 0, 0, 0, { r: [1.25, .25, 0] })); if (i === 2) g.add(mesh(G.sphere(.15, 14), this.moon, .6, .42, .2)); this.balls.push(g); return g; }
  enter() { this.start('scale', 6); this.app.ui.say('How much is each planet?'); this.next(); }
  clear() { this.rows.clear(); this.balls = []; this.items.forEach(i => drop(i.g)); this.items = []; }
  next() {
    this.clear(); const q = this.q = makePlanets(save.age), txt = (s, z = 1) => mesh(new THREE.PlaneGeometry(z, z), new THREE.MeshBasicMaterial({ map: textTex(s, '#ffffff', '#2a1a6a'), transparent: true, depthWrite: false }), 0, 0, .1, { cast: false, recv: false }); const lines = [...q.rows.map(r => [...r.slice(0, -1), '=', r.at(-1)]), [...q.ask, '=', '?']]; this.ln = lines.length;
    lines.forEach((l, y) => { const g = group(), n = l.length, wd = l.map(s => 'ABC'.includes(s) ? 1.3 : typeof s === 'number' ? 1.25 : .75), W = wd.reduce((a, b) => a + b); let x = -W / 2; l.forEach((s, i) => { const o = 'ABC'.includes(s) ? this.planet(s) : txt(s === '?' ? '?' : s, typeof s === 'number' || s === '?' ? 1.3 : .95); o.position.x = x + wd[i] / 2; x += wd[i]; g.add(o); }); g.userData.y = y; g.scale.setScalar(.01); wait(y * .12).then(() => tween(.35, t => g.scale.setScalar(Math.max(.01, ease.back(t))), ease.lin)); this.rows.add(g); });
    this.items = q.options.map((v, i) => { const g = wordTile(String(v), [0xff5d8f, 0x2aa9ff, 0xffa62b, 0x2fbf71][i], 1.5); this.scene.add(g); return { g, v, i, gone: 0 }; }); this.busy = false; this.app.ui.question({ text: 'Find the planet\u2019s number', count: 0 });
  }
  spot(i) { const { pt, H, W } = this.dims(); return V3((i - 1.5) * (pt ? 1.65 : 1.9) + (pt ? 0 : W * .06), pt ? -H * .23 : -H * .38, .8); }
  pointer(type, ray) { if (type !== 'down' || this.busy) return; const o = this.items.find(i => !i.gone && ray.distanceToPoint(i.g.position) < .85); if (!o) return; if (o.v === this.q.answer) { this.items.forEach(i => { if (i !== o) i.gone = 1; }); this.busy = true; sfx('power', this.n % 4); this.dance = 1; this.round(o.g.position.clone(), 6); } else { this.slips++; o.gone = 1; sfx('bad'); this.app.miss(); this.app.mango.play('no', .7); const [a] = this.q.rows; this.app.ui.question({ text: 'Find the planet\u2019s number', label: `Start with the first line: ${a.at(-1)}`, count: 0 }); } }
  onkey(k) { const o = this.items['1234'.indexOf(k)]; if (o && !this.busy) this.pointer('down', new THREE.Ray(o.g.position.clone().setZ(9), V3(0, 0, -1))); }
  update(dt) {
    const { pt, H, W } = this.frame(.3), m = this.app.mango, t = this.t += dt; this.dance = Math.max(0, (this.dance || 0) - dt); this.rows.position.set(pt ? 0 : W * .06, pt ? H * .06 : H * .02, 0); this.rows.scale.setScalar(pt ? .98 : .86); this.rows.children.forEach(g => { g.position.y = ((this.ln - 1) / 2 - g.userData.y) * 1.45; }); this.balls.forEach((b, i) => { b.rotation.y = t * .6; b.position.y = sin(t * 2 + i) * .05 + (this.dance ? abs(sin(t * 9 + i)) * .3 : 0); });
    this.items.forEach(o => { const p = this.spot(o.i); if (o.gone) { o.gone += dt * 9; p.y -= o.gone * o.gone * .1; } o.g.position.lerp(p, 1 - Math.exp(-12 * dt)); o.g.rotation.z = sin(t * 2 + o.i) * .03; }); twinkle(this.app.fx, W, H, dt); m.root.scale.setScalar(pt ? .95 : 1.1); m.root.position.set(pt ? -W * .22 : -W * .36, pt ? -H * .45 : -H * .4, 1); m.root.rotation.y = pt ? .2 : .5; m.look.set(.4, .5, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .26 : W * .41, pt ? -H * .4 : 0, .8), -.4); this.sun.follow(V3(0, 0, 0));
  }
}

/* ---------- True or False ---------- */
export class Truth extends Rush {
  constructor(app) {
    super(app, { body: SPACE }); this.face = std(0xffffff, { rough: .4, rim: .5 }); this.edge = std(0x7a5cff, { rough: .3, rim: .9 }); this.card = null; this.dx = 0; this.yes = this.side('TRUE', 0x18b56b); this.no = this.side('FALSE', 0xff3d5a); this.scene.add(this.yes, this.no);
  }
  side(w, c) { const g = wordTile(w, c, 2.5); return g; }
  enter() { this.qs = makeTruth(save.age); this.i = -1; this.rush('truth', 45, [11, 20], 'True or false? Swipe the card!'); }
  clear() { if (this.card) drop(this.card); this.card = null; }
  go() { this.deal(); }
  deal() {
    this.clear(); const q = this.q = this.qs[++this.i % this.qs.length], tex = canvasTex(768, 512, g => { let z = 104, lines; for (;; z -= 6) { g.font = `${z}px "Lilita One"`; lines = ['']; for (const w of q.text.split(' ')) { const l = lines.at(-1); if (g.measureText(l ? l + ' ' + w : w).width < 700) lines[lines.length - 1] = l ? l + ' ' + w : w; else lines.push(w); } if (lines.length * z * 1.12 < 470 && lines.every(l => g.measureText(l).width < 700)) break; } lines.forEach((l, i) => drawText(g, l, 384, 256 + (i - (lines.length - 1) / 2) * z * 1.12, z, { fill: '#14224f' })); });
    const c = this.card = group(mesh(G.box(5, 3.5, .3, .28), this.edge), mesh(G.box(4.72, 3.22, .1, .05), this.face, 0, 0, .14, { cast: false }), mesh(new THREE.PlaneGeometry(4.5, 3), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), 0, 0, .21, { cast: false, recv: false })); this.scene.add(c); this.x = this.dx = this.off = this.pop = 0; this.held = null; this.busy = false;
  }
  pointer(type, ray) { if (this.busy || !this.card) return; const p = planeAt(ray, .5); if (type === 'down') { this.held = p.x; this.moved = 0; return; } if (this.held === null) return; if (type === 'move') { this.dx = p.x - this.held; this.moved = Math.max(this.moved, abs(this.dx)); if (abs(this.dx) > 2.1) this.pick(this.dx > 0); return; } this.held = null; if (abs(this.dx) > .9) return this.pick(this.dx > 0); this.dx = 0; if (this.moved < .3) for (const [b, v] of [[this.yes, true], [this.no, false]]) if (ray.distanceToPoint(b.position) < 1.3) return this.pick(v); }
  onkey(k) { if (this.busy || !this.card) return; if (k === 'ArrowRight') this.pick(true); if (k === 'ArrowLeft') this.pick(false); }
  async pick(v) { const { app, id } = this, ok = v === this.q.ok, at = this.card.position.clone().setZ(1); this.busy = true; this.held = null; this.off = v ? 1 : -1; if (ok) { this.score++; sfx('pop', this.score % 10); app.hit(at, 2); app.fx.burst(at, 26, { colors: [0xffd23f, 0x7df4ff, 0xffffff], v: 6, size: .5, life: .6, kind: 2, k: 2 }); } else { app.miss(); sfx('bad'); app.shake(.14); app.mango.play('no', .7); app.ui.pop('', this.q.ok ? 'It is true!' : 'It is false!'); } await wait(ok ? .2 : .8); if (this.live && this.id === id && this.run) this.deal(); }
  update(dt) {
    const { pt, H, W } = this.frame(.3), m = this.app.mango, t = this.t += dt; this.clock(dt); if (this.card) { const c = this.card; this.pop = Math.min(1, this.pop + dt * 6); this.x = this.off ? (this.x ?? 0) + this.off * dt * 34 : damp(this.pop < .2 ? 0 : this.x ?? 0, this.dx, 22, dt); c.position.set(this.x + (pt ? 0 : .3), pt ? H * .1 : H * .08, 0); c.rotation.z = -this.x * .07; c.scale.setScalar(Math.max(.01, ease.back(this.pop)) * (pt ? 1.12 : .98)); }
    const lean = clamp(this.dx / 2, -1, 1); const bx = Math.min(4.5, W * .365); this.yes.position.set(pt ? W * .25 : bx + .3, pt ? -H * .16 : H * .08, .5); this.no.position.set(pt ? -W * .25 : .3 - bx, pt ? -H * .16 : H * .08, .5); this.yes.scale.setScalar(damp(this.yes.scale.x, 1 + Math.max(0, lean) * .2, 12, dt)); this.no.scale.setScalar(damp(this.no.scale.x, 1 + Math.max(0, -lean) * .2, 12, dt));
    twinkle(this.app.fx, W, H, dt); m.root.scale.setScalar(pt ? 1.1 : 1.15); m.root.position.set(pt ? -W * .2 : -W * .38, pt ? -H * .42 : -H * .42, 1); m.root.rotation.y = pt ? .2 : .5; m.look.set(.4, .5, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .25 : W * .42, pt ? -H * .34 : 0, .8), -.4); this.sun.follow(V3(0, 0, 0));
  }
}
