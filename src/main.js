import { THREE, V3, U, Particles, runTweens, tween, wait, ease, coinGeo, coinMat, lights, smooth } from './kit.js';
import { Engine } from './engine.js';
import { Mango, Dragon, makeHat, makeWings, makeRide } from './mango.js';
import { Hub, ISLES } from './hub.js';
import { Run } from './run.js';
import { Bay } from './bay.js';
import { Blast } from './blast.js';
import { Feed, Pads, Catch, Pairs } from './minis.js';
import { Clock, Pizza, Train, Flip, Tune } from './glowgames.js';
import { Board, Snow, Slide, Code } from './frost.js';
import { Cannon, Pipes, Meteor, Forge } from './lava.js';
import { Graph, Planets, Truth } from './star.js';
import { Market, Dive, Sub } from './coral.js';
import { Dig, Stomp, Who } from './dino.js';
import { House, furniture } from './house.js';
import { model, eggModel, food } from './things.js';
import { medal, medalGoal, MEDALS, boost, note, newDay, MISSION_COINS, ALL_COINS, SIZES, stage, addSticker, nextSticker, PAGE_COINS, hatch, EGG_WINS } from './rewards.js';
import { Boss } from './boss.js';
import { party } from './party.js';
import { story, arrive } from './intro.js';
import { makeUI } from './ui.js';
import { ITEMS } from './logic.js';
import { HOW } from './howto.js';
import { save, store, whoami } from './save.js';
import { whoIsThere } from './players.js';
import { unlock, sfx, setTheme, loadVoice, pump, speak, talking } from './audio.js';

const canvas = document.getElementById('c'), CLS = { math: Run, words: Bay, build: Blast, feed: Feed, pads: Pads, catch: Catch, pairs: Pairs, clock: Clock, pizza: Pizza, train: Train, flip: Flip, tune: Tune, board: Board, snow: Snow, slide: Slide, code: Code, meteor: Meteor, forge: Forge, cannon: Cannon, pipes: Pipes, graph: Graph, truth: Truth, scale: Planets, market: Market, dive: Dive, sub: Sub, dig: Dig, stomp: Stomp, who: Who, house: House, boss: Boss }, THEME = { hub: 'hub', glow: 'glow', frost: 'frost', lava: 'lava', star: 'star', coral: 'coral', dino: 'dino', market: 'build', dive: 'coral', sub: 'words', dig: 'dino', stomp: 'math', who: 'glow', house: 'house', board: 'math', snow: 'build', slide: 'frost', code: 'glow', meteor: 'math', forge: 'lava', cannon: 'build', pipes: 'lava', graph: 'star', truth: 'math', scale: 'star', boss: 'boss', clock: 'glow', pizza: 'build', train: 'build', flip: 'words', tune: 'none', math: 'math', words: 'words', build: 'math', feed: 'build', pads: 'words', catch: 'hub', pairs: 'words' };
const app = window.game = { keys: {}, worlds: {}, key: 'hub', newKey: null, earned: 0, streak: 0, mult: 1, save };
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r)));

async function boot() {
  await document.fonts.load('40px "Lilita One"').catch(() => {}); await whoIsThere();
  try { app.engine = new Engine(canvas); } catch { document.getElementById('lt').textContent = 'This device cannot show 3D graphics. Try another browser.'; return; }
  await frame();
  const low = app.engine.low; app.mango = new Mango({ low, phone: app.engine.phone }); app.dragon = new Dragon(); app.fx = new Particles(low ? 400 : 700); app.ui = makeUI(app); newDay(save); store(); app.dress();
  app.key = save.world; app.world = app.worlds[save.world] = new Hub(app, save.world); setTheme(theme(save.world)); if (save.world !== 'hub' && !save.seen.includes(save.world)) save.seen.push(save.world); app.world.enter();
  const size = () => { app.fx.scale.value = app.engine.h * app.engine.scale * .9; }; app.engine.onresize = size; size();
  await warm(app.world.scene); requestAnimationFrame(loop); app.ui.title(); app.ui.loaded(); tween(1.1, t => { app.engine.fx.iris = t; });
}
// The last island dances for ever once the party has begun.
const theme = k => k === 'star' && save.party ? 'party' : THEME[k];
const warm = async s => { try { await app.engine.renderer.compileAsync(s, app.engine.camera); } catch { /* compile on first draw instead */ } };

