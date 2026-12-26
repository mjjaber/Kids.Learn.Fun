// The opening: Mango shows the egg, the lights and the magic doors, then a pointing hand teaches walking and doors.
import { THREE, V3, std, mesh, group, G, glow, textTex, tween, ease, lerp, sin, cos, abs, PI, TAU } from './kit.js';
import { PLACES, bubbleMat } from './hub.js';
import { save, store } from './save.js';
import { sfx, talking, hush } from './audio.js';
const $ = id => document.getElementById(id), EGG = V3(0, 0, -1.5);

export async function story(app) {
  const h = app.worlds.hub, m = app.mango, fx = app.fx, pt = () => app.engine.portrait, props = group(); let off = false, stop; const stopped = new Promise(r => { stop = r; });
  const run = (d, fn = () => {}, e) => off ? null : Promise.race([tween(d, t => { if (!off) fn(t); }, e), stopped]);
  // Hold a picture for as long as the words need.
  const hold = async s => { await run(s); for (let i = 0; i < 25 && !off && talking(); i++) await run(.1); };
  const shot = (at, land, port, fov) => { h.shot = { at, from: pt() ? port ?? land : land, fov }; }, cut = () => { h.snap = true; };
  const stand = (x, z, face) => { h.pos.set(x, h.ground(x, z), z); h.v.set(0, 0, 0); h.face = face; m.root.rotation.y = face; };
  const end = () => { off = true; stop(); };

  h.guide = null; h.story = true; h.mode = 'scene'; h.target = h.goal = null; h.near = null; app.ui.hud(false); app.ui.cine(true, end); h.scene.add(props);
  h.egg.visible = true; h.scene.remove(app.dragon.root); for (const l of h.lamps) l.on = 0;
  const wobble = (d = .9, k = .13) => run(d, t => { h.egg.rotation.z = sin(t * 34) * k * (1 - t); h.egg.position.y = 1.62 + abs(sin(t * PI * 3)) * .14 * (1 - t); }, ease.lin);

  // 1. Hello
  stand(0, 7, .15); shot(V3(0, 1.25, 6.2), V3(-.9, 1.7, 13.6), V3(0, 1.9, 13), pt() ? 50 : 40); m.play('wave', 2.4); if (!off) app.ui.say('Hi! I am Mango!'); await hold(2.3);
  // 2. The camera lifts off and shows the whole island
  if (!off) { sfx('whoosh'); m.play('yay', 1.4); app.ui.say("This is my island. Let's explore!"); }
  await run(3.4, t => { const a = lerp(0, .75, t), r = lerp(12, pt() ? 47 : 37, t); h.shot = { at: V3(0, 1, lerp(6, -4, t)), from: V3(sin(a) * r, lerp(2, pt() ? 27 : 19, t), cos(a) * r - 4 + (1 - t) * 4), fov: pt() ? 62 : 48 }; }); await hold(.5);
  // 3. The egg, and what is dreaming inside
  if (!off) { stand(pt() ? -1.8 : -2.9, pt() ? 2.7 : 1.6, pt() ? 2.5 : 1.9); m.look.set(.8, .4, 0); shot(V3(-.4, 1.9, -1), V3(1.2, 2.7, 6.6), V3(.6, 3, 10)); cut(); app.ui.say('Look! A sleeping egg.'); } await run(.7); if (!off) sfx('snap', 2); await wobble(); await hold(.5);
  const bub = group(mesh(G.sphere(1.45, 40), bubbleMat(), 0, 0, 0, { cast: false, recv: false })), D = app.dragon, at = V3(0, 5.1, -1.5); bub.position.copy(at); bub.scale.setScalar(.01);
  if (!off) { props.add(bub); h.scene.add(D.root); D.p.copy(at).y -= .95; h.dream = V3(0, at.y - .95, -1.5); shot(V3(-.2, 3.3, -1), V3(.8, 3.4, 9.4), V3(.4, 3.8, 12.5)); sfx('good', 2); app.ui.say('A baby dragon is inside!'); for (let i = 0; i < 24; i++) fx.emit(at.x + sin(i) * 1.2, 3.2 + i * .08, at.z + cos(i) * .6, { v: .5, vy: 1, color: 0xbfe8ff, size: .3, life: 1.2, kind: 2, k: 1.5 }); }
  await run(.8, t => { const k = Math.max(.01, ease.back(t)); bub.scale.setScalar(k); D.root.scale.setScalar(k * 1.05); }, ease.lin); await hold(1.9);
  if (!off) { sfx('pop', 3); fx.burst(at, 30, { colors: [0xffffff, 0x9af0ff, 0xffd0f0], v: 4, size: .3, life: .7, k: 1.4 }); } props.remove(bub); h.scene.remove(D.root); h.dream = null;
  // 4. The lights
  if (!off) { shot(V3(0, 1.9, -1.6), V3(0, 4.3, 8.6), V3(0, 5, 12.8)); app.ui.say('It needs magic lights to wake up.'); } await run(.5);
  for (const [i, l] of h.lamps.entries()) { if (off) break; sfx('pop', i); fx.burst(l.g.position.clone().setY(2), 9, { color: l.c, v: 2.5, size: .35, life: .7, kind: 2, k: 2 }); run(.35, t => { l.on = t; }); await run(.17); }
  wobble(1.2, .08); await hold(1); await run(.5, t => { for (const l of h.lamps) l.on = 1 - t; });
  // 5. The doors: numbers, letters and shapes tumble out
  const things = { math: ['1', '2', '3'], words: ['A', 'B', 'C'], build: [0, 1, 2] }, lines = [() => { app.ui.say('Find the magic doors!'); }, () => { app.ui.say('Every door has a game!'); }, () => {}];
  for (const [n, k] of Object.keys(things).entries()) {
    if (off) break; const p = PLACES[k], y = h.ground(p.x, p.z), s = Math.sign(p.x) || 1; stand(p.x - s * 2.1, p.z + 2.7, s * .5); shot(V3(p.x - s * .5, y + 2.2, p.z), V3(p.x - s * 1.6, y + 2.9, p.z + 9.4), V3(p.x - s * .5, y + 3.2, p.z + 11.5)); cut(); h.noBadge = k; m.play('yay', 1.5); sfx(n ? 'pop' : 'whoosh', n * 3); lines[n]();
    const col = [0xff5d8f, 0xffc83d, 0x2aa9ff], out = things[k].map((v, i) => k === 'build' ? mesh([G.box(.95, .95, .95, .12), G.cone(.62, 1.1), G.sphere(.6, 28)][i], std(col[i], { rough: .3, rim: .6 }), 0, -50, 0) : mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: textTex(v, '#ffffff', k === 'math' ? '#c2185b' : '#0b6fc2'), transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0, -50, 0, { cast: false, recv: false })); out.forEach(o => props.add(o));
    fx.burst(V3(p.x, y + 2, p.z + .5), 26, { colors: [p.c, p.c2, 0xffffff], v: 4.5, size: .4, life: .9, kind: 2, k: 1.8 });
    await run(1.75, t => out.forEach((o, i) => { const q = Math.min(1, Math.max(0, t * 2.1 - i * .22)), b = ease.back(q); o.scale.setScalar(Math.max(.01, b * (t > .88 ? (1 - t) / .12 : 1))); o.position.set(p.x + (i - 1) * 1.75 * b, y + 2 + b * 1.9 - abs(i - 1) * .5 * b + sin(t * 9 + i) * .1, p.z + .3 + b * 1.1); if (k === 'build') o.rotation.set(t * 3 + i, t * 4, 0); else o.rotation.z = sin(t * 8 + i * 2) * .16; }), ease.lin); out.forEach(o => props.remove(o)); if (n) await hold(.05);
  }
  h.noBadge = null;
  // 6. A win sends a light home to the egg
  const l = h.lamps.find(q => q.k === 'math'), p = PLACES.math, a = V3(p.x, 2, p.z + .5), b = l.g.position.clone().setY(1.7);
  if (!off) { stand(pt() ? -1.7 : -2.6, 3.6, 2.7); shot(V3(-.8, 1.8, -2), V3(1, 4.4, 10), V3(.2, 5.2, 14)); cut(); app.ui.say('Play a game to win a light!'); } await run(.5); if (!off) sfx('whoosh');
  await run(1.5, t => { const q = a.clone().lerp(b, t); q.y += sin(t * PI) * 3; for (let i = 0; i < 3; i++) fx.emit(q.x, q.y, q.z, { v: .5, color: i ? p.c : p.c2, size: .8, life: .7, k: 2 }); });
  if (!off) { sfx('win'); l.on = 1; m.play('yay', 1.4); fx.burst(b, 50, { colors: [p.c, p.c2], v: 5, size: .45, life: 1.2, kind: 2, k: 2 }); } wobble(1.2, .1); await hold(1.3);
  if (!off) { app.ui.say('Three lights will wake the egg!'); shot(V3(0, 1.8, -1.6), V3(0, 3, 6), V3(0, 3.4, 9)); } for (const k of ['words', 'build']) { if (off) break; await run(.4); const q = h.lamps.find(x => x.k === k); if (!off) { q.on = 1; sfx('good', 3); fx.burst(q.g.position.clone().setY(1.7), 20, { color: q.c, v: 3.5, size: .4, life: .9, kind: 2, k: 2 }); } } wobble(1.4, .15); await hold(1.5);

  // Put everything back the way the player's own game has it.
  h.scene.remove(props); h.scene.remove(D.root); h.dream = null; h.egg.rotation.z = 0; h.egg.position.y = 1.62; h.egg.visible = !save.hatched; D.root.scale.setScalar(app.dragonK); if (save.hatched) { h.scene.add(D.root); D.p.set(1.4, 2, 6.5); } for (const q of h.lamps) q.on = save.lights.includes(q.k) ? 1 : 0; m.look.set(0, 0, 0);
  stand(0, 7, 0); cut(); h.story = false; h.mode = 'play'; app.ui.cine(false); app.ui.hud(true); hush(); h.guide = new Guide(app, h);
}

// Two things to learn by doing: tap the ground to walk, tap a door to play.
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
    } else if (this.step === 'cheer') { if (this.idle > 1.7) { this.step = 'door'; this.idle = 0; app.ui.say('Tap the magic door to play!'); } }
    else { const p = PLACES.math; app.ui.hand(hub.goal ? null : V3(p.x, hub.ground(p.x, p.z) + 1.9, p.z), app.engine.camera); if (this.idle > 10 && !hub.goal) { this.idle = 0; app.ui.say('Tap the magic door to play!'); } }
  }
  // a door was opened: nothing more to teach
  done() { this.hub.scene.remove(this.ring); this.app.ui.hand(null); this.hub.guide = null; save.intro = true; store(); }
}
