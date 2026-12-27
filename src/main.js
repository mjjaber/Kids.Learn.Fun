import { THREE, V3, U, Particles, runTweens, tween, wait, ease, coinGeo, coinMat, lights, smooth } from './kit.js';
import { Engine } from './engine.js';
import { Mango, Dragon, makeHat } from './mango.js';
import { Hub, ISLES } from './hub.js';
import { Run } from './run.js';
import { Bay } from './bay.js';
import { Blast } from './blast.js';
import { Feed, Pads, Catch, Pairs } from './minis.js';
import { Clock, Pizza, Train, Flip, Tune } from './glowgames.js';
import { Board, Snow, Slide, Code } from './frost.js';
import { Cannon, Pipes, Meteor, Forge } from './lava.js';
import { Graph, Planets, Truth } from './star.js';
import { Boss } from './boss.js';
import { party } from './party.js';
import { story, arrive } from './intro.js';
import { makeUI } from './ui.js';
import { ITEMS } from './logic.js';
import { HOW } from './howto.js';
import { save, store } from './save.js';
import { unlock, sfx, setTheme, loadVoice, pump, speak, talking } from './audio.js';

const canvas = document.getElementById('c'), CLS = { math: Run, words: Bay, build: Blast, feed: Feed, pads: Pads, catch: Catch, pairs: Pairs, clock: Clock, pizza: Pizza, train: Train, flip: Flip, tune: Tune, board: Board, snow: Snow, slide: Slide, code: Code, meteor: Meteor, forge: Forge, cannon: Cannon, pipes: Pipes, graph: Graph, truth: Truth, scale: Planets, boss: Boss }, THEME = { hub: 'hub', glow: 'glow', frost: 'frost', lava: 'lava', star: 'star', board: 'math', snow: 'build', slide: 'frost', code: 'glow', meteor: 'math', forge: 'lava', cannon: 'build', pipes: 'lava', graph: 'star', truth: 'math', scale: 'star', boss: 'boss', clock: 'glow', pizza: 'build', train: 'build', flip: 'words', tune: 'none', math: 'math', words: 'words', build: 'math', feed: 'build', pads: 'words', catch: 'hub', pairs: 'words' };
const app = window.game = { keys: {}, worlds: {}, key: 'hub', newKey: null, earned: 0, streak: 0, mult: 1, save };
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r)));

async function boot() {
  await document.fonts.load('40px "Lilita One"').catch(() => {});
  try { app.engine = new Engine(canvas); } catch { document.getElementById('lt').textContent = 'This device cannot show 3D graphics. Try another browser.'; return; }
  await frame();
  const low = app.engine.low; app.mango = new Mango({ low, phone: app.engine.phone }); app.dragon = new Dragon(); app.fx = new Particles(low ? 400 : 700); app.ui = makeUI(app); app.mango.wear(save); app.dragon.wear(save.pet);
  app.key = save.world; app.world = app.worlds[save.world] = new Hub(app, save.world); setTheme(theme(save.world)); if (save.world !== 'hub' && !save.seen.includes(save.world)) save.seen.push(save.world); app.world.enter();
  const size = () => { app.fx.scale.value = app.engine.h * app.engine.scale * .9; }; app.engine.onresize = size; size();
  await warm(app.world.scene); requestAnimationFrame(loop); app.ui.title(); app.ui.loaded(); tween(1.1, t => { app.engine.fx.iris = t; });
}
// The last island dances for ever once the party has begun.
const theme = k => k === 'star' && save.party ? 'party' : THEME[k];
const warm = async s => { try { await app.engine.renderer.compileAsync(s, app.engine.camera); } catch { /* compile on first draw instead */ } };