/** Put on everything from the save; the pet is as big as it has grown. */
app.dress = () => { app.mango.wear(save); app.dragon.wear(save.pet); app.dragon.size(SIZES[stage(save.fed[save.pet] ?? 0)] / SIZES[0]); };
app.begin = () => { loadVoice(); if (!save.intro) return story(app); const h = app.world; h.mode = 'play'; app.ui.hud(true); app.mango.play('wave', 1.8); app.ui.say(`Welcome back, ${whoami().name}!`, false, 'Welcome back!'); h.check(); app.ui.dot(); if (save.egg >= EGG_WINS) app.hatching = true; if (!save.daily.gift) wait(2.4).then(() => { if (app.world === h && h.mode === 'play' && !app.busy && !app.hatching && !app.ui.sheet() && !h.target && !h.quest.on) app.ui.today(); }); };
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
  app.key = k; document.body.dataset.game = k; app.world = app.worlds[k]; app.earned = 0; app.slips = 0; f.speed = 0; streak(0); app.mango.root.rotation.set(0, 0, 0); app.mango.poseT = 0; setTheme(theme(k)); if (!home) { used.splice(0, used.length, ...used.filter(u => u !== k), k); while (used.length > 4) forget(used.shift()); }
  if (home) { app.world.mode = 'play'; app.ui.hud(true); app.ui.dot(); app.world.quest.dots(); } else app.ui.hud(true, true);
  app.world.enter(from); app.hold = false; if (!again) await warm(app.world.scene); app.engine.grace = 1.5; await wait(.1); aim(); await tween(.5, t => { f.iris = t; }); 
  // the first visit to a game starts with its how-to-play card; the game waits behind it
  if (!home && HOW[k] && app.world === app.worlds[k] && !save.helped.includes(k)) { app.paused = true; await app.ui.how(k); app.paused = false; if (!save.helped.includes(k)) { save.helped.push(k); store(); } }
  app.busy = false; if (home && save.egg >= EGG_WINS && !app.queued) app.hatching = true; if (app.queued) { const q = app.queued; app.queued = null; app.go(...q); }
};
// iris closes on Mango
function aim() { const p = app.mango.root.position.clone(); p.y += 1; p.project(app.engine.camera); if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1) app.engine.fx.irisAt.set(p.x * .5 + .5, p.y * .5 + .5); else app.engine.fx.irisAt.set(.5, .5); }
app.earn = (n, at, quiet) => { save.coins += n; app.earned += n; store(); sfx('coin', Math.min(app.earned % 8, 7)); app.ui.coins(true); if (at && !quiet) app.fx.burst(at, 12, { color: 0xffd23f, v: 3, size: .4, kind: 2, life: .7 }); };
// A shower of coins: they jump out, then fly into the purse.
app.rain = (n, at, big) => { const parts = big ? 14 : 8, each = Math.floor(n / parts); for (let i = 0; i < parts; i++) wait(i * .07).then(() => { app.earn(i ? each : n - each * (parts - 1), at, true); app.fx.burst(at, big ? 9 : 5, { colors: [0xffd23f, 0xffa51f, 0xfff0b0], v: 4, vy: big ? 9 : 6, g: -12, size: .42, life: 1.3, k: 1.5 }); }); };
// Missions listen here to everything that happens.
app.note = (e, d) => { const all = save.daily?.all; for (const t of note(save, e, d)) app.ui.toast(t, MISSION_COINS); if (save.daily?.all && !all) app.ui.toast('All missions done!', ALL_COINS); store(); app.ui.coins(); };
app.sticker = async (id, title) => { const r = addSticker(save, id); if (!r) return; store(); await app.ui.prize({ title, what: { id, name: r.name }, coins: r.full ? PAGE_COINS : 0, line: r.full ? 'Your sticker page is full!' : 'A new sticker for your book!' }); app.ui.coins(true); };
const tally = i => { if (!app.world || app.world === app.home) return; const t = save.tally[app.key] ??= [0, 0]; t[i]++; };
// Right answers in a row build a combo: more coins, faster music, and Mango catches fire.
const streak = n => { app.streak = n; app.mult = n >= 8 ? 4 : n >= 5 ? 3 : n >= 3 ? 2 : 1; pump(app.mult - 1); app.ui.combo(app.mult); };
app.hit = (at, base = 2, quick = false) => {
  const was = app.mult; tally(0); streak(app.streak + 1); const n = (base + (quick ? 2 : 0)) * app.mult, up = app.mult > was; app.earn(n, at); navigator.vibrate?.(up ? [20, 40, 30] : 15);
  if (up) app.note('combo', { mult: app.mult }); if (up) { const w = ['', '', 'Combo!', 'On fire!', 'Unstoppable!'][app.mult]; app.ui.pop(w, `x${app.mult} coins`); sfx('power', app.mult); const p = app.mango.root.position; app.fx.burst(V3(p.x, p.y + 1, p.z), 46, { colors: [0xff5a1f, 0xffb52e, 0xffe27a], v: 6, vy: 3, size: .6, kind: 2, life: .9 }); wait(.15).then(() => { if (!talking()) speak(w); }); } else app.ui.pop(quick ? 'Fast!' : '', `+${n}`);
};
app.miss = () => { app.slips++; tally(1); streak(0); };
app.win = (k, stars) => { const bonus = Math.round(stars * 10 * boost(save, 'win')), mistakes = app.slips; app.earn(bonus); if (save.egg !== null) save.egg++; if (!save.keys.includes(k)) { save.keys.push(k); app.newKey = k; } const got = k === 'boss' ? -1 : medal(save, k, stars, mistakes), st = { dive: 'sea', dig: 'fossils' }[k], sk = st && nextSticker(save, st); store(); streak(0); app.ui.question(null); app.ui.result(stars, app.earned); app.ui.medalRow(got, save.medals[k] ?? 0, medalGoal(k, save.medals[k] ?? 0)); if (got >= 0) { app.ui.coins(true); app.note('medal'); } app.note('win', { k, stars }); if (sk) wait(.9).then(() => app.sticker(sk, 'You found something!')); };
let shakeK = 0; app.shake = k => { shakeK = k; };
// Little pictures of hats, furniture, stickers and so on, made once when they are first needed.
const pics = {}; let studio;
const portrait = id => {
  if (id === 'gift') { const p = new THREE.MeshStandardMaterial({ color: 0xff4f9a, roughness: .4 }), y = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: .3 }), g = new THREE.Group(), add = (geo, m, x, yy, z, r = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, yy, z); o.rotation.z = r; g.add(o); }; add(new THREE.BoxGeometry(1.3, .9, 1.3), p, 0, .45, 0); add(new THREE.BoxGeometry(1.45, .3, 1.45), p, 0, 1, 0); add(new THREE.BoxGeometry(.3, 1.18, 1.48), y, 0, .59, 0); add(new THREE.BoxGeometry(1.48, 1.18, .3), y, 0, .59, 0); for (const s of [-1, 1]) add(new THREE.TorusGeometry(.24, .09, 10, 24), y, s * .26, 1.32, 0, s * .5); return [g]; }
  if (id === 'egg') return [eggModel()]; if (id.startsWith('food-')) return [food(id.slice(5))]; if (id.startsWith('h-')) return [furniture(id)];
  const it = ITEMS.find(i => i.id === id); if (!it) return [model(id)]; if (it.kind === 'pet') { const d = new Dragon(); d.wear(id); d.root.rotation.y = -.35; return [d.root, .62]; }
  if (it.kind === 'wings') { const w = makeWings(id); w.rotation.y = .1; return [w, .8]; } if (it.kind === 'ride') { const r = makeRide(id); r.rotation.y = -.7; return [r, .8]; } return [makeHat(id)];
};
// A trail has no model, so its picture is drawn: a curved tail that gets bigger.
const trailArt = (g, id) => {
  const P = i => [22 + i * 24, 128 - Math.sin(i * .55) * 70, 7 + i * 3.2], hue = ['#ff4f5e', '#ff9a2f', '#ffe04a', '#4be08a', '#3fb8ff', '#a86bff'], dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, star = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .36 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
  if (id === 'rainbowt') { g.lineWidth = 11; hue.forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.arc(84, 132, 76 - i * 11, Math.PI, 0); g.stroke(); }); return; } if (id === 'lightning') { g.fillStyle = '#ffc21f'; g.strokeStyle = '#ff9a1f'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); [[98, 12], [40, 92], [78, 92], [62, 156], [130, 68], [90, 68]].forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); g.stroke(); return; }
  if (id === 'fire') { [['#ff4a1a', 1], ['#ff9a1f', .7], ['#ffe27a', .4]].forEach(([c, k]) => { g.fillStyle = c; g.beginPath(); g.moveTo(84, 152 - 138 * k); g.bezierCurveTo(84 + 80 * k, 152 - 70 * k, 84 + 62 * k, 152, 84, 152); g.bezierCurveTo(84 - 62 * k, 152, 84 - 74 * k, 152 - 62 * k, 84, 152 - 138 * k); g.fill(); }); return; }
  for (let i = 0; i < 6; i++) { const [x, y, r] = P(i); if (id === 'bubbles') { dot(x, y, r, '#5ac8ff'); dot(x, y, r * .78, '#c8f2ff'); dot(x - r * .3, y - r * .3, r * .2, '#fff'); } if (id === 'snowt') { g.strokeStyle = '#5ab4ff'; g.lineWidth = 3 + i * .7; g.lineCap = 'round'; g.beginPath(); for (let a = 0; a < 3; a++) { const c = Math.cos(a * Math.PI / 3) * r * 1.2, s = Math.sin(a * Math.PI / 3) * r * 1.2; g.moveTo(x - c, y - s); g.lineTo(x + c, y + s); } g.stroke(); } if (id === 'magic') star(x, y, r * 1.5, hue[i]); if (id === 'hearts') { g.fillStyle = i % 2 ? '#ff5fa0' : '#ff2f6e'; g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 2, y - r * .3, x - r * .8, y - r * 1.6, x, y - r * .5); g.bezierCurveTo(x + r * .8, y - r * 1.6, x + r * 2, y - r * .3, x, y + r); g.fill(); } }
};
app.pic = id => {
  if (pics[id]) return pics[id]; const N = 168, r = app.engine.renderer; if (!studio) { const cv = document.createElement('canvas'); cv.width = cv.height = N; studio = { s: new THREE.Scene(), c: new THREE.PerspectiveCamera(30, 1, .1, 60), rt: new THREE.WebGLRenderTarget(N, N, { samples: 4 }), buf: new Uint8Array(N * N * 4), cv, g: cv.getContext('2d') }; studio.rt.texture.colorSpace = THREE.SRGBColorSpace; lights(studio.s, { k: 2.6, h: 2, low: true }); }
  const { s, c, rt, buf, cv, g } = studio; if (/^no(ne|pet|wings|trail|ride)$/.test(id)) { g.clearRect(0, 0, N, N); g.strokeStyle = '#a8b6d6'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.arc(84, 84, 48, 0, 7); g.moveTo(51, 118); g.lineTo(117, 50); g.stroke(); return pics[id] = cv.toDataURL(); }
  if (ITEMS.find(i => i.id === id)?.kind === 'trail') { g.clearRect(0, 0, N, N); trailArt(g, id); return pics[id] = cv.toDataURL(); }
  s.environment = app.world.scene.environment; const [h, k = 1] = portrait(id), b = new THREE.Box3().setFromObject(h), m = b.getCenter(V3()), z = b.getSize(V3()).length() * k; s.add(h); c.position.set(m.x + z * .5, m.y + z * .55, m.z + z * 1.75); c.lookAt(m); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, N, N, buf); r.setRenderTarget(null); r.setClearColor(0, 1); s.remove(h); s.environment = null;
  const im = g.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(buf.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); g.putImageData(im, 0, 0); return pics[id] = cv.toDataURL();
};
// Three wins and the egg opens.
async function hatchNow() { app.hatching = false; const h = app.home; if (app.world !== h || h.mode !== 'play' || app.ui.sheet()) { app.hatching = true; return; } const id = hatch(save); if (!id) return; save.pet = id; store(); app.dress(); const p = app.mango.root.position.clone(); p.y += 2; app.fx.confetti(p, 160); app.mango.play('yay', 2); await app.ui.prize({ title: 'Your egg is open!', what: { id, name: ITEMS.find(i => i.id === id).name }, coins: 0, line: 'Look! A new baby pet!' }); }

