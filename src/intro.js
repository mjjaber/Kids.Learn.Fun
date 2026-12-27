// The opening: a locked magic door, five keys, and games that give them. Then a pointing hand teaches walking and playing.
// arrive() is the first look at each new island.
import { THREE, V3, std, mesh, group, G, glow, textTex, tween, ease, lerp, sin, cos, abs, PI, TAU } from './kit.js';
import { PLACES, bubbleMat } from './hub.js';
import { makeKey } from './door.js';
import { save, store } from './save.js';
import { sfx, talking, hush } from './audio.js';
const $ = id => document.getElementById(id);

function film(app, h) {
  const m = app.mango, pt = () => app.engine.portrait, o = { off: false, pt }; let stop; const stopped = new Promise(r => { stop = r; });
  o.run = (d, fn = () => {}, e) => o.off ? null : Promise.race([tween(d, t => { if (!o.off) fn(t); }, e), stopped]);
  // Hold a picture for as long as the words need.
  o.hold = async s => { await o.run(s); for (let i = 0; i < 25 && !o.off && talking(); i++) await o.run(.1); };
  o.shot = (at, land, port, fov) => { h.shot = { at, from: pt() ? port ?? land : land, fov }; }; o.cut = () => { h.snap = true; };
  o.stand = (x, z, face) => { h.pos.set(x, h.ground(x, z), z); h.v.set(0, 0, 0); h.face = face; m.root.rotation.y = face; };
  h.story = true; h.mode = 'scene'; h.target = h.goal = null; h.near = null; app.ui.hud(false); app.ui.cine(true, () => { o.off = true; stop(); });
  o.done = () => { m.look.set(0, 0, 0); o.stand(0, 7, 0); o.cut(); h.story = false; h.mode = 'play'; app.ui.cine(false); app.ui.hud(true); hush(); }; return o;
}
export async function story(app) {
  const h = app.worlds.hub, m = app.mango, fx = app.fx, props = group(), F = film(app, h), { run, hold, shot, cut: snap, stand, pt } = F, gate = h.gate, g = h.goal0;
  h.guide = null; h.scene.add(props); h.scene.remove(app.dragon.root); gate.show([]); gate.open = 0;

  // 1. Hello
  stand(0, 7, .15); shot(V3(0, 1.25, 6.2), V3(-.9, 1.7, 13.6), V3(0, 1.9, 13), pt() ? 50 : 40); m.play('wave', 2.4); if (!F.off) app.ui.say('Hi! I am Mango!'); await hold(2.3);
  // 2. The camera lifts off and shows the whole island
  if (!F.off) { sfx('whoosh'); m.play('yay', 1.4); app.ui.say("This is my island. Let's explore!"); }
  await run(3.4, t => { const a = lerp(0, .75, t), r = lerp(12, pt() ? 47 : 37, t); h.shot = { at: V3(0, 1, lerp(6, -4, t)), from: V3(sin(a) * r, lerp(2, pt() ? 27 : 19, t), cos(a) * r - 4 + (1 - t) * 4), fov: pt() ? 62 : 48 }; }); await hold(.5);
  // 3. The magic door, and a peek at what is behind it
  if (!F.off) { stand(g.x - (pt() ? 1.7 : 3.9), g.z + (pt() ? 5.6 : 2.4), 2.3); m.look.set(.5, .6, 0); shot(V3(0, 3, g.z), V3(1.4, 2.6, g.z + 12), V3(.6, 3.4, g.z + 17)); snap(); app.ui.say('Look! A magic door!'); } await run(.9); if (!F.off) { gate.shake = 1; sfx('locked'); m.bump(5); } await hold(1);
  if (!F.off) { shot(V3(0, 3, g.z), V3(0, 3, g.z + 8), V3(0, 3.2, g.z + 12.5)); app.ui.say('A whole new world is behind it!'); sfx('whoosh'); m.look.set(0, .6, 0); } await run(1.1, t => { gate.open = .3 * t; }); if (!F.off) for (let i = 0; i < 26; i++) fx.emit(sin(i) * 1.3, 1 + i * .15, g.z + 1, { v: .8, vz: 2.5, color: i % 2 ? 0x7dffe0 : 0xd9a8ff, size: .45, life: 1.6, kind: 2, k: 2 }); await hold(1.2); await run(.35, t => { gate.open = .3 * (1 - t); }); if (!F.off) { gate.open = 0; gate.shake = .4; sfx('locked'); }
  // 4. The locks
  if (!F.off) { shot(V3(0, 4.4, g.z), V3(0, 3.6, g.z + 8.6), V3(0, 3.8, g.z + 13)); app.ui.say('It is locked. We need five keys!'); } await run(.9); const ghosts = [];
  for (let i = 0; i < 5; i++) { if (F.off) break; const k = makeKey([0xff4f9a, 0x12a8ff, 0xff9d0a, 0xff4f9a, 0x12a8ff][i]), p = gate.at(i); ghosts.push(k); props.add(k); k.position.copy(p).z += .5; sfx('pop', i); fx.burst(k.position, 9, { color: 0xffd23f, v: 2.5, size: .35, life: .7, kind: 2, k: 2 }); run(.4, t => k.scale.setScalar(.5 * ease.back(t)), ease.lin); await run(.34); }
  await hold(.9); await run(.3, t => ghosts.forEach(k => k.scale.setScalar(Math.max(.01, .5 * (1 - t))))); ghosts.forEach(k => props.remove(k));
  // 5. The games: numbers, letters and shapes tumble out
  const things = { math: ['1', '2', '3'], words: ['A', 'B', 'C'], build: [0, 1, 2] }, lines = [() => { app.ui.say('How do we get keys?'); }, () => { app.ui.say('Play games! Every game has a key!'); }, () => {}];
  for (const [n, k] of Object.keys(things).entries()) {
    if (F.off) break; const p = PLACES[k], y = h.ground(p.x, p.z), s = Math.sign(p.x) || 1; stand(p.x - s * 2.1, p.z + 2.7, s * .5); shot(V3(p.x - s * .5, y + 2.2, p.z), V3(p.x - s * 1.6, y + 2.9, p.z + 9.4), V3(p.x - s * .5, y + 3.2, p.z + 11.5)); snap(); h.noBadge = k; m.play('yay', 1.5); sfx(n ? 'pop' : 'whoosh', n * 3); lines[n]();
    const col = [0xff5d8f, 0xffc83d, 0x2aa9ff], out = things[k].map((v, i) => k === 'build' ? mesh([G.box(.95, .95, .95, .12), G.cone(.62, 1.1), G.sphere(.6, 28)][i], std(col[i], { rough: .3, rim: .6 }), 0, -50, 0) : mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: textTex(v, '#ffffff', k === 'math' ? '#c2185b' : '#0b6fc2'), transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0, -50, 0, { cast: false, recv: false })); out.forEach(o => props.add(o));
    fx.burst(V3(p.x, y + 2, p.z + .5), 26, { colors: [p.c, p.c2, 0xffffff], v: 4.5, size: .4, life: .9, kind: 2, k: 1.8 });
    await run(1.75, t => out.forEach((o, i) => { const q = Math.min(1, Math.max(0, t * 2.1 - i * .22)), b = ease.back(q); o.scale.setScalar(Math.max(.01, b * (t > .88 ? (1 - t) / .12 : 1))); o.position.set(p.x + (i - 1) * 1.75 * b, y + 2 + b * 1.9 - abs(i - 1) * .5 * b + sin(t * 9 + i) * .1, p.z + .3 + b * 1.1); if (k === 'build') o.rotation.set(t * 3 + i, t * 4, 0); else o.rotation.z = sin(t * 8 + i * 2) * .16; }), ease.lin); out.forEach(o => props.remove(o)); if (n) await hold(.05);
  }
  h.noBadge = null;
  // 6. A win sends a key to the door
  const p = PLACES.math, a = V3(p.x, 2, p.z + .5), b = gate.at(0), key = makeKey(p.c);
  if (!F.off) { stand(g.x - (pt() ? 1.9 : 3.9), g.z + (pt() ? 5.2 : 2.4), 2.3); shot(V3(0, 3, g.z), V3(0, 4.2, g.z + 11.5), V3(0, 5, g.z + 17)); snap(); app.ui.say('You get a key when you win!'); props.add(key); key.position.copy(a); } await run(.6); if (!F.off) sfx('whoosh');
  await run(1.5, t => { key.position.copy(a).lerp(b, t).add(V3(0, sin(t * PI) * 2.5, sin(t * PI) * 2)); key.rotation.y = t * TAU * 2; key.scale.setScalar(1.1 - .7 * t * t); for (let i = 0; i < 2; i++) fx.emit(key.position.x, key.position.y, key.position.z, { v: .5, color: i ? p.c : 0xffd23f, size: .6, life: .7, k: 2 }); }); props.remove(key);
  if (!F.off) { gate.fill(0, p.c); gate.shake = .5; sfx('unlock'); m.play('yay', 1.4); fx.burst(b.setZ(b.z + .3), 40, { colors: [p.c, p.c2, 0xffd23f], v: 5, size: .45, life: 1.2, kind: 2, k: 2 }); } await hold(1.2);
  if (!F.off) app.ui.say('Five keys open the magic door!'); for (let i = 1; i < 5; i++) { if (F.off) break; await run(.28); if (!F.off) { gate.fill(i, [0, 0x12a8ff, 0xff9d0a, 0xff4f9a, 0x12a8ff][i]); sfx('good', i); } } await hold(1);

  // Put everything back the way the player's own game has it.
  h.scene.remove(props); h.scene.add(app.dragon.root); app.dragon.p.set(1.4, 2, 6.5); gate.show(h.won.map(k => PLACES[k].c)); gate.open = h.opened ? 1 : 0; gate.shake = 0; F.done(); h.guide = new Guide(app, h);
}