app.begin = () => { loadVoice(); if (!save.intro) return story(app); const h = app.world; h.mode = 'play'; app.ui.hud(true); app.mango.play('wave', 1.8); app.ui.say('Welcome back!'); h.check(); };
Object.defineProperty(app, 'home', { get: () => app.worlds[save.world] }); // the world Mango lives in now
app.arrive = () => arrive(app);
// Step through a door to the other world.
app.travel = (to, back) => { const from = save.world; save.world = to; store(); return app.go(to, back ? 'door' : 'back').then(() => forget(from)); };
app.party = () => party(app);
// Free what a place used on the graphics card. Shared parts are sent again when needed.
const used = []; function forget(k) {
  const w = app.worlds[k]; if (!w || w === app.world || w === app.home) return; delete app.worlds[k]; w.scene.environment?.dispose(); w.sun?.shadow?.map?.dispose();
  w.scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of [m.map, m.uniforms?.uMap?.value]) v?.dispose?.(); m.dispose(); } o.dispose?.(); });
}
app.road = 0;
app.story = async () => { if (save.world !== 'hub') await app.travel('hub', false); story(app); };
app.open = k => { if (k === 'door') return app.home.knock(); if (k === 'back') return app.home.through('back'); if (k !== 'shop') app.home.guide?.done(); if (k === 'shop') app.ui.shop(true); else if (k === 'math' && save.roads[0]) app.ui.roads(); else { if (k === 'math') app.road = 0; app.go(k); } };
app.go = async (k, from, again) => {
  if (app.busy) { if (k !== app.key) app.queued = [k, from, again]; return; } app.busy = true; app.ui.hud(false); sfx('whoosh'); const f = app.engine.fx; aim();
  await tween(.4, t => { f.iris = 1 - t; }); app.hold = true; app.world.exit?.();
  // shadow pictures are big; only the world on screen keeps one
  const sh = app.world.sun?.shadow; if (sh?.map && app.world !== app.worlds[k]) { sh.map.dispose(); sh.map = null; }
  const home = ISLES.includes(k); if (!app.worlds[k]) { app.ui.say('Here we go!', true); await frame(); app.worlds[k] = home ? new Hub(app, k) : new CLS[k](app); }
  app.key = k; document.body.dataset.game = k; app.world = app.worlds[k]; app.earned = 0; f.speed = 0; streak(0); app.mango.root.rotation.set(0, 0, 0); app.mango.poseT = 0; setTheme(theme(k)); if (!home) { used.splice(0, used.length, ...used.filter(u => u !== k), k); while (used.length > 4) forget(used.shift()); }
  if (home) { app.world.mode = 'play'; app.ui.hud(true); } else app.ui.hud(true, true);
  app.world.enter(from); app.hold = false; if (!again) await warm(app.world.scene); app.engine.grace = 1.5; await wait(.1); aim(); await tween(.5, t => { f.iris = t; });
  // the first visit to a game starts with its how-to-play card; the game waits behind it
  if (!home && HOW[k] && app.world === app.worlds[k] && !save.helped.includes(k)) { app.paused = true; await app.ui.how(k); app.paused = false; if (!save.helped.includes(k)) { save.helped.push(k); store(); } }
  app.busy = false; if (app.queued) { const q = app.queued; app.queued = null; app.go(...q); }
};
// iris closes on Mango
function aim() { const p = app.mango.root.position.clone(); p.y += 1; p.project(app.engine.camera); if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1) app.engine.fx.irisAt.set(p.x * .5 + .5, p.y * .5 + .5); else app.engine.fx.irisAt.set(.5, .5); }
app.earn = (n, at, quiet) => { save.coins += n; app.earned += n; store(); sfx('coin', Math.min(app.earned % 8, 7)); app.ui.coins(true); if (at && !quiet) app.fx.burst(at, 12, { color: 0xffd23f, v: 3, size: .4, kind: 2, life: .7 }); };
// Right answers in a row build a combo: more coins, faster music, and Mango catches fire.
const streak = n => { app.streak = n; app.mult = n >= 8 ? 4 : n >= 5 ? 3 : n >= 3 ? 2 : 1; pump(app.mult - 1); app.ui.combo(app.mult); };
app.hit = (at, base = 2, quick = false) => {
  const was = app.mult; streak(app.streak + 1); const n = (base + (quick ? 2 : 0)) * app.mult, up = app.mult > was; app.earn(n, at); navigator.vibrate?.(up ? [20, 40, 30] : 15);
  if (up) { const w = ['', '', 'Combo!', 'On fire!', 'Unstoppable!'][app.mult]; app.ui.pop(w, `x${app.mult} coins`); sfx('power', app.mult); const p = app.mango.root.position; app.fx.burst(V3(p.x, p.y + 1, p.z), 46, { colors: [0xff5a1f, 0xffb52e, 0xffe27a], v: 6, vy: 3, size: .6, kind: 2, life: .9 }); wait(.15).then(() => { if (!talking()) speak(w); }); } else app.ui.pop(quick ? 'Fast!' : '', `+${n}`);
};
app.miss = () => streak(0);
app.win = (k, stars) => { const bonus = stars * 5; app.earn(bonus); if (!save.keys.includes(k)) { save.keys.push(k); app.newKey = k; } store(); streak(0); app.ui.question(null); app.ui.result(stars, app.earned); };
let shakeK = 0; app.shake = k => { shakeK = k; };
// little pictures of the hats for the shop
app.thumbs = () => {
  const r = app.engine.renderer, s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 20), N = 168, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), out = {}, buf = new Uint8Array(N * N * 4), cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); rt.texture.colorSpace = THREE.SRGBColorSpace;
  s.environment = app.home.scene.environment; lights(s, { k: 2.6, h: 2, low: true }); r.setClearColor(0, 0);
  for (const { id, kind } of ITEMS.filter(i => i.kind !== 'fur')) { const no = id === 'none' || id === 'nopet'; let h; if (kind === 'pet' && !no) { const d = new Dragon(); d.wear(id); h = d.root; h.rotation.y = -.35; } else h = makeHat(no ? '' : id); const b = new THREE.Box3().setFromObject(h), m = b.getCenter(V3()), z = no ? 1 : b.getSize(V3()).length() * (kind === 'pet' ? .62 : 1); s.add(h); c.position.set(m.x + z * .5, m.y + z * .55, m.z + z * 1.75); c.lookAt(m); r.setRenderTarget(rt); r.clear(); r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, N, N, buf); const im = g.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(buf.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); g.putImageData(im, 0, 0); if (no) { g.strokeStyle = '#a8b6d6'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.arc(84, 84, 48, 0, 7); g.moveTo(51, 118); g.lineTo(117, 50); g.stroke(); } out[id] = cv.toDataURL(); s.remove(h); }
  r.setRenderTarget(null); r.setClearColor(0, 1); rt.dispose(); return out;
};

