// Comet Run (math): chase the runaway star. Fun stretch, then one question, six times.
import { THREE, V3, C, U, uni, std, glow, mesh, group, G, shader, sky, envFrom, lights, lerp, damp, clamp, smooth, sin, cos, abs, PI, TAU, rnd, fuse, wait, tween, canvasTex, drawText, coinGeo, coinMat } from './kit.js';
import { makeQuestion } from './logic.js';
import { save, store } from './save.js';
import { sfx, speak } from './audio.js';
// Each road has its own sky, track and way to play.
const LOOK = [
  { top: [.012, .02, .12], low: [.2, .05, .38], hz: [1, .36, .35], au: [.05, 1, .65], road: [.16, .07, .44], fog: 0x5a1f78, fun: ['coins', 'ramp', 'coins', 'magnet', 'ramp', 'coins'] },
  { top: [.05, .22, .55], low: [.6, .2, .3], hz: [1, .55, .2], au: [1, .5, .35], road: [.3, .07, .2], fog: 0xd8704a, fun: ['coins', 'rocks', 'ramp', 'magnet', 'rocks', 'ramp'] },
  { top: [.004, .05, .12], low: [.02, .26, .36], hz: [.35, .95, .85], au: [.2, .5, 1], road: [.03, .2, .36], fog: 0x1f7f8c, fun: ['ramp', 'rocks', 'magnet', 'ramp', 'rocks', 'magnet'] },
];
const LW = 2.5, TOTAL = 6, GC = [0x22d3ff, 0xff4fa0, 0xffc83d];