export async function arrive(app) {
  const h = app.home, m = app.mango, fx = app.fx, F = film(app, h), { run, hold, shot, cut, stand, pt } = F, g = h.goal0, b = h.places.back;
  save.seen.push(h.key); store(); stand(b.x - .4, b.z + 3, .3); shot(V3(b.x - 3, 3, b.z - 4), V3(b.x + 2, 4, b.z + 11), V3(b.x + 1, 5, b.z + 15)); cut(); await run(.8); if (!F.off) { m.play('yay', 1.5); app.ui.say(h.W.hello[0]); } await hold(2); if (h.king && !F.off) { stand(-2.4, 3, PI); shot(V3(0, 14, -140), V3(0, 6, -9), V3(0, 7, -6), app.engine.portrait ? 38 : 24); cut(); sfx('roar'); app.shake(.2); }
  if (!F.off) app.ui.say(h.W.hello[1]); await run(4.2, t => { const a = lerp(.5, -.45, t), r = lerp(pt() ? 34 : 26, pt() ? 42 : 33, t); h.shot = { at: V3(0, 1, -5), from: V3(sin(a) * r, lerp(7, pt() ? 21 : 13, t), cos(a) * r - 4), fov: pt() ? 62 : 50 }; if (t < .05) h.snap = true; }); await hold(.3);
  if (!F.off) { app.ui.say('New games are hiding here!'); } for (const [i, k] of h.order.entries()) { if (F.off) break; const p = h.places[k], y = h.ground(p.x, p.z); if (i > 2) continue; stand(p.x - 2, p.z + 2.6, .6); shot(V3(p.x, y + 2.3, p.z), V3(p.x - 1, y + 3, p.z + 8.5), V3(p.x, y + 3.4, p.z + 11.5)); cut(); sfx('pop', i * 2); m.play('yay', 1); fx.burst(V3(p.x, y + 2, p.z + .5), 26, { colors: [p.c, p.c2, 0xffffff], v: 4.5, size: .4, life: .9, kind: 2, k: 1.8 }); await run(1.15); }
  if (!F.off) { stand(g.x - (pt() ? 1.9 : 3.9), g.z + (pt() ? 5.4 : 2.4), 2.3); shot(V3(0, 2.6, g.z), V3(.6, 3.6, g.z + 11), V3(.2, 4.4, g.z + 16)); cut(); app.ui.say(h.W.knock); } await run(1); if (!F.off) { h.gate.shake = 1.2; sfx('locked'); } await hold(2.4); F.done(); h.check();
}