const ray = new THREE.Raycaster(), nd = new THREE.Vector2(); let pid = null;
const send = (type, e) => { nd.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); if (!app.world || app.busy || app.paused) return; ray.setFromCamera(nd, app.engine.camera); app.world.pointer(type, ray.ray, nd); };
canvas.addEventListener('pointerdown', e => { unlock(); if (pid !== null) return; pid = e.pointerId; try { canvas.setPointerCapture(pid); } catch { /* fine */ } send('down', e); });
canvas.addEventListener('pointermove', e => { if (e.pointerId === pid) send('move', e); });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { if (e.pointerId === pid) { pid = null; send('up', e); } });
addEventListener('click', unlock, true); addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('keydown', e => { app.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true; if (!e.repeat && !app.busy && !app.paused) app.world?.onkey?.(e.key); }); addEventListener('keyup', e => { app.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; }); addEventListener('blur', () => { app.keys = {}; });

let last = performance.now();
app.step = dt => { U.time.value += dt; if (app.paused) dt = 0; else runTweens(dt); if (!app.hold && !app.paused) app.world.update(dt); if (app.mult > 1 && !app.hold && app.world !== app.home) { const p = app.mango.root.position, k = app.mango.root.scale.x; for (let i = 0; i < app.mult; i++) if (Math.random() < dt * 22) app.fx.emit(p.x + (Math.random() - .5) * 1.5 * k, p.y + Math.random() * k, p.z - .5 * k, { v: .3, vy: 2.6 * k, color: [0xff4a1a, 0xff9a1f, 0xffd84a][i % 3], size: .62 * k, life: .6, k: 1.5 }); } app.fx.update(dt); if (shakeK > .001) { shakeK *= Math.exp(-7 * dt); const c = app.engine.camera; c.position.x += (Math.random() - .5) * shakeK; c.position.y += (Math.random() - .5) * shakeK; } };
function loop(now) { requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (app.pause) return; app.step(Math.min(raw, .05)); app.engine.render(app.world.scene, raw); }
app.draw = () => app.engine.render(app.world.scene, 1);
boot().catch(e => { console.error(e); const l = document.getElementById('lt'); if (l) l.textContent = 'Something went wrong. Please reload the page.'; });
