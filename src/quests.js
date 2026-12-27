// Friends who show up on the islands and need help: find what they lost, solve two puzzles, get a great prize.
import { THREE, V3, glow, mesh, group, G, canvasTex, drawText, tween, wait, ease, sin, abs, rnd, clamp, TAU } from './kit.js';
import { friend, lost } from './things.js';
import { makeQuestPuzzles, FRIENDS } from './logic3.js';
import { boost, layEgg } from './rewards.js';
import { ITEMS } from './logic.js';
import { save, store } from './save.js';
import { sfx } from './audio.js';

const bang = () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 56, 50, 0, TAU); g.fill(); g.beginPath(); g.moveTo(44, 96); g.lineTo(64, 126); g.lineTo(84, 96); g.fill(); drawText(g, '!', 64, 58, 84, { fill: '#ff3d5a' }); }), transparent: true, depthTest: false, fog: false })); s.renderOrder = 15; return s; };
export class Quest {
  constructor(app, hub) { Object.assign(this, { app, hub, phase: 'wait', t: 0, clock: save.rescued ? rnd(45, 80) : 14, items: [] }); }
  /** While a friend is being helped, the usual arrows make room. */
  get on() { return this.phase === 'find' || this.phase === 'talk' || this.phase === 'puzzle'; }
  // where the arrows on the ground lead
  lead() { if (this.phase === 'find') { const P = this.hub.pos; return this.items.filter(o => !o.got).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0] ?? null; } return this.phase === 'call' || this.phase === 'puzzle' ? this.at : null; }
  // things that would stand between the camera and the friend
  hidden(p) { return this.hub.solids.reduce((n, s) => n + (s !== this.solid && s.z > p.z - .6 && s.z < p.z + 9 && abs(s.x - p.x + .7) < s.r + 1.9 - (s.z - p.z) * .1 ? 1 : 0), 0); }
  open(at, r0, r1, more = () => 0) { let best = null, low = 1e9; for (let i = 0; i < 26 && low > 0; i++) { const q = this.hub.spot(Math.random, at, r0, r1, true), v = this.hidden(q) * 3 + more(q); if (v < low) { low = v; best = q; } } return best; }
  y(p) { return this.hub.ground(p.x, p.z); }
  come(id = this.pick()) {
    const { app, hub } = this; const p = this.open(hub.pos, 4.5, 8.5, q => q.z < hub.pos.z - 1 ? 0 : 1);
    this.id = id; this.f = FRIENDS[id]; this.g = friend(id); this.at = p; this.mark = bang(); hub.scene.add(this.g, this.mark); this.solid = { ...p, r: .7 }; hub.solids.push(this.solid); this.phase = 'call'; this.t = 0; this.turn = 0; this.puff(); sfx('pop', 4); app.ui.say('Help! Over here!');
  }
  pick() { const l = Object.keys(FRIENDS), n = l.filter(k => !save.stickers.includes(k)); return (n.length ? n : l)[rnd((n.length ? n : l).length) | 0]; }
  puff() { this.app.fx.burst(V3(this.at.x, this.y(this.at) + 1, this.at.z), 36, { colors: [0xffffff, 0xffe27a, 0x8fe8ff], v: 4.5, size: .6, life: .8, kind: 2, k: 1.8 }); }
  go() { if (!this.g) return; const { hub } = this; this.puff(); sfx('whoosh'); hub.scene.remove(this.g, this.mark); hub.solids.splice(hub.solids.indexOf(this.solid), 1); this.items.forEach(o => hub.scene.remove(o.g)); this.items = []; this.g = null; this.phase = 'wait'; this.clock = rnd(60, 110); }
  leave() { this.app.ui.talkOff(); if (this.phase === 'talk') this.phase = this.was; if (this.phase === 'call') this.go(); }
  tap(ray) { if (!this.g || !['call', 'puzzle'].includes(this.phase)) return false; const y = this.y(this.at); if (!ray.intersectSphere(new THREE.Sphere(V3(this.at.x, y + 1.2, this.at.z), 1.7), V3())) return false; const { hub } = this, d = V3(hub.pos.x - this.at.x, 0, hub.pos.z - this.at.z); d.setLength(1.8); sfx('tap'); hub.walk(V3(this.at.x + d.x, 0, this.at.z + d.z)); this.asked = false; return true; }
  // The camera moves in while a friend talks.
  look() { const { hub, app } = this, a = this.at, y = this.y(a), pt = app.engine.portrait; hub.mode = 'scene'; hub.target = null; hub.v.set(0, 0, 0); app.ui.hud(false); hub.pos.set(a.x - 1.9, hub.pos.y, a.z + .7); hub.face = 2; hub.shot = { at: V3(a.x - .8, y + (pt ? .1 : .9), a.z), from: V3(a.x - .5, y + 2.7, a.z + (pt ? 9.5 : 7)), fov: 46 }; }
  back() { const { hub, app } = this; if (app.world !== hub) return; hub.mode = 'play'; app.ui.hud(true); this.dots(); }
  dots() { if (this.phase === 'find') this.app.ui.progress(this.items.filter(o => o.got).length, this.items.length); }
  async hello() {
    const { app } = this; this.was = this.phase; this.phase = 'talk'; this.look(); app.mango.play('wave', 1); sfx('pop', 2);
    if (this.was === 'puzzle') return this.solve(); const yes = await app.ui.talk(this.f.name, this.f.help, ['Yes!', 'Not now']); if (app.world !== this.hub) return; if (!yes) { this.back(); return this.go(); }
    this.phase = 'find'; this.items = [0, 1, 2].map(() => { const p = this.hub.spot(Math.random, this.at, 7, 19, true), g = lost(this.id); g.scale.setScalar(1.15); this.hub.scene.add(g); return { ...p, g, got: false }; }); this.back(); app.ui.say(this.f.find); app.mango.play('yay', 1.2);
  }
  // Everything is found: the friend hops over to Mango.
  async found() {
    const { app, hub } = this; this.was = 'puzzle'; this.phase = 'talk'; await wait(.9); if (app.world !== hub || hub.mode !== 'play') { this.phase = 'puzzle'; return; } this.puff(); const p = this.open(hub.pos, 2.4, 6); Object.assign(this.at, p); Object.assign(this.solid, p); this.puff(); sfx('jump'); await wait(.4); if (app.world !== hub) return; this.look();
    await app.ui.talk(this.f.name, this.f.thanks, ['OK!']); if (app.world === hub) this.solve();
  }
  async solve() {
    const { app, hub } = this; this.puzzles ??= makeQuestPuzzles(save.age); while (this.puzzles.length) { const ok = await app.ui.puzzle(this.puzzles[0], this.f.name, this.g); if (app.world !== hub) return; if (!ok) { this.phase = 'puzzle'; this.asked = true; return this.back(); } this.puzzles.shift(); } this.puzzles = null; this.prize();
  }
  async prize() {
    const { app, hub } = this, first = !save.stickers.includes(this.id), it = ITEMS.find(i => i.id === this.f.gift), coins = Math.round((first ? 800 : rnd(8, 13) * 50) * boost(save, 'quest') / 10) * 10, P = V3(this.at.x, this.y(this.at) + 1.5, this.at.z); save.rescued++; app.note('quest'); app.mango.play('yay', 3); sfx('win'); app.fx.confetti(P, 160); app.fx.burst(P, 60, { colors: [0xffd23f, 0xff5fa8, 0x5ad8ff], v: 8, size: .6, life: 1.4, kind: 2, k: 2 }); this.turn = 1; app.ui.epic('HERO!'); await wait(1.5); if (app.world !== hub) return;
    app.rain(coins, P, true); let what = null; if (first && !save.owned.includes(it.id)) { save.owned.push(it.id); what = { id: it.id, name: it.name }; } else if (Math.random() < .4 && layEgg(save)) what = { id: 'egg', name: 'Mystery egg' }; store();
    await app.ui.prize({ title: 'You are a hero!', what, coins, line: what ? what.id === 'egg' ? 'A mystery egg! Win three games to hatch it.' : 'You got a very rare prize!' : 'Thank you for your help!' }); if (first) await app.sticker(this.id, 'A new friend!'); if (app.world !== hub) return; this.phase = 'call'; this.go(); this.back();
  }
  update(dt) {
    const { app, hub } = this, P = hub.pos; this.t += dt; const t = this.t;
    if (this.phase === 'wait') { if (hub.mode === 'play' && !hub.guide && save.keys.length && save.age !== null && !app.busy && !app.ui.sheet() && (this.clock -= dt) < 0) this.come(); return; }
    const p = this.at, y = this.y(p), g = this.g, call = this.phase === 'call' || this.phase === 'puzzle'; if (!g) return; const k = clamp(t * 3); g.scale.setScalar((this.id === 'rexy' ? .82 : .95) * ease.back(k)); g.position.set(p.x, y + abs(sin(t * (call ? 5 : 3))) * (this.turn ? .9 : call ? .45 : .08), p.z); const d = Math.atan2(P.x - p.x, P.z - p.z) - g.rotation.y; g.rotation.y += Math.atan2(sin(d), Math.cos(d)) * Math.min(1, dt * 8) + this.turn * dt * 9; g.userData.wings?.forEach((w, i) => { w.rotation.y = sin(t * 18) * (i ? .6 : -.6); });
    this.mark.visible = call; this.mark.position.set(p.x, y + 3.25 + sin(t * 5) * .14, p.z); this.mark.scale.setScalar(1.25 + sin(t * 8) * .1); if (call && Math.random() < dt * 8) app.fx.emit(p.x + rnd(-1, 1), y + rnd(2.5), p.z, { v: .2, vy: .8, color: 0xffe27a, size: .35, life: .9, kind: 2, k: 2 });
    if (hub.mode !== 'play') return; const near = Math.hypot(P.x - p.x, P.z - p.z); if (near > 4) this.asked = false; if (call && near < 2.35 && !this.asked && t > .6 && !app.ui.sheet()) return void this.hello(); if (this.phase === 'call' && t > 75 && near > 6) return this.go();
    if (this.phase !== 'find') return; for (const o of this.items) { if (o.got) continue; const oy = this.y(o); o.g.position.set(o.x, oy + .15 + sin(t * 2.4 + o.x) * .14, o.z); o.g.rotation.y = t * 1.2; if (Math.random() < dt * 7) app.fx.emit(o.x + rnd(-.5, .5), oy + rnd(3.4), o.z, { v: .15, vy: 1.1, color: 0xfff0a0, size: .32, life: 1, kind: 2, k: 2 }); if (Math.hypot(P.x - o.x, P.z - o.z) < 1.35) { o.got = true; hub.scene.remove(o.g); const n = this.items.filter(x => x.got).length; sfx('unlock'); app.fx.burst(V3(o.x, oy + 1, o.z), 40, { colors: [0xffe27a, 0xffffff], v: 5, size: .5, life: 1, kind: 2, k: 2 }); app.mango.play('yay', .9); app.earn(10, V3(o.x, oy + 1, o.z)); this.dots(); app.ui.pop(`${n} of 3`, ''); if (n === 3) return void this.found(); } }
  }
}
