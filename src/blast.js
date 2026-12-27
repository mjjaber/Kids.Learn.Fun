// Gem Blast: swipe a chain of touching gems that adds up to the target, before the clock runs out.
// Four gems set off a bomb, five clear a whole row and column.
import { THREE, V3, std, glow, mesh, group, G, lerp, damp, clamp, sin, cos, abs, PI, TAU, rnd, wait, tween, textTex } from './kit.js';
import { gem, touching, makeTarget, blastArea } from './logic.js';
import { Mini } from './minis.js';
import { save, store } from './save.js';
import { sfx, speak } from './audio.js';

const TIME = 60, GAP = 1.2, COL = [0xff3d6e, 0xff8a1f, 0xffd21f, 0x2fd46a, 0x18b4ff, 0x7a5cff, 0xf04fe0], $ = id => document.getElementById(id);
export class Blast extends Mini {
  constructor(app) {
    super(app, { body: `float a=atan(d.x,-d.z),n=fbm(d.xy*3.+vec2(uTime*.05,-uTime*.08)); c=mix(vec3(.05,.02,.2),vec3(.32,.06,.42),smoothstep(-.5,.5,d.y)); c+=vec3(.1,.35,.8)*pow(n,3.)*1.6; c+=vec3(.9,.25,.6)*pow(abs(sin(a*7.+uTime*.2)),30.)*.12;` });
    const shapes = [G.box(1.02, 1.02, .56, .24), new THREE.CylinderGeometry(.6, .5, .5, 6, 1).rotateX(PI / 2), G.sphere(.58, 30).scale(1, 1, .6), new THREE.CylinderGeometry(.62, .52, .5, 8, 1).rotateX(PI / 2)];
    this.kinds = COL.map((c, i) => ({ geo: shapes[i % 4], mat: std(c, { rough: .12, rim: 1.1, env: 1.5, emissive: c, ei: .28, flat: i % 2 }) })); this.dark = { geo: shapes[1], mat: std(0x4a5578, { rough: .2, rim: 1.4, rimColor: 0xff5a6a, env: 1.2, flat: 1 }) };
    this.board = group(); this.scene.add(this.board); this.back = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x0c0826, transparent: true, opacity: .55, depthWrite: false }), 0, 0, -.6, { cast: false, recv: false }); this.board.add(this.back);
    this.links = Array.from({ length: 30 }, () => { const m = mesh(G.box(1, .2, .1, .04), glow(0xffffff, 1.7), 0, 0, .36, { cast: false, recv: false }); m.visible = false; this.board.add(m); return m; });
    this.beams = [0, 1].map(() => { const m = mesh(G.box(1, 1, .2, .08), glow(0xfff0a0, 2.2, { transparent: true, opacity: .8 }), 0, 0, .5, { cast: false, recv: false }); m.visible = false; this.board.add(m); return m; });
  }
  enter() {
    this.start('build', 1); const pt = this.app.engine.portrait; this.cols = pt ? 5 : 6; this.rows = pt ? 6 : 5; this.items = Array.from({ length: 30 }, (_, i) => this.make(i, 8 + (i / this.cols | 0) * -.6 + rnd(0, 2))); this.chain = []; this.time = TIME; this.extra = 0; this.score = 0; this.count = 0; this.running = false; this.bar = -1; this.hintAt = 0; this.beams.forEach(b => { b.visible = false; });
    this.app.ui.say('Swipe gems that add up to the number!'); this.clock(); wait(1.2).then(() => { if (!this.live) return; this.aim(); this.busy = false; this.running = true; });
  }
  clear() { this.items?.forEach(g => this.board.remove(g.g)); this.items = []; this.chain = []; }
  make(i, up) { const v = gem(save.age), k = v < 0 ? this.dark : this.kinds[v % 7], num = mesh(new THREE.PlaneGeometry(.86, .86), new THREE.MeshBasicMaterial({ map: textTex(v < 0 ? `\u2212${-v}` : v, '#ffffff', '#1a1040'), transparent: true, depthWrite: false }), 0, 0, .42, { cast: false, recv: false }), g = group(mesh(k.geo, k.mat), num), p = this.cell(i); g.position.set(p.x, p.y + up, 0); this.board.add(g); return { g, v, i, on: 0 }; }
  cell(i) { return V3((i % this.cols - (this.cols - 1) / 2) * GAP, ((this.rows - 1) / 2 - (i / this.cols | 0)) * GAP, 0); }
  aim() { const t = makeTarget(this.items.map(g => g.v), this.cols, this.count); this.target = t.target; this.path = t.path; this.hintAt = this.t + 7; this.app.ui.question({ label: 'Swipe gems', text: `Make <b>${t.target}</b>`, count: 0 }); }
  get sum() { return this.chain.reduce((s, i) => s + this.items[i].v, 0); }
  showSum() { const s = $('q').querySelector('small'); if (!s) return; const n = this.sum; s.textContent = this.chain.length ? `${n}`.replace('-', '\u2212') : 'Swipe gems'; s.style.color = !this.chain.length ? '' : n === this.target ? '#12a86b' : n > this.target && save.age !== 2 ? '#e0312a' : ''; }
  clock() { const n = Math.ceil(this.time * 2); if (n === this.bar) return; this.bar = n; this.app.ui.timer(this.time / TIME, this.time < 10); }
  pointer(type, ray) {
    if (this.busy) return; if (type === 'up') { this.release(); return; } if (type === 'move' && !this.chain.length) return;
    const t = (.3 - ray.origin.z) / ray.direction.z, p = this.board.worldToLocal(ray.origin.clone().addScaledVector(ray.direction, t)); let hit = -1; this.items.forEach((g, i) => { const q = this.cell(i); if (Math.hypot(p.x - q.x, p.y - q.y) < (type === 'down' ? .62 : .5)) hit = i; }); if (hit < 0) return;
    const c = this.chain, at = c.indexOf(hit); this.hintAt = this.t + 7; if (!c.length) c.push(hit); else if (at >= 0 && at === c.length - 2) c.pop(); else if (at < 0 && touching(c.at(-1), hit, this.cols)) c.push(hit); else return;
    this.items[hit].on = 1.4; sfx('pop', c.length - 1); this.showSum();
  }
  release() {
    const c = this.chain; if (!c.length) return; if (c.length > 1 && this.sum === this.target) this.blast(c.slice());
    else { if (c.length > 1) { this.app.miss(); sfx('bad'); this.app.mango.play('no', .6); this.app.shake(.08); } this.chain = []; this.showSum(); }
  }
  async blast(c) {
    const { app } = this, n = c.length, gone = blastArea(c, this.cols, this.items.length), last = this.cell(c.at(-1)), k = this.board.scale.x, W = V3(this.board.position.x + last.x * k, this.board.position.y + last.y * k, 1); this.busy = true; this.count++; this.score += gone.length;
    app.hit(W, n > 3 ? 3 : 1); if (n > 3) { const s = n > 4 ? 5 : 3; if (this.extra < 30) { this.time = Math.min(TIME, this.time + s); this.extra += s; } app.ui.pop(n > 4 ? 'Mega blast!' : 'Bomb!', `+${s} seconds`); }
    if (n > 4) this.beams.forEach((b, i) => { b.visible = true; b.position.set(i ? last.x : 0, i ? 0 : last.y, .5); tween(.35, t => { const w = .9 * (1 - t) + .01; b.scale.set(i ? w : this.cols * GAP + 3, i ? this.rows * GAP + 3 : w, 1); }).then(() => { b.visible = false; }); });
    sfx('boom'); app.shake(.12 + n * .07); navigator.vibrate?.(n > 3 ? [25, 30, 45] : 20);
    // the chain first, then the blast around it
    gone.sort((a, b) => (c.indexOf(a) < 0) - (c.indexOf(b) < 0) || c.indexOf(a) - c.indexOf(b)); gone.forEach((i, j) => wait(j * .025).then(() => { if (!this.live) return; const g = this.items[i]; if (!g) return; const p = g.g.getWorldPosition(V3()); app.fx.burst(p.setZ(p.z + .4), 11, { colors: [g.v < 0 ? 0xff5a6a : COL[g.v % 7], 0xffffff], v: 5.5, size: .5, life: .55, kind: 2, k: 1.6 }); g.g.visible = false; if (j % 2) sfx('pop', Math.min(j, 9)); }));
    this.chain = []; await wait(.12 + gone.length * .025); if (!this.live) return;
    // gems fall down, new ones drop in from above
    const old = this.items, dead = new Set(gone), next = []; for (let x = 0; x < this.cols; x++) { const keep = []; for (let y = this.rows - 1; y >= 0; y--) { const i = y * this.cols + x; if (dead.has(i)) this.board.remove(old[i].g); else keep.push(old[i]); } let fresh = 0; for (let y = this.rows - 1; y >= 0; y--) { const i = y * this.cols + x, g = keep.shift() ?? this.make(i, (y + 1.5 + fresh++ * .4) * GAP); g.i = i; g.vy = 0; next[i] = g; } } this.items = next;
    store(); this.aim(); this.busy = false; if (this.time <= 0) this.finish();
  }
  async finish() {
    if (!this.running) return; this.running = false; this.busy = true; this.chain = []; const { app } = this, st = save.stats.build; app.ui.question(null); app.ui.say(`Time! You blasted ${this.score} gems!`, false, 'Time is up! Great blasting!'); st[0] = Math.max(st[0], this.score); st[1]++; store(); app.shake(.4);
    for (const g of this.items) { if (!this.live) return; app.fx.burst(g.g.getWorldPosition(V3()).setZ(.6), 8, { color: g.v < 0 ? 0xff5a6a : COL[g.v % 7], v: 5, size: .45, life: .6, kind: 2 }); g.g.visible = false; if (g.i % 3 === 0) sfx('pop', g.i / 3 | 0); await wait(.03); }
    if (!this.live) return; sfx('win'); app.mango.play('yay', 1.4); app.fx.confetti(V3(0, 1, 1.5), 120); await wait(1.1); if (this.live) app.win('build', this.score >= 100 ? 3 : this.score >= 45 ? 2 : 1);
  }
  update(dt) {
    const { pt, H, W } = this.frame(0), m = this.app.mango, t = this.t += dt, w = this.cols * GAP, h = this.rows * GAP, k = pt ? Math.min(W * .97 / w, H * .58 / h) : Math.min(H * .84 / h, W * .6 / w); this.board.scale.setScalar(k); this.board.position.set(pt ? 0 : W * .06, pt ? -H * .015 : -H * .045, 0); this.back.scale.set(w + .3, h + .3, 1);
    if (this.running) { const was = this.time; this.time = Math.max(0, this.time - dt); if (this.time < 10 && Math.ceil(was) !== Math.ceil(this.time)) sfx('tick'); this.clock(); if (this.time <= 0 && !this.busy) { this.finish(); } }
    const over = !this.busy && this.chain.length > 1 && this.sum === this.target, hint = !this.busy && !this.chain.length && this.running && t > this.hintAt;
    this.items.forEach((g, i) => { const p = this.cell(i), q = g.g.position, on = this.chain.includes(i); g.vy = q.y > p.y + .01 ? (g.vy || 0) - 48 * dt : 0; q.x = damp(q.x, p.x, 14, dt); q.y = Math.max(p.y, q.y + (g.vy || 0) * dt); if (q.y < p.y) q.y = p.y; q.z = damp(q.z, on ? .35 : 0, 14, dt); g.on = Math.max(0, g.on - dt * 5); const s = (on ? 1.1 + (over ? abs(sin(t * 12)) * .1 : 0) : 1) + g.on * .12 + (hint && this.path.includes(i) ? abs(sin(t * 4 - this.path.indexOf(i) * .5)) * .14 : 0); g.g.scale.setScalar(s); g.g.rotation.z = on ? sin(t * 14 + i) * .06 : 0; });
    this.links.forEach((l, i) => { const c = this.chain; l.visible = i < c.length - 1; if (!l.visible) return; const a = this.cell(c[i]), b = this.cell(c[i + 1]); l.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, .3); l.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); l.scale.set(Math.hypot(b.x - a.x, b.y - a.y), over ? 1.7 : 1, 1); });
    m.root.scale.setScalar(pt ? .82 : 1.1); m.root.position.set(pt ? -W * .22 : -W * .37, pt ? -H * .455 : -H * .37, 1); m.root.rotation.y = pt ? .2 : .55; m.look.set(pt ? .2 : .6, .6, 0); m.update(dt); this.app.dragon.update(dt, V3(pt ? W * .26 : W * .42, pt ? -H * .4 : H * .05, .8), -.4); this.sun.follow(V3(0, 0, 0));
  }
}
