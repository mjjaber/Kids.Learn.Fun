// Comet Run (math): steer Mango through the gate that holds the answer.
import { THREE, V3, C, U, uni, std, glow, mesh, group, G, shader, sky, envFrom, lights, lerp, damp, clamp, smooth, sin, cos, abs, PI, TAU, rnd, fuse, wait, tween, canvasTex, drawText, coinGeo, coinMat } from './kit.js';
import { makeQuestion } from './logic.js';
import { save, store } from './save.js';
import { sfx, speak } from './audio.js';
const LW = 2.5, TOTAL = 8, GC = [0x22d3ff, 0xff4fa0, 0xffc83d];

export class Run {
  constructor(app) {
    this.app = app; const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog(0x5a1f78, 60, 165);
    const dome = sky(`
      float y=d.y; c=mix(vec3(.2,.05,.38),vec3(.012,.02,.12),smoothstep(-.1,.55,y)); c=mix(c,vec3(1.,.36,.35),.75*exp(-abs(y+.02)*8.)*smoothstep(1.,-.6,d.z));
      float n=fbm(d.xy*2.6+vec2(d.z*1.5,uTime*.01)), m=fbm(d.yz*3.4+n*2.); c+=vec3(.12,.5,.85)*pow(n,3.)*1.3*smoothstep(-.1,.4,y)+vec3(.95,.2,.6)*pow(m,4.)*1.25;
      float ax=d.x/max(.2,abs(d.z)); float w=fbm(vec2(ax*2.4+uTime*.07,uTime*.05)); float cu=smoothstep(.0,.05,y-.12-w*.22)*exp(-max(y-.12-w*.22,0.)*6.5); c+=mix(vec3(.05,1.,.65),vec3(.4,.35,1.),clamp((y-.2)*2.2,0.,1.))*cu*(.55+.45*vn(vec2(ax*26.,uTime*.4)))*.6;
      for(int i=0;i<2;i++){ vec3 g=d*(float(i)*46.+58.); vec2 q=g.xy+g.z*1.7; vec2 id=floor(q); float h=hash(id); float st=smoothstep(.985,1.,h)*smoothstep(.35,.0,length(fract(q)-.5)); c+=st*(1.4+sin(uTime*3.+h*400.))*vec3(1.,.95,.85); }`);
    s.add(dome); s.environment = envFrom(app.engine.renderer, dome); s.environmentIntensity = 1.3;
    this.sun = lights(s, { sun: 0xffc8e0, k: 2.4, sky: 0x8fb0ff, ground: 0xff5fa0, h: 1.5, dir: V3(5, 13, 7), size: 12, low: app.engine.low });
    // glowing glass track
    this.dist = uni(0);
    const tr = mesh(new THREE.PlaneGeometry(LW * 3 + .5, 190, 1, 120).rotateX(-PI / 2).translate(0, 0, -80), shader('', `uniform float uD; uniform float uHot; uniform vec3 uHero; void main(){ float x=(vUv.x-.5)*${(LW * 3 + .5).toFixed(2)}, z=vW.z-uD; float e=smoothstep(3.72,3.95,abs(x)); float ln=smoothstep(.07,.02,abs(abs(x)-${(LW / 2).toFixed(2)}))*step(.42,fract(z*.22)); float ch=smoothstep(.09,.0,abs(fract(z*.09+abs(x)*.045)-.5)); vec3 base=mix(vec3(.07,.05,.3),vec3(.16,.07,.44),fract(z*.0225)>.5?1.:0.); float fr=pow(1.-max(vV.y,0.),4.); vec3 c=base+vec3(.35,.4,1.)*fr*.55; c+=vec3(.2,.45,1.)*ch*.14; c+=vec3(.7,.9,1.4)*ln*.8; vec3 rb=.5+.5*cos(6.283*(z*.012+uTime*.1+vec3(0.,.33,.67))); c=mix(c,rb*2.1+.25,e); float g=exp(-length(vec2(x-uHero.x,(vW.z-uHero.z)*.7))*1.1); c+=vec3(1.,.55,.2)*g*(.5+uHot); gl_FragColor=vec4(c,mix(.86,1.,e)); }`, { uD: this.dist, uHero: U.hero, uHot: this.hot = uni(0) }, { transparent: true }), 0, 0, 0, { cast: false, recv: false }); s.add(tr);
    const shadow = mesh(new THREE.PlaneGeometry(9, 14).rotateX(-PI / 2), new THREE.ShadowMaterial({ opacity: .45 }), 0, .02, 0, { cast: false }); s.add(shadow);
    // passing scenery
    this.props = []; const cry = [0x5ff2ff, 0xff7ad9, 0xffc83d, 0x9a7bff].map(c => std(c, { flat: 1, rough: .12, emissive: c, ei: .55, rim: 1.2, env: 1.4 })), rock = std(0x7a5cc0, { flat: 1, rough: .8, rim: 1, rimColor: 0xff9ad0 });
    for (let i = 0; i < 46; i++) { const kind = i % 3, sd = i % 2 ? 1 : -1; let o;
      if (kind === 0) { o = group(); for (let j = 0; j < 4; j++) { const h = rnd(1.2, 3.4); o.add(mesh(G.gem(rnd(.25, .5), h), cry[(i / 3 | 0) % 4], rnd(-.7, .7), h * .3, rnd(-.7, .7), { r: [rnd(-.3, .3), j, rnd(-.4, .4)], cast: false })); } o.add(mesh(new THREE.IcosahedronGeometry(1.3, 1), rock, 0, -.8, 0, { s: [1, .6, 1] })); o = fuse(o); o.children.forEach(m => { m.castShadow = false; }); }
      else if (kind === 1) o = mesh(new THREE.IcosahedronGeometry(rnd(.4, 1.5), 1), rock, 0, 0, 0, { cast: false }); else o = mesh(new THREE.OctahedronGeometry(rnd(.15, .35)), cry[i % 4], 0, 0, 0, { cast: false });
      o.position.set(sd * rnd(6.5, 20), rnd(-4, 5), -rnd(0, 150)); o.userData = { r: rnd(-.6, .6), k: kind }; s.add(o); this.props.push(o); }
    const pl = (r, c1, c2, x, y, z, ring) => { const g = group(mesh(G.sphere(r, 40), shader('', `uniform vec3 a,b; void main(){ float n=fbm(vec2(vN.x*2.+vN.y*3.,vN.y*6.+uTime*.02)); vec3 c=mix(a,b,smoothstep(.3,.7,n)); float l=dot(vN,normalize(vec3(.5,.6,.6)))*.5+.5; gl_FragColor=vec4(c*mix(.15,1.15,l)+b*pow(1.-max(dot(vN,vV),0.),3.)*.7,1.); }`, { a: uni(C(c1)), b: uni(C(c2)) }), 0, 0, 0, { cast: false })); if (ring) g.add(mesh(new THREE.TorusGeometry(r * 1.65, r * .22, 2, 70), glow(ring, .9), 0, 0, 0, { r: [1.2, .35, 0], s: [1, 1, .05], cast: false })); g.position.set(x, y, z); s.add(g); return g; };
    this.planets = [pl(13, 0xff5d8f, 0xffb35c, -44, 26, -135, 0xffd9a0), pl(7, 0x1f8fd6, 0x7dffe0, 38, 20, -120), pl(4, 0x7c4dff, 0xff9ae0, 20, 36, -140, 0x8fe6ff)];
    // board
    this.board = group(mesh(G.cap(.42, 1.5), std(0x1fd1ff, { rough: .15, rim: 1, env: 1.4 }), 0, 0, 0, { r: [PI / 2, 0, 0], s: [1.25, 1, .28] }), mesh(G.cap(.2, 1.7), std(0xffc83d, { rough: .2 }), 0, .06, 0, { r: [PI / 2, 0, 0], s: [1, 1, .3] }), mesh(G.cap(.26, 1.4), glow(0xff5fc0, 3), 0, -.1, 0, { r: [PI / 2, 0, 0], s: [1.2, 1, .2], cast: false })); s.add(this.board);
    // three gates, reused
    this.gates = [0, 1, 2].map(i => { const c = GC[i], cv = document.createElement('canvas'); cv.width = cv.height = 256; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const m = std(c, { rough: .2, emissive: c, ei: .9, rim: .6 }), fr = group(mesh(G.torus(1.12, .13, 40, PI), m, 0, 1.55, 0), mesh(G.cyl(.13, .13, 1.55), m, -1.12, .78, 0), mesh(G.cyl(.13, .13, 1.55), m, 1.12, .78, 0));
      const pg = new THREE.ShapeGeometry((() => { const q = new THREE.Shape(); q.moveTo(-1.02, 0); q.lineTo(1.02, 0); q.lineTo(1.02, 1.55); q.absarc(0, 1.55, 1.02, 0, PI); q.lineTo(-1.02, 0); return q; })(), 24);
      const pm = shader('', `uniform vec3 a; uniform float k; void main(){ float n=fbm(vW.xy*1.6+vec2(0.,-uTime*.8)); gl_FragColor=vec4(a*(.35+n*.9)*k,.42); }`, { a: uni(C(c)), k: uni(1) }, { transparent: true, side: THREE.DoubleSide, depthWrite: false });
      const num = mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false }), 0, 1.45, .12, { cast: false, recv: false }); num.renderOrder = 3; const oc = num.material.onBeforeCompile; num.material.onBeforeCompile = glow(0).onBeforeCompile;
      const g = group(fr, mesh(pg, pm, 0, 0, 0, { cast: false, recv: false }), num); g.position.x = (i - 1) * LW; return { g, cv, tx, m, pm, num, i }; }); this.gateG = group(...this.gates.map(g => g.g)); s.add(this.gateG);
    this.fin = group(); for (let i = 0; i < 9; i++) this.fin.add(mesh(G.torus(4.8 + i * .16, .09, 60, PI), glow(new THREE.Color().setHSL(i / 9, 1, .55), 1.7), 0, 0, -i * .1, { cast: false })); s.add(this.fin);
    this.coins = Array.from({ length: 14 }, () => { const m = mesh(coinGeo(), coinMat()); s.add(m); return m; });
    this.streaks = Array.from({ length: 34 }, () => { const m = mesh(new THREE.BoxGeometry(.03, .03, 1), glow(0xbfe6ff, .9, { transparent: true, opacity: .7 }), 0, 0, 0, { cast: false }); m.position.set(rnd(3, 14) * (Math.random() < .5 ? -1 : 1), rnd(-3, 9), -rnd(0, 90)); s.add(m); return m; });
  }
  enter() {
    const { app } = this, m = app.mango; this.scene.add(m.root, app.fx.points); if (save.hatched) this.scene.add(app.dragon.root); m.root.scale.setScalar(.86);
    app.engine.fx.tilt = 0; app.engine.fx.bloom = 1.15; this.lane = 1; this.x = 0; this.speed = 0; this.n = 0; this.streak = 0; this.won = 0; this.right = 0; this.t = 0; this.level = save.level[0]; this.done = false; this.boost = 0; this.fin.visible = false; this.q = null; this.retry = false; this.gateG.position.z = -999; this.snap = true; this.tries = 0;
    app.ui.progress(0, TOTAL); this.start();
  }
  async start() { this.app.ui.say(save.age === 0 ? 'Touch the road to steer!' : 'Touch the road to steer. Fly through the right answer!'); await wait(2.2); if (this.app.world === this) this.next(); }
  next() {
    if (!this.retry) this.tries = 0; if (!this.retry) this.q = makeQuestion(save.age, clamp(Math.floor(this.level), 0, 3)); const q = this.q; this.passed = false; this.said = false;
    this.gates.forEach((g, i) => { const x = g.cv.getContext('2d'); x.clearRect(0, 0, 256, 256); const s = String(q.options[i]); drawText(x, s, 128, 128, s.length > 2 ? 122 : 168, { fill: '#fff', stroke: '#1a1450', lw: 30 }); g.tx.needsUpdate = true; g.g.scale.setScalar(1); g.g.visible = true; g.num.visible = true; g.pm.uniforms.k.value = 1; g.m.emissiveIntensity = .9; g.ok = q.options[i] === q.answer; if (g.ok && this.tries > 1) g.m.emissiveIntensity = 3.2; });
    const lead = [74, 72, 78][save.age] + (this.retry ? 8 : 0); this.gateG.position.z = -lead; let ln = this.lane; this.coins.forEach((c, i) => { if (i % 5 === 0) ln = clamp(ln + (Math.random() < .5 ? -1 : 1), 0, 2); c.visible = i < 10; c.position.set((ln - 1) * LW, .85, -14 - i * 2.6); });
    this.app.ui.question(q); speak(q.say);
  }
  pointer(type, ray, ndc) { if (type === 'up' || this.done) return; const l = clamp(Math.floor((ndc.x * (this.app.engine.portrait ? 1 : 1.9) + 1) / 2 * 3), 0, 2); if (l !== this.lane) { this.lane = l; sfx('step'); } }
  key(k) { if (k === 'ArrowLeft' || k === 'a') this.lane = Math.max(0, this.lane - 1); if (k === 'ArrowRight' || k === 'd') this.lane = Math.min(2, this.lane + 1); }
  answer() {
    const { app } = this, g = this.gates[this.lane], p = V3((this.lane - 1) * LW, 1.6, -1); this.passed = true; const st = save.stats.math; if (!this.retry) st[1]++;
    if (g.ok) {
      if (!this.retry) { st[0]++; this.right++; this.streak++; this.level = Math.min(3, this.level + .34); } this.n++; sfx('good', Math.min(this.streak, 6)); sfx('whoosh'); this.boost = 1; app.mango.play('yay', .9); app.fx.confetti(p, 50); app.fx.burst(p, 40, { colors: [GC[this.lane], 0xffffff], v: 7, size: .5, kind: 2, k: 2 }); app.earn(this.streak > 2 ? 3 : 2, p); app.ui.progress(this.n, TOTAL); app.ui.answer(this.q.answer); this.retry = false;
    } else {
      this.streak = 0; this.level = Math.max(0, this.level - .5); sfx('bad'); app.mango.play('no', 1); app.shake(.25); g.num.visible = false; app.fx.burst(p, 26, { color: 0x9aa6d8, v: 4, size: .6, k: .8 }); this.retry = true; this.tries++; this.slow = 1; const ok = this.gates.find(q => q.ok); ok.m.emissiveIntensity = 4; app.ui.say('Almost! Try that one again.');
    }
    store();
  }
  async finish() { this.done = true; const { app } = this; app.ui.question(null); this.fin.visible = true; this.fin.position.z = -60; this.boost = 1.4; await wait(1.9); sfx('win'); app.fx.confetti(V3(0, 3, -3), 160); app.mango.play('yay', 1.5); await wait(1.5); if (app.world === this) app.win('math', this.right >= 7 ? 3 : this.right >= 4 ? 2 : 1); }
  update(dt) {
    const { app } = this, m = app.mango, cam = app.engine.camera, pt = app.engine.portrait, t = this.t += dt;
    this.boost = Math.max(0, this.boost - dt * .85); this.slow = Math.max(0, (this.slow || 0) - dt * .8); const base = [9.5, 12.5, 14][save.age] + this.n * .35, sp = this.speed = damp(this.speed, base * (1 + smooth(0, .7, this.boost) * 1.5) * (1 - this.slow * .55), 4, dt), dz = sp * dt; this.dist.value += dz;
    this.hot.value = this.boost; app.engine.fx.speed = damp(app.engine.fx.speed, smooth(0, .8, this.boost), 8, dt);
    U.bend.value.set(sin(t * .23) * .0011, sin(t * .17 + 1) * .0007 - .0006);
    const px = this.x; this.x = damp(this.x, (this.lane - 1) * LW, 9, dt); const vx = (this.x - px) / Math.max(dt, .001), y = .55 + sin(t * 2.6) * .06; m.root.position.set(this.x, y + .1, 0); m.root.rotation.set(0, PI + clamp(-vx * .035, -.5, .5), 0); m.update(dt, { mode: 'surf' }); m.root.rotation.z = clamp(-vx * .035, -.45, .45); this.board.position.set(this.x, y, 0); this.board.rotation.set(sin(t * 2) * .04 - this.boost * .12, clamp(-vx * .035, -.4, .4), clamp(-vx * .05, -.6, .6)); U.hero.value.set(this.x, y, 0);
    for (let i = 0; i < 2 + this.boost * 3; i++) if (Math.random() < dt * 60) app.fx.emit(this.x + rnd(-.3, .3), y - .05, 1, { v: .5, vz: sp * .7, color: [0xff5fc0, 0xffb84d, 0x6fe8ff][i % 3], size: .5, life: .55, k: 1.6 });
    const gz = this.gateG.position.z += dz; if (this.q && !this.passed) { if (gz > -.8) this.answer(); this.gates.forEach((g, i) => { g.g.scale.setScalar(damp(g.g.scale.x, i === this.lane ? 1.08 : .95, 8, dt)); g.pm.uniforms.k.value = i === this.lane ? 1.5 : .8; }); }
    if (this.passed && gz > 14 && !this.done) { if (this.n >= TOTAL) this.finish(); else this.next(); } if (this.fin.visible) this.fin.position.z += dz;
    this.coins.forEach((c, i) => { if (!c.visible) return; c.position.z += dz; c.rotation.y = t * 4 + i * .4; if (abs(c.position.z) < 1 && abs(c.position.x - this.x) < 1) { c.visible = false; app.earn(1, c.position, true); app.fx.burst(c.position, 8, { color: 0xffd23f, v: 2.5, size: .35, life: .5, kind: 2 }); } if (c.position.z > 8) c.visible = false; });
    for (const o of this.props) { o.position.z += dz; o.rotation.y += o.userData.r * dt; if (o.userData.k) o.rotation.x += o.userData.r * dt; if (o.position.z > 14) { o.position.z -= 165; o.position.x = (o.position.x > 0 ? 1 : -1) * rnd(6.5, 20); } }
    for (const k of this.streaks) { k.position.z += dz * 2.2; k.scale.z = 1 + sp * .1 + this.boost * 8; if (k.position.z > 10) k.position.z -= 100; } this.planets.forEach((p, i) => { p.rotation.y += dt * .05; });
    const f = pt ? 66 : 54, fv = f + this.boost * 14; cam.position.set(damp(this.snap ? 0 : cam.position.x, this.x * (pt ? .3 : .45), 5, dt), pt ? 6.1 : 4.4, pt ? 10.8 : 8.2); cam.lookAt(this.x * .22, pt ? 1.9 : 1.7, -9); cam.rotation.z += clamp(vx * .003, -.05, .05); cam.fov = this.snap ? f : damp(cam.fov, fv, 5, dt); cam.updateProjectionMatrix(); this.snap = false;
    if (save.hatched) app.dragon.update(dt, V3(this.x + 1.5, 2.5, -.2), PI); this.sun.follow(V3(0, 0, -5));
  }
  exit() { this.app.engine.fx.speed = 0; U.bend.value.set(0, 0); this.app.mango.root.rotation.set(0, 0, 0); }
}
