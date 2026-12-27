// The battle at Shadow Castle. Four rounds: a storm of math, find the real king, break the word shield, and a beam fight
// where all of Mango's friends come to help. Mango can be knocked about, but never loses.
import { THREE, V3, std, glow, mesh, group, G, lerp, damp, clamp, sin, cos, abs, PI, TAU, rnd, wait, tween, ease, wordTile, drop } from './kit.js';
import { makeQuestion } from './logic.js';
import { makeHunt } from './logic2.js';
import { shuffle } from './logic.js';
import { Mini } from './minis.js';
import { LAND_AIR, dawn, makeKing, makeImp, makePenguin, makeSnowman, makeBlob } from './lands.js';
import { save, store } from './save.js';
import { sfx, setTheme, pump } from './audio.js';

const STOP = Symbol('left the battle'), COL = [0xff5d8f, 0x2aa9ff, 0xffa62b];
export class Boss extends Mini {
  constructor(app) {
    super(app, { body: LAND_AIR.star.sky, uniforms: LAND_AIR.star.uniforms, size: 13 }); this.king = makeKing(); this.scene.add(this.king.g); this.beams = [0x7df4ff, 0xffd23f, 0xff5fb0, 0x5dff9a, 0xff8a3a].map(c => this.beam(c)); this.dark = this.beam(0xb04aff);
    this.pals = [makePenguin(), makeSnowman(.8), makeBlob(0x37c978), makeImp(0xff7ab0)]; this.pals.forEach(p => { p.visible = false; this.scene.add(p); }); this.fakes = [0, 1, 2].map(() => { const g = makeImp(0x4a2a90); g.visible = false; this.scene.add(g); return g; }); this.crown = this.king.crown.clone(); this.scene.add(this.crown); this.small = makeImp(0x7a4dd8); this.scene.add(this.small);
    this.orb = mesh(G.sphere(.5, 26), glow(0xc05aff, 2), 0, -90, 0, { cast: false, recv: false }); this.clash = mesh(G.sphere(.55, 26), glow(0xffffff, 2.2), 0, -90, .4, { cast: false, recv: false }); this.scene.add(this.orb, this.clash);
  }
  beam(c) { const m = mesh(G.cyl(.17, .17, 1, 14), glow(c, 2, { transparent: true, opacity: .92 }), 0, -90, .3, { cast: false, recv: false }); m.visible = false; this.scene.add(m); return m; }
  link(m, a, b, w = 1) { const d = b.clone().sub(a), l = d.length(); m.visible = l > .05; if (!m.visible) return; m.position.copy(a).addScaledVector(d, .5); m.scale.set(w, l, w); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); }
  enter() {
    this.start('boss', 1); this.id = (this.id || 0) + 1; dawn.value = 0; Object.assign(this, { hp: 1, hits: 0, items: [], charge: 0, charging: false, mode: '', kingUp: 0, hurt: 0, p: 0, zap: 0, orbit: 0 }); this.king.g.visible = true; this.crown.visible = this.small.visible = false; this.pals.forEach(p => { p.visible = false; p.userData.k = 0; }); this.fakes.forEach(f => { f.visible = false; }); this.beams.forEach(b => { b.visible = false; }); this.dark.visible = false; this.orb.position.y = this.clash.position.y = -90; this.life();
    this.play(this.id).catch(e => { if (e !== STOP) throw e; });
  }
  clear() { this.items?.forEach(i => drop(i.g)); this.items = []; }
  exit() { this.id++; pump(0); super.exit(); }
  life() { this.app.ui.timer(this.hp, true); }
  hurtKing(n, at) { this.hp = Math.max(0, this.hp - n); this.hurt = 1; this.life(); this.app.shake(.3); sfx('boom'); this.app.fx.burst(at ?? this.chest(), 40, { colors: [0xc05aff, 0xff5fb0, 0xffffff], v: 7, size: .7, life: .9, kind: 2, k: 2 }); }
  ouch(line = '') { const { app } = this; this.hits++; app.miss(); app.shake(.35); sfx('bad'); sfx('crack'); app.mango.play('no', .9); app.fx.burst(app.mango.root.position.clone().add(V3(0, 1, .6)), 26, { colors: [0xc05aff, 0x5a2a90], v: 5, size: .6, life: .7 }); if (line) app.ui.pop('', line); }
  chest() { return this.king.g.localToWorld(V3(0, 3.4, 1.6)); }
  hand() { const r = this.app.mango.root; return V3(r.position.x + .3, r.position.y + 1.2 * r.scale.x, 1.6); }
  // one shot of light from Mango to the king
  async shoot(k = 0) { this.zap = 1; this.zapK = k; sfx('zap'); sfx('power', 3); await tween(.22, t => { this.reach = t; }, ease.lin); }
  /** Tiles to tap. Resolves when all the right ones are gone. */
  tiles(list, place, w) { return new Promise(done => { this.clear(); this.place = place; this.items = list.map(({ s, ok }, i) => { const g = wordTile(s, COL[i % 3], w); g.position.copy(this.king.hands[i % 2].getWorldPosition(V3())); g.scale.setScalar(.2); this.scene.add(g); return { g, i, ok, gone: 0 }; }); this.done = done; this.busy = false; }); }
  pointer(type, ray) {
    if (type !== 'down') return; if (this.mode === 'clash') { this.p += .019; this.pump = 1; sfx('pop', Math.min(10, this.p * 11 | 0)); this.app.mango.bump(3); return; } if (this.busy) return;
    if (this.mode === 'hide') { const i = this.fakes.findIndex(f => ray.distanceToPoint(f.position.clone().add(V3(0, .9 * f.scale.x, 0))) < 1.05 * f.scale.x); if (i >= 0) { this.busy = true; this.done(i); } return; }
    let best = null, bd = 1.05; for (const o of this.items) if (!o.gone) { const d = ray.distanceToPoint(o.g.position); if (d < bd) { bd = d; best = o; } } if (!best) return;
    if (!best.ok) { best.gone = .01; return this.ouch(); } best.gone = .01; const at = best.g.position.clone(); this.app.fx.burst(at, 20, { colors: [0xffd23f, 0xffffff], v: 5, size: .45, life: .6, kind: 2, k: 2 }); sfx('good', this.combo = (this.combo || 0) + 1); if (this.items.some(o => o.ok && !o.gone)) { this.app.hit(at, 1); return; } this.busy = true; this.charging = false; this.app.hit(at, 3); this.done();
  }
  onkey(k) { if (this.mode === 'clash' && k === ' ') this.pointer('down'); }
  async play(id) {
    const { app } = this, on = () => { if (!this.live || this.id !== id) throw STOP; }, W = async s => { await wait(s); on(); }, say = (...a) => app.ui.say(...a), pt = () => app.engine.portrait;
    // the king rises
    await W(.7); say('Who dares to enter my castle?'); sfx('roar'); await tween(1.8, t => { this.kingUp = ease.out(t); }, ease.lin); on(); app.shake(.4); await W(1.3); say('Be brave, Mango! Take back the light!'); app.mango.play('yay', 1.4); await W(2.2);
    // 1. a storm of math
    for (let i = 0; i < 5; i++) { const q = makeQuestion(save.age, i % 3, 0); app.ui.question({ ...q, label: q.label ?? 'Round 1', text: q.text }); this.charge = 0; this.charging = true; this.mode = 'math'; await this.tiles(q.options.map(s => ({ s, ok: s === q.answer })), j => { const { H, W: w } = this.dims(); return V3((j - 1) * (pt() ? w * .3 : 2.6), pt() ? -H * .2 : -H * .25, 1.5); }, pt() ? 1.95 : 2.3); on(); app.ui.answer(q.answer); await this.shoot(i % 3); on(); this.hurtKing(.08); await W(.55); }
    // 2. which one is real?
    this.clear(); app.ui.question(null); this.mode = ''; say('You will never find me!', false, 'You will never find me!'); await W(.6); sfx('whoosh'); await tween(.7, t => { this.kingUp = 1 - t; }); on(); this.king.g.visible = false; const home = i => V3((i - 1) * (pt() ? 2.05 : 2.9), pt() ? .1 : -.6, 1), slot = [0, 1, 2]; this.fakes.forEach((f, i) => { f.visible = true; f.position.copy(home(i)); f.scale.setScalar(.01); }); await tween(.4, t => this.fakes.forEach(f => f.scale.setScalar(Math.max(.01, 1.05 * ease.back(t)))), ease.lin); on();
    for (let n = 0; n < 3;) {
      const real = Math.random() * 3 | 0, c = this.crown, top = f => f.position.clone().add(V3(0, 2.25, 0)); app.ui.question({ label: 'Round 2', text: 'Watch the crown!', count: 0 }); c.visible = true; c.scale.setScalar(.7); await tween(.6, t => c.position.copy(top(this.fakes[real])).add(V3(0, (1 - t) * 3, 0))); on(); sfx('unlock'); await W(.7); await tween(.3, t => c.scale.setScalar(Math.max(.01, .7 * (1 - t)))); on(); c.visible = false;
      for (let k = 0; k < 6; k++) { const [a, b] = shuffle([0, 1, 2]), A = this.fakes[a], B = this.fakes[b], pa = home(slot[a]), pb = home(slot[b]); sfx('whoosh'); await tween(.36 - n * .03, t => { const s = sin(t * PI) * 1.3; A.position.lerpVectors(pa, pb, t); A.position.z += s; B.position.lerpVectors(pb, pa, t); B.position.z -= s; B.position.y += s * .7; }); on(); [slot[a], slot[b]] = [slot[b], slot[a]]; }
      app.ui.question({ label: 'Tap one!', text: 'Who is the king?', count: 0 }); this.mode = 'hide'; const pick = await new Promise(r => { this.done = r; this.busy = false; }); on(); this.mode = ''; c.visible = true; c.scale.setScalar(.7); c.position.copy(top(this.fakes[real])); if (pick === real) { n++; const at = this.fakes[real].position.clone().add(V3(0, 1, .8)); app.hit(at, 4); this.target = at; await this.shoot(n); on(); this.target = null; this.hurtKing(.06, at); } else { this.ouch('Over here!'); this.fakes[real].userData.laugh = 1; } await W(.9); c.visible = false;
    }
    await tween(.3, t => this.fakes.forEach(f => f.scale.setScalar(Math.max(.01, 1.05 * (1 - t))))); on(); this.fakes.forEach(f => { f.visible = false; }); this.king.g.visible = true; await tween(.7, t => { this.kingUp = ease.back(t); }, ease.lin); on(); sfx('roar'); app.shake(.35);
    // 3. the word shield
    for (const [n, r] of makeHunt(save.age).slice(0, 2).entries()) { say('Break the word shield!', n > 0); const list = shuffle([...shuffle(r.good).slice(0, 3).map(s => ({ s, ok: true })), ...shuffle(r.bad).slice(0, 3).map(s => ({ s, ok: false }))]); app.ui.question({ label: 'Round 3: tap the', text: r.text, count: 0 }); this.charge = 0; this.charging = true; this.mode = 'words'; await this.tiles(list, j => { const { H, W: w } = this.dims(), a = this.orbit + j / 6 * TAU; return V3(cos(a) * (pt() ? w * .27 : 4.3), -H * .02 + sin(a) * (pt() ? H * .19 : H * .27), 2 + sin(a) * -.4); }, pt() ? 2.05 : 2.5); on(); this.items.forEach(o => { o.gone ||= .01; }); await this.shoot(n + 1); on(); this.hurtKing(.11); await W(.7); }
    // 4. light against dark
    this.clear(); this.charging = false; app.ui.question(null); say('This is my biggest power!'); sfx('roar'); app.shake(.4); await W(1.6); app.ui.question({ label: 'Push the light!', text: '<b>Tap! Tap! Tap!</b>', count: 0 }); this.p = .34; this.ct = 0; this.busy = false; this.mode = 'clash'; pump(2); let came = 0; const cheer = ['Your friends are here to help!', '', '', 'All together now!'];
    while (this.p < 1) { await W(.05); this.ct += .05; const k = this.ct > 2.2 + came * 2.1 || this.p > .5 + came * .11; if (k && came < 4) { const f = this.pals[came]; f.visible = true; f.userData.k = 0; app.fx.confetti(f.position.clone(), 20); sfx('good', came * 2); if (cheer[came]) say(cheer[came]); came++; } this.p = Math.max(.2, this.p + .05 * (came * .017 + (this.ct > 12 ? .09 : 0) - .035)); this.friends = came; }
    // the light wins
    this.mode = ''; this.p = 1; this.busy = true; app.ui.question(null); this.hp = 0; this.life(); sfx('boom'); sfx('win'); app.shake(.6); await tween(.7, t => { app.engine.fx.flash = t * .85; this.hurt = 1; }); on(); this.king.g.visible = false; this.dark.visible = false; this.beams.forEach(b => { b.visible = false; }); this.clash.position.y = -90; pump(0); setTheme('star'); for (let i = 0; i < 5; i++) app.fx.burst(V3(rnd(-3, 3), rnd(0, 4), 1), 40, { colors: [0xffd23f, 0xff5fb0, 0x7df4ff, 0xffffff], v: 8, size: .8, life: 1.6, kind: 2, k: 2 });
    save.won = true; store(); tween(1.1, t => { app.engine.fx.flash = .85 * (1 - t); }); tween(3.5, t => { dawn.value = t; }); this.pals.forEach(p => { p.userData.yay = 1; }); app.mango.play('yay', 2); await W(1.6);
    // under all that smoke he is quite small
    this.small.visible = this.crown.visible = true; this.crown.scale.setScalar(.62); await tween(1.7, t => { const y = lerp(this.dims().H * .55, -.4, ease.out(t)); this.small.position.set(sin(t * 7) * .5 * (1 - t), y, 1.5); this.crown.position.copy(this.small.position).add(V3(.12, 1.95, 0)); this.crown.rotation.z = -.2; }, ease.lin); on(); sfx('pop', 2); await W(.5); say('I am sorry. I was just lonely.'); await W(3); say('Then come and dance with us!'); app.mango.play('wave', 1.8); await W(2.6); app.go('star', 'boss');
  }
  update(dt) {
    const { pt, H, W } = this.frame(.4), { app, king: K } = this, m = app.mango, t = this.t += dt, s = pt ? .76 : .56, feet = pt ? -2.3 : -2.05; this.hurt = Math.max(0, this.hurt - dt * 1.8); this.orbit += dt * .22; this.zap = Math.max(0, this.zap - dt * 2.6); this.pump = Math.max(0, (this.pump || 0) - dt * 6); const shiver = this.mode === 'clash' ? .05 + this.p * .12 : this.hurt * .2;
    K.g.scale.setScalar(s); K.g.position.set(sin(t * .8) * .35 + rnd(-1, 1) * shiver, feet - (1 - this.kingUp) * (H * .5 + 6) + sin(t * 1.6) * .14, -1.5 - this.hurt * .7); K.hurt.value = this.hurt * .8; K.head.rotation.set(this.hurt * -.35 + (this.mode === 'clash' ? .15 : 0), sin(t * .9) * .14, sin(t * 1.3) * .06); K.mouth.scale.set(1, 1 + sin(t * 5) * .12 + (this.mode === 'clash' ? .5 : 0), 1); const ch = this.charge; K.hands.forEach((h, i) => { const q = i ? 1 : -1; h.position.set(q * lerp(3.4, 1.35, ch), lerp(2.6, 6.6, ch * ch) + sin(t * 2 + i * 2) * .22, 1.4); h.rotation.z = q * (.25 + sin(t * 2 + i) * .12 - ch * .7); });
    // he gathers a dark ball; answer before it is full
    if (this.charging) { this.charge = Math.min(1, ch + dt / 26); this.orb.position.copy(K.g.localToWorld(V3(0, 7.6, 1.6))); this.orb.scale.setScalar(.2 + this.charge * 1.2 + sin(t * 14) * .05); if (this.charge >= 1) { this.charge = 0; this.ouch(); } } else { this.charge = damp(ch, 0, 6, dt); this.orb.position.y = -90; }
    this.items.forEach(o => { if (o.gone) { o.gone += dt * 4; o.g.scale.setScalar(Math.max(.01, 1 - o.gone)); return; } o.g.position.lerp(this.place(o.i), 1 - Math.exp(-8 * dt)); o.g.scale.setScalar(damp(o.g.scale.x, 1, 8, dt)); o.g.rotation.z = sin(t * 2 + o.i * 2) * .04; });
    this.fakes.forEach((f, i) => { const u = f.userData; u.laugh = Math.max(0, (u.laugh || 0) - dt); f.rotation.z = u.laugh ? sin(t * 26) * .2 : sin(t * 3 + i) * .05; });
    m.root.scale.setScalar(pt ? 1.05 : 1.1); m.root.position.set(pt ? 0 : -W * .3, -H * (pt ? .43 : .42), 1); m.root.rotation.y = this.small.visible ? (pt ? .1 : .6) : pt ? PI * .86 : PI * .7; m.look.set(pt ? 0 : .3, .6, 0); m.update(dt); app.dragon.update(dt, V3(pt ? W * .2 : -W * .38, -H * (pt ? .31 : .08), 1.2), pt ? PI : 2);
    const a = this.hand(), b = this.target ?? this.chest(); if (this.mode === 'clash') { const L = b.clone().lerp(a, 1 - clamp(this.p)); this.clash.position.copy(L).setZ(1.2); this.clash.scale.setScalar(1 + this.pump * .35 + sin(t * 30) * .08); this.link(this.dark, b, L, 1.6); this.beams.forEach((q, i) => { const f = i ? this.pals[i - 1] : null; if (f && !f.visible) { q.visible = false; return; } this.link(q, f ? f.position.clone().add(V3(0, 1.1 * f.scale.x, .6)) : a, L, i ? 1 : 1.6 + this.pump * .5); }); if (Math.random() < dt * 40) app.fx.emit(L.x, L.y, 1.4, { v: 5, color: [0x7df4ff, 0xffd23f, 0xff5fb0][Math.random() * 3 | 0], size: .5, life: .5, kind: 2, k: 2 }); app.shakeSoft?.(); }
    else this.beams.forEach((q, i) => { if (this.zap && i === this.zapK % 5) this.link(q, a, a.clone().lerp(b, this.reach ?? 1), 1.8 * this.zap); else q.visible = false; });
    this.pals.forEach((p, i) => { if (!p.visible) return; const u = p.userData, x = pt ? [-2.35, 2.35, -1.45, 1.45][i] : [-1.6, .3, 2.2, 4.1][i]; u.k = Math.min(1, u.k + dt * 2.4); p.scale.setScalar((pt ? .62 : .72) * Math.max(.01, ease.back(u.k)) * (i === 1 ? .8 : 1)); p.position.set(x, -H * (pt ? (i > 1 ? .465 : .39) : .43) + (u.yay ? abs(sin(t * 6 + i)) * .6 : abs(sin(t * 9 + i)) * .1), i > 1 ? 1.6 : .6); p.rotation.y = u.yay ? sin(t * 3 + i) * .4 : PI - x * .15; });
    if (Math.random() < dt * 8) app.fx.emit(rnd(-W / 2, W / 2), -H / 2, -1, { v: .3, vy: 1.8, color: dawn.value > .5 ? 0xffe9a0 : 0xa04aff, size: .35, life: 4, drag: .1, k: 1.5 }); this.sun.follow(V3(0, 0, 0));
  }
}