const ray = new THREE.Raycaster(), nd = new THREE.Vector2(); let pid = null;
const send = (type, e) => { nd.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); if (!app.world || app.busy || app.paused) return; ray.setFromCamera(nd, app.engine.camera); app.world.pointer(type, ray.ray, nd); };
canvas.addEventListener('pointerdown', e => { unlock(); if (pid !== null) return; pid = e.pointerId; try { canvas.setPointerCapture(pid); } catch { /* fine */ } send('down', e); });
canvas.addEventListener('pointermove', e => { if (e.pointerId === pid) send('move', e); });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { if (e.pointerId === pid) { pid = null; send('up', e); } });
addEventListener('click', unlock, true); addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('keydown', e => { app.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true; if (!e.repeat && !app.busy && !app.paused) app.world?.onkey?.(e.key); }); addEventListener('keyup', e => { app.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; }); addEventListener('blur', () => { app.keys = {}; });

let last = performance.now();
app.step = dt => { U.time.value += dt; save.time += dt; if (app.paused) dt = 0; else runTweens(dt); if (app.hatching && !app.busy && app.world === app.home && app.world.mode === 'play' && !app.ui.sheet()) hatchNow(); if (!app.hold && !app.paused) app.world.update(dt); if (app.mult > 1 && !app.hold && app.world !== app.home) { const p = app.mango.root.position, k = app.mango.root.scale.x; for (let i = 0; i < app.mult; i++) if (Math.random() < dt * 22) app.fx.emit(p.x + (Math.random() - .5) * 1.5 * k, p.y + Math.random() * k, p.z - .5 * k, { v: .3, vy: 2.6 * k, color: [0xff4a1a, 0xff9a1f, 0xffd84a][i % 3], size: .62 * k, life: .6, k: 1.5 }); } app.fx.update(dt); if (shakeK > .001) { shakeK *= Math.exp(-7 * dt); const c = app.engine.camera; c.position.x += (Math.random() - .5) * shakeK; c.position.y += (Math.random() - .5) * shakeK; } };
function loop(now) { requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (app.pause) return; app.step(Math.min(raw, .05)); app.engine.render(app.world.scene, raw); }
app.draw = () => app.engine.render(app.world.scene, 1);
boot().catch(e => { console.error(e); const l = document.getElementById('lt'); if (l) l.textContent = 'Something went wrong. Please reload the page.'; });