// Two things to learn by doing: tap the ground to walk, tap a game to play.
class Guide {
  constructor(app, hub) {
    Object.assign(this, { app, hub, step: 'walk', t: 0, idle: 0, from: hub.pos.clone(), spot: V3(app.engine.portrait ? -3.1 : -4.2, 0, 4.8) }); this.spot.y = hub.ground(this.spot.x, this.spot.z);
    this.ring = group(mesh(new THREE.RingGeometry(.75, .98, 48).rotateX(-PI / 2), glow(0xffd21f, 1.5, { transparent: true, depthWrite: false }), 0, .35, 0, { cast: false, recv: false }), mesh(new THREE.RingGeometry(.3, .45, 40).rotateX(-PI / 2), glow(0xffffff, 1.4, { transparent: true, depthWrite: false }), 0, .36, 0, { cast: false, recv: false })); this.ring.position.copy(this.spot); hub.scene.add(this.ring); app.ui.say('Now you try! Tap the ground to walk.');
  }
  update(dt) {
    const { app, hub } = this, P = hub.pos, t = this.t += dt; if (hub.mode !== 'play') return app.ui.hand(null); this.idle += dt;
    if (this.step === 'walk') {
      this.ring.children[0].scale.setScalar(1 + sin(t * 5) * .12); app.ui.hand(hub.target ? null : this.spot, app.engine.camera); if (this.idle > 9 && !hub.target) { this.idle = 0; app.ui.say('Tap the ground to walk!'); }
      if (Math.hypot(P.x - this.spot.x, P.z - this.spot.z) < 1 || (P.distanceTo(this.from) > 2.5 && !hub.target)) { this.step = 'cheer'; this.idle = 0; hub.scene.remove(this.ring); app.ui.hand(null); app.mango.play('yay', 1.3); sfx('good', 2); app.earn(5, P.clone().setY(P.y + 1.5)); app.fx.confetti(P.clone().setY(P.y + 2), 50); app.ui.say('Great job!'); }
    } else if (this.step === 'cheer') { if (this.idle > 1.7) { this.step = 'game'; this.idle = 0; app.ui.say('Tap a game to play!'); } }
    else { const p = PLACES.math; app.ui.hand(hub.goal ? null : V3(p.x, hub.ground(p.x, p.z) + 1.9, p.z), app.engine.camera); if (this.idle > 10 && !hub.goal) { this.idle = 0; app.ui.say('Tap a game to play!'); } }
  }
  // a game was opened: nothing more to teach
  done() { this.hub.scene.remove(this.ring); this.app.ui.hand(null); this.hub.guide = null; save.intro = true; store(); }
}