const int3 = () => Math.floor(Math.random() * 3);
export class Run {
  constructor(app) {
    this.app = app; const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog(0x5a1f78, 60, 165);
    const dome = sky(`
      float y=d.y; c=mix(kLow,kTop,smoothstep(-.1,.55,y)); c=mix(c,kHz,.6*exp(-abs(y+.02)*8.)*smoothstep(1.,-.6,d.z));
      float n=fbm(d.xy*2.6+vec2(d.z*1.5,uTime*.01)), m=fbm(d.yz*3.4+n*2.); c+=vec3(.12,.5,.85)*pow(n,3.)*1.3*smoothstep(-.1,.4,y)+vec3(.95,.2,.6)*pow(m,4.)*.5;
      float ax=d.x/max(.2,abs(d.z)); float w=fbm(vec2(ax*2.4+uTime*.07,uTime*.05)); float cu=smoothstep(.0,.05,y-.12-w*.22)*exp(-max(y-.12-w*.22,0.)*6.5); c+=mix(kAu,vec3(.4,.35,1.),clamp((y-.2)*2.2,0.,1.))*cu*(.55+.45*vn(vec2(ax*26.,uTime*.4)))*.6;
      for(int i=0;i<1;i++){ vec3 g=d*(float(i)*46.+58.); vec2 q=g.xy+g.z*1.7; vec2 id=floor(q); float h=hash(id); float st=smoothstep(.985,1.,h)*smoothstep(.35,.0,length(fract(q)-.5)); c+=st*(1.4+sin(uTime*3.+h*400.))*vec3(1.,.95,.85)*smoothstep(0.,.35,y); }`, { _decl: 'uniform vec3 kTop,kLow,kHz,kAu;', u: this.look = { kTop: uni(V3()), kLow: uni(V3()), kHz: uni(V3()), kAu: uni(V3()) } });
    this.paint(LOOK[0]); s.add(dome); s.environment = envFrom(app.engine.renderer, dome); s.environmentIntensity = 1.3;
    this.sun = lights(s, { sun: 0xffc8e0, k: 2.4, sky: 0x8fb0ff, ground: 0xff5fa0, h: 1.5, dir: V3(5, 13, 7), size: 12, low: app.engine.low });
    // glowing glass track
    this.dist = uni(0);
    const tr = mesh(new THREE.PlaneGeometry(LW * 3 + .5, 190, 1, 120).rotateX(-PI / 2).translate(0, 0, -80), shader('', `uniform float uD; uniform float uHot; uniform vec3 uRoad; uniform vec3 uHero; void main(){ float x=(vUv.x-.5)*${(LW * 3 + .5).toFixed(2)}, z=vW.z-uD; float e=smoothstep(3.72,3.95,abs(x)); float ln=smoothstep(.07,.02,abs(abs(x)-${(LW / 2).toFixed(2)}))*step(.42,fract(z*.22)); float ch=smoothstep(.09,.0,abs(fract(z*.09+abs(x)*.045)-.5)); vec3 base=uRoad*(fract(z*.0225)>.5?1.:.72); float fr=pow(1.-max(vV.y,0.),4.); vec3 c=base+vec3(.35,.4,1.)*fr*.55; c+=vec3(.2,.45,1.)*ch*.14; c+=vec3(.7,.9,1.4)*ln*.8; vec3 rb=.5+.5*cos(6.283*(z*.012+uTime*.1+vec3(0.,.33,.67))); c=mix(c,rb*2.1+.25,e); float g=exp(-length(vec2(x-uHero.x,(vW.z-uHero.z)*.7))*1.1); c+=vec3(1.,.55,.2)*g*(.5+uHot); gl_FragColor=vec4(c,mix(.86,1.,e)); }`, { uD: this.dist, uHero: U.hero, uRoad: this.road = uni(V3()), uHot: this.hot = uni(0) }, { transparent: true }), 0, 0, 0, { cast: false, recv: false }); s.add(tr);
    const shadow = mesh(new THREE.PlaneGeometry(9, 14).rotateX(-PI / 2), new THREE.ShadowMaterial({ opacity: .45 }), 0, .02, 0, { cast: false }); s.add(shadow);
    // passing scenery
    this.props = []; const cry = [0x5ff2ff, 0xff7ad9, 0xffc83d, 0x9a7bff].map(c => std(c, { flat: 1, rough: .12, emissive: c, ei: .55, rim: 1.2, env: 1.4 })), rock = std(0x7a5cc0, { flat: 1, rough: .8, rim: 1, rimColor: 0xff9ad0 });
    for (let i = 0; i < 16; i++) { const kind = i % 3, sd = i % 2 ? 1 : -1; let o;
      if (kind === 0) { o = group(); for (let j = 0; j < 4; j++) { const h = rnd(1.2, 3.4); o.add(mesh(G.gem(rnd(.25, .5), h), cry[(i / 3 | 0) % 4], rnd(-.7, .7), h * .3, rnd(-.7, .7), { r: [rnd(-.3, .3), j, rnd(-.4, .4)], cast: false })); } o.add(mesh(new THREE.IcosahedronGeometry(1.3, 1), rock, 0, -.8, 0, { s: [1, .6, 1] })); o = fuse(o); o.children.forEach(m => { m.castShadow = false; }); }
      else if (kind === 1) o = mesh(new THREE.IcosahedronGeometry(rnd(.4, 1.5), 1), rock, 0, 0, 0, { cast: false }); else o = mesh(new THREE.OctahedronGeometry(rnd(.15, .35)), cry[i % 4], 0, 0, 0, { cast: false });
      o.position.set(sd * rnd(9, 22), rnd(-4, 5), -rnd(0, 150)); o.userData = { r: rnd(-.6, .6), k: kind }; s.add(o); this.props.push(o); }
    const pl = (r, c1, c2, x, y, z, ring) => { const g = group(mesh(G.sphere(r, 40), shader('', `uniform vec3 a,b; void main(){ float n=fbm(vec2(vN.x*2.+vN.y*3.,vN.y*6.+uTime*.02)); vec3 c=mix(a,b,smoothstep(.3,.7,n)); float l=dot(vN,normalize(vec3(.5,.6,.6)))*.5+.5; gl_FragColor=vec4(c*mix(.15,1.15,l)+b*pow(1.-max(dot(vN,vV),0.),3.)*.7,1.); }`, { a: uni(C(c1)), b: uni(C(c2)) }), 0, 0, 0, { cast: false })); if (ring) g.add(mesh(new THREE.TorusGeometry(r * 1.65, r * .22, 2, 70), glow(ring, .9), 0, 0, 0, { r: [1.2, .35, 0], s: [1, 1, .05], cast: false })); g.position.set(x, y, z); s.add(g); return g; };
    this.planets = [pl(13, 0xff5d8f, 0xffb35c, -44, 26, -135, 0xffd9a0), pl(7, 0x1f8fd6, 0x7dffe0, 38, 20, -120)];
    // board
    this.board = group(mesh(G.cap(.42, 1.5), std(0x1fd1ff, { rough: .15, rim: 1, env: 1.4 }), 0, 0, 0, { r: [PI / 2, 0, 0], s: [1.25, 1, .28] }), mesh(G.cap(.2, 1.7), std(0xffc83d, { rough: .2 }), 0, .06, 0, { r: [PI / 2, 0, 0], s: [1, 1, .3] }), mesh(G.cap(.26, 1.4), glow(0xff5fc0, 3), 0, -.1, 0, { r: [PI / 2, 0, 0], s: [1.2, 1, .2], cast: false })); s.add(this.board);
    // three gates, reused
    this.gates = [0, 1, 2].map(i => { const c = GC[i], cv = document.createElement('canvas'); cv.width = cv.height = 256; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const m = std(c, { rough: .2, emissive: c, ei: .9, rim: .6 }), fr = group(mesh(G.torus(1.12, .13, 40, PI), m, 0, 1.55, 0), mesh(G.cyl(.13, .13, 1.55), m, -1.12, .78, 0), mesh(G.cyl(.13, .13, 1.55), m, 1.12, .78, 0));
      const pg = new THREE.ShapeGeometry((() => { const q = new THREE.Shape(); q.moveTo(-1.02, 0); q.lineTo(1.02, 0); q.lineTo(1.02, 1.55); q.absarc(0, 1.55, 1.02, 0, PI); q.lineTo(-1.02, 0); return q; })(), 24);
      const pm = shader('', `uniform vec3 a; uniform float k; void main(){ float n=fbm(vW.xy*1.6+vec2(0.,-uTime*.8)); gl_FragColor=vec4(a*(.35+n*.9)*k,.42); }`, { a: uni(C(c)), k: uni(1) }, { transparent: true, side: THREE.DoubleSide, depthWrite: false });
      const num = mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false }), 0, 1.45, .12, { cast: false, recv: false }); num.renderOrder = 3; num.material.onBeforeCompile = glow(0).onBeforeCompile;
      const g = group(fr, mesh(pg, pm, 0, 0, 0, { cast: false, recv: false }), num); g.position.x = (i - 1) * LW; return { g, cv, tx, m, pm, num, i }; }); this.gateG = group(...this.gates.map(g => g.g)); s.add(this.gateG);
    // the star we are chasing, and the things found along the way
    this.star = group(mesh(G.star(1.1, .4, .58, 5, .18), std(0xffcf2e, { emissive: 0xffa200, ei: .9, rough: .25, rim: 1 }), 0, 0, 0, { cast: false })); for (const q of [-1, 1]) this.star.add(mesh(G.sphere(.15, 14), std(0x1a0f1f, { rough: .05 }), q * .25, .12, .42, { s: [1, 1.4, .5], cast: false })); s.add(this.star);
    const wedge = G.shape(q => { q.moveTo(0, 0); q.lineTo(4, 0); q.lineTo(0, 1.25); q.lineTo(0, 0); }, LW * 3, .04).rotateY(-PI / 2); this.ramp = group(mesh(wedge, std(0x24d0ff, { emissive: 0x0a90ff, ei: .55, rough: .2, rim: .8 }), 0, .62, 0)); const up = Math.atan2(1.25, 4); for (const z of [1.1, 0, -1.1]) { const c = mesh(G.shape(q => { q.moveTo(-1, -.35); q.lineTo(0, .25); q.lineTo(1, -.35); q.lineTo(1, 0); q.lineTo(0, .6); q.lineTo(-1, 0); q.lineTo(-1, -.35); }, .02, .02), glow(0xffffff, 1.5), 0, .72 - z * .3125, z, { cast: false, r: [-PI / 2 + up, 0, 0] }); this.ramp.add(c); } s.add(this.ramp);
    this.magnet = group(mesh(G.torus(.45, .17, 30, PI), std(0xff3d4f, { rough: .25, emissive: 0xff1030, ei: .3 }), 0, .1, 0), ...[-1, 1].flatMap(q => [mesh(G.cyl(.17, .17, .35), std(0xff3d4f, { rough: .25, emissive: 0xff1030, ei: .3 }), q * .45, -.07, 0), mesh(G.cyl(.175, .175, .2), std(0xffffff, { metal: .4, rough: .2 }), q * .45, -.33, 0)])); s.add(this.magnet);
    this.rocks = Array.from({ length: 5 }, (_, i) => { const m = mesh(new THREE.IcosahedronGeometry(.95, 1), rock); s.add(m); return m; });
    this.coins = Array.from({ length: 18 }, () => { const m = mesh(coinGeo(), coinMat()); s.add(m); return m; });
    this.streaks = Array.from({ length: 14 }, () => { const m = mesh(new THREE.BoxGeometry(.03, .03, 1), glow(0xbfe6ff, .9, { transparent: true, opacity: .7 }), 0, 0, 0, { cast: false }); m.position.set(rnd(3, 14) * (Math.random() < .5 ? -1 : 1), rnd(-3, 9), -rnd(0, 90)); s.add(m); return m; });
  }
  paint(k) { const l = this.look; l.kTop.value.set(...k.top); l.kLow.value.set(...k.low); l.kHz.value.set(...k.hz); l.kAu.value.set(...k.au); this.scene.fog.color.set(k.fog); this.road?.value.set(...k.road); }
  enter() {
    const { app } = this, m = app.mango; this.scene.add(m.root, app.fx.points); if (save.hatched) this.scene.add(app.dragon.root); m.root.scale.setScalar(.86); this.r = app.road || 0; this.paint(LOOK[this.r]);
    app.engine.fx.tilt = 0; app.engine.fx.bloom = .95; this.lane = 1; this.x = 0; this.speed = 0; this.got = false; this.n = 0; this.streak = 0; this.right = 0; this.t = 0; this.done = false; this.boost = 0; this.q = null; this.retry = false; this.tries = 0; this.y = 0; this.vy = 0; this.air = false; this.pull = 0; this.phase = 'wait'; this.gateG.position.z = -999; this.snap = true; this.clearFun(); this.star.position.set(0, 6, -60);
    app.ui.progress(0, TOTAL); app.ui.question(null); this.start();
  }
  async start() { this.app.ui.say(this.r === 0 && !save.roads[0] ? 'Catch the runaway star! Touch the road to steer.' : 'Catch the star!'); await wait(1); if (this.app.world === this) this.fun(); }
  clearFun() { this.ramp.position.z = this.magnet.position.z = 99; this.rocks.forEach(o => { o.position.z = 99; }); this.coins.forEach(c => { c.visible = false; }); }
  // A stretch with no question on screen: just play.
  fun() {
    const kind = LOOK[this.r].fun[this.n % 6]; this.phase = 'fun'; this.clearFun(); this.app.ui.question(null); this.left = 62; const put = (i, ln, z, y = .85) => { const c = this.coins[i]; c.visible = true; c.position.set((ln - 1) * LW, y, z); };
    if (kind === 'coins') { let ln = 1; for (let i = 0; i < 15; i++) { if (i && i % 5 === 0) ln = ln === 1 ? (Math.random() < .5 ? 0 : 2) : 1; put(i, ln, -30 - i * 2.4); } }
    if (kind === 'ramp') { this.ramp.position.set(0, 0, -36); const sp = [9.5, 12.5, 14][save.age] * 1.35; for (let i = 0; i < 9; i++) { const t = .08 + i * .11; put(i, 1, -38 - t * sp, 2 + 10.5 * t - 10 * t * t); put(i + 9, i % 2 * 2, -38 - t * sp, 2 + 10.5 * t - 10 * t * t); } }
    if (kind === 'magnet') { this.magnet.position.set((int3() - 1) * LW, 1.2, -30); for (let i = 0; i < 18; i++) put(i, i % 3, -40 - (i / 3 | 0) * 4.4); }
    if (kind === 'rocks') { let free = 1, k = 0, c = 0; for (let row = 0; row < 3; row++) { free = row ? clamp(free + (Math.random() < .5 ? -1 : 1), 0, 2) : int3(); const z = -34 - row * 14; [0, 1, 2].filter(l => l !== free).slice(0, save.age === 0 ? 1 : 2).forEach(l => { if (k < 5) this.rocks[k++].position.set((l - 1) * LW, .75, z); }); for (let j = 0; j < 4; j++) put(c++, free, z + 3.6 - j * 2.2); } }
  }
  ask() {
    this.phase = 'ask'; this.app.ui.question(null); if (!this.retry) { this.tries = 0; this.q = makeQuestion(save.age, this.r, clamp(Math.floor(save.mathLevel[this.r]), 0, 3)); } const q = this.q; this.passed = false; if (this.retry) q.options = q.options.slice().sort(() => Math.random() - .5);
    this.gates.forEach((g, i) => { const x = g.cv.getContext('2d'); x.clearRect(0, 0, 256, 256); const s = String(q.options[i]); drawText(x, s, 128, 128, s.length > 2 ? 122 : 168, { fill: '#fff', stroke: '#1a1450', lw: 30 }); g.tx.needsUpdate = true; g.num.visible = true; g.ok = q.options[i] === q.answer; g.m.emissiveIntensity = g.ok && this.tries > 1 ? 3.2 : .8; });
    this.gateG.position.z = -[70, 82, 88][save.age] - (this.retry ? 22 : 0); this.app.ui.question(q, this.retry); speak(q.say);
  }
  pointer(type, ray, ndc) { if (type === 'up' || this.done) return; const l = clamp(Math.floor((ndc.x * (this.app.engine.portrait ? 1 : 1.9) + 1) / 2 * 3), 0, 2); if (l !== this.lane) { this.lane = l; sfx('step'); } }
  key(k) { if (k === 'ArrowLeft' || k === 'a') this.lane = Math.max(0, this.lane - 1); if (k === 'ArrowRight' || k === 'd') this.lane = Math.min(2, this.lane + 1); }
  answer() {
    const { app } = this, g = this.gates[this.lane], p = V3((this.lane - 1) * LW, 1.6, -1), lv = save.mathLevel; this.passed = true; const st = save.stats.math; if (!this.retry) st[1]++;
    if (g.ok) {
      if (!this.retry) { st[0]++; this.right++; this.streak++; lv[this.r] = Math.min(3, lv[this.r] + .34); } this.n++; sfx('good', Math.min(this.streak, 6)); sfx('whoosh'); this.boost = 1; app.mango.play('yay', .9); app.fx.confetti(p, 40); app.earn(this.streak > 2 ? 3 : 2, p); app.ui.progress(this.n, TOTAL); app.ui.answer(this.q.answer); this.retry = false;
    } else { this.streak = 0; lv[this.r] = Math.max(0, lv[this.r] - .5); sfx('bad'); app.mango.play('no', 1); app.shake(.2); g.num.visible = false; app.fx.burst(p, 18, { color: 0x9aa6d8, v: 4, size: .6, k: .8 }); this.retry = true; this.tries++; this.slow = 1; app.ui.say("Almost! Let's look at it together."); }
    store();
  }
  // The star slows down, and Mango leaps up and catches it.
  async finish() {
    this.done = true; this.phase = 'end'; const { app } = this, s = this.star, a = s.position.clone(); app.ui.question(null); this.lane = 1; app.ui.say('You caught up! Jump!'); this.boost = 1; await tween(1.7, t => { s.position.set(lerp(a.x, 0, t), lerp(a.y, 3.4, t), lerp(a.z, -1.4, t)); }); if (app.world !== this) return;
    this.vy = 8.5; this.air = true; sfx('jump'); await wait(.32); this.got = true; sfx('win'); app.fx.confetti(V3(0, 3.6, -1), 150); app.fx.burst(V3(0, 3.4, -1), 40, { color: 0xffd23f, v: 6, size: .6, kind: 2, life: 1.2 }); app.mango.play('yay', 1.5); await wait(1.9); if (app.world !== this) return; const n = this.right >= 6 ? 3 : this.right >= 4 ? 2 : 1; save.roads[this.r] = Math.max(save.roads[this.r], n); app.win('math', n);
  }
  update(dt) {
    const { app } = this, m = app.mango, cam = app.engine.camera, pt = app.engine.portrait, t = this.t += dt;
    this.boost = Math.max(0, this.boost - dt * .85); this.slow = Math.max(0, (this.slow || 0) - dt * .8); const base = [9.5, 12.5, 14][save.age] * (this.phase === 'fun' ? 1.35 : 1), sp = this.speed = damp(this.speed, base * (1 + smooth(0, .7, this.boost) * 1.5) * (1 - this.slow * .55), 4, dt), dz = sp * dt; this.dist.value += dz;
    this.hot.value = this.boost; app.engine.fx.speed = damp(app.engine.fx.speed, smooth(0, .8, this.boost), 8, dt);
    U.bend.value.set(sin(t * .23) * .0011, sin(t * .17 + 1) * .0007 - .0006);
    if (this.air) { this.y += this.vy * dt; this.vy -= 20 * dt; if (this.y <= 0) { this.y = 0; this.air = false; app.mango.bump(-6); sfx('step'); } }
    const rz = this.ramp.position.z += dz; if (!this.air && rz > -2 && rz < 2.2) this.y = Math.max(0, (rz + 2) / 4 * 1.25); if (!this.air && rz >= 2.2 && rz < 6 && this.y > 0) { this.air = true; this.vy = 10.5; sfx('jump'); app.mango.play('yay', 1); this.boost = Math.max(this.boost, .5); }
    const px = this.x; this.x = damp(this.x, (this.lane - 1) * LW, 9, dt); const vx = (this.x - px) / Math.max(dt, .001), y = .55 + sin(t * 2.6) * .06 + this.y; m.root.position.set(this.x, y + .1, 0); m.root.rotation.set(0, PI + clamp(-vx * .035, -.5, .5), 0); m.update(dt, { mode: 'surf' }); m.root.rotation.z = clamp(-vx * .035, -.45, .45); this.board.position.set(this.x, y, 0); this.board.rotation.set(sin(t * 2) * .04 - this.boost * .12, clamp(-vx * .035, -.4, .4), clamp(-vx * .05, -.6, .6)); U.hero.value.set(this.x, y, 0);
    for (let i = 0; i < 2 + this.boost * 3; i++) if (Math.random() < dt * 60) app.fx.emit(this.x + rnd(-.3, .3), y - .05, 1, { v: .5, vz: sp * .7, color: [0xff5fc0, 0xffb84d, 0x6fe8ff][i % 3], size: .5, life: .55, k: 1.6 });
    if (this.phase === 'fun' && (this.left -= dz) < 0) this.ask();
    const gz = this.gateG.position.z += dz; if (this.phase === 'ask' && !this.passed) { if (gz > -.8) this.answer(); this.gates.forEach((g, i) => { g.g.scale.setScalar(damp(g.g.scale.x, i === this.lane ? 1.08 : .95, 8, dt)); g.pm.uniforms.k.value = i === this.lane ? 1.5 : .8; }); }
    if (this.phase === 'ask' && this.passed && gz > 12) { if (this.retry) this.ask(); else if (this.n >= TOTAL) this.finish(); else this.fun(); }
    // the star comes closer with every right answer
    if (!this.done) { const S = this.star.position, z = -58 + this.n * 7.2 + sin(t * .7) * 1.5; S.z = damp(S.z, z, 1.2, dt); S.x = damp(S.x, sin(t * .8) * 2.6, 2, dt); S.y = damp(S.y, 6.6 - this.n * .22 + sin(t * 2.2) * .35, 2, dt); } else if (this.got) this.star.position.set(this.x, y + 2.5, 0); this.star.rotation.set(0, sin(t * 1.6) * .4, sin(t * 2.4) * .2); if (Math.random() < dt * 26) { const S = this.star.position; app.fx.emit(S.x, S.y, S.z - .5, { v: .5, vz: -1, color: 0xffd23f, size: .5, life: .9, k: 1.5 }); }
    // magnet and rocks
    this.pull = Math.max(0, this.pull - dt); const mg = this.magnet.position; if (this.pull <= 0) { mg.z += dz; this.magnet.rotation.y = t * 2; this.magnet.scale.setScalar(1.25); if (abs(mg.z) < 1 && abs(mg.x - this.x) < 1.3) { this.pull = 5; sfx('buy'); app.fx.burst(mg, 20, { color: 0xff5d6f, v: 4, size: .4, kind: 2 }); } } else { mg.set(this.x, y + 2.35, 0); this.magnet.scale.setScalar(.8 * smooth(0, .4, this.pull)); if (this.pull < .1) mg.z = 99; }
    for (const o of this.rocks) { o.position.z += dz; o.rotation.x += dt; o.rotation.y += dt * .7; if (abs(o.position.z) < .9 && abs(o.position.x - this.x) < 1.25 && this.y < 1) { o.position.z = 99; this.slow = 1; sfx('bad'); app.shake(.2); app.mango.play('no', .7); app.fx.burst(V3(this.x, 1, 0), 22, { color: 0xb59aff, v: 4, size: .4, k: 1 }); } }
    this.coins.forEach((c, i) => { if (!c.visible) return; const q = c.position; q.z += dz; c.rotation.y = t * 4 + i * .4; if (this.pull > 0 && q.z > -13) { const f = 1 - Math.exp(-9 * dt); q.x += (this.x - q.x) * f; q.y += (y + .8 - q.y) * f; q.z += (0 - q.z) * f * .4; } if (abs(q.z) < 1.1 && abs(q.x - this.x) < 1 && abs(q.y - y - .5) < 1.5) { c.visible = false; app.earn(1, q, true); app.fx.burst(q, 5, { color: 0xffd23f, v: 2.2, size: .32, life: .45, kind: 2 }); } if (q.z > 8) c.visible = false; });
    for (const o of this.props) { o.position.z += dz; o.rotation.y += o.userData.r * dt; if (o.userData.k) o.rotation.x += o.userData.r * dt; if (o.position.z > 14) { o.position.z -= 165; o.position.x = (o.position.x > 0 ? 1 : -1) * rnd(9, 22); } }
    for (const k of this.streaks) { k.position.z += dz * 2.2; k.scale.z = 1 + sp * .1 + this.boost * 8; if (k.position.z > 10) k.position.z -= 100; } this.planets.forEach((p, i) => { p.rotation.y += dt * .05; });
    const f = pt ? 66 : 54, fv = f + this.boost * 14; cam.position.set(damp(this.snap ? 0 : cam.position.x, this.x * (pt ? .3 : .45), 5, dt), pt ? 6.1 : 4.4, pt ? 10.8 : 8.2); cam.lookAt(this.x * .22, (pt ? 1.9 : 1.7) + this.y * .35, -9); cam.rotation.z += clamp(vx * .003, -.05, .05); cam.fov = this.snap ? f : damp(cam.fov, fv, 5, dt); cam.updateProjectionMatrix(); this.snap = false;
    if (save.hatched) app.dragon.update(dt, V3(this.x + 1.5, 2.5, -.2), PI); this.sun.follow(V3(0, 0, -5));
  }
  exit() { this.app.engine.fx.speed = 0; U.bend.value.set(0, 0); this.app.mango.root.rotation.set(0, 0, 0); }
}
