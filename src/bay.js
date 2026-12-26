// Bubble Bay (English): pop letter bubbles in order to spell the picture.
import { THREE, V3, C, U, uni, std, glow, mesh, group, G, shader, sky, envFrom, lights, NOISE, noise, lerp, damp, clamp, smooth, sin, cos, abs, PI, TAU, rnd, fuse, wait, tween, ease, textTex, seeded } from './kit.js';
import { pickWords, makeLetters } from './logic.js';
import { bubbleMat } from './hub.js';
import { makeThing } from './things.js';
import { save, store } from './save.js';
import { sfx, speak } from './audio.js';
const LC = ['#ff4f86', '#ff8f1f', '#12a86b', '#6a4dff', '#0f8fe0', '#d63bc4'];

export class Bay {
  constructor(app) {
    this.app = app; const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog(0x0f86ba, 13, 46);
    const dome = sky(`float y=d.y; c=mix(vec3(.005,.12,.3),vec3(.02,.42,.66),smoothstep(-.35,.12,y)); c=mix(c,vec3(.25,.95,.98),smoothstep(.05,.75,y)); vec2 q=d.xz/max(d.y,.08); float k=pow(1.-abs(vn(q*2.2+uTime*.35)-vn(q*2.5-uTime*.3+7.)),10.); c+=k*smoothstep(.18,.7,y)*.9;`);
    s.add(dome); s.environment = envFrom(app.engine.renderer, dome); s.environmentIntensity = .55; this.sun = lights(s, { sun: 0xfff0dc, k: 2.3, sky: 0xc4ecff, ground: 0x4a7a9a, h: 1.3, dir: V3(-4, 14, 7), size: 14, low: app.engine.low });
    // sand with moving light
    const sg = new THREE.PlaneGeometry(90, 70, 90, 70).rotateX(-PI / 2), p = sg.attributes.position; this.floor = (x, z) => -5.2 + noise(x * .16 + 30, z * .16 + 30) * 2 + smooth(6, 24, -z) * 2.5 + smooth(9, 24, abs(x)) * 3 - smooth(-5, 0, z) * 2.4; for (let i = 0; i < p.count; i++) p.setY(i, this.floor(p.getX(i), p.getZ(i) - 18)); sg.computeVertexNormals();
    const sm = std(0xc79a68, { rough: .95, rim: 0, env: .3 }), o0 = sm.onBeforeCompile; sm.onBeforeCompile = h => { o0(h); h.uniforms.uTime = U.time; h.vertexShader = 'varying vec3 vP;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;'); h.fragmentShader = `varying vec3 vP; uniform float uTime;\n${NOISE}\n` + h.fragmentShader.replace('#include <emissivemap_fragment>', `float ca=pow(1.-abs(vn(vP.xz*.9+uTime*.4)-vn(vP.xz*1.05-uTime*.35+5.)),12.); totalEmissiveRadiance+=vec3(.55,.95,.85)*ca*.3; diffuseColor.rgb*=.9+.14*sin(vP.z*5.+sin(vP.x*1.2)*1.5);`); }; s.add(mesh(sg, sm, 0, 0, -18, { cast: false }));
    // seaweed
    const wg = new THREE.PlaneGeometry(.42, 1, 1, 9).translate(0, .5, 0), wm = shader('float ph=instanceMatrix[3].x*2.+instanceMatrix[3].z; p.x+=sin(uTime*1.3+uv.y*3.5+ph)*.22*uv.y; p.x*=mix(1.,.25,uv.y); p.z+=cos(uTime+uv.y*2.5+ph)*.12*uv.y;', `void main(){ float z=length(vW-cameraPosition); vec3 c=mix(vec3(.01,.3,.32),vec3(.35,.95,.45),vUv.y); c*=.8+.4*smoothstep(.1,0.,abs(vUv.x-.5)); c=mix(c,vec3(.03,.45,.66),smoothstep(12.,52.,z)); gl_FragColor=vec4(c,1.); }`, {}, { side: THREE.DoubleSide });
    const wd = new THREE.InstancedMesh(wg, wm, 260), M = new THREE.Matrix4(), q = new THREE.Quaternion(), r = seeded(4); for (let i = 0; i < 260; i++) { const cl = i / 9 | 0, a = (cl % 2 ? 1 : -1) * (4.5 + noise(cl * 3.1, 2) * 13), z = -3 - noise(cl * 1.7, 9) * 20, x = a + (r() - .5) * 1.8, zz = z + (r() - .5) * 1.8; q.setFromAxisAngle(V3(0, 1, 0), r() * 3); wd.setMatrixAt(i, M.compose(V3(x, this.floor(x, zz) - .1, zz), q, V3(1, 1.6 + r() * 3, 1))); } wd.frustumCulled = false; s.add(wd);
    // coral
    const reef = group();
    const cc = [0xff5d73, 0xff9f45, 0xc56bff, 0xff7ab8, 0x3fe0c0].map(c => std(c, { rough: .6, rim: .9, emissive: c, ei: .22 })); const place = (o, x, z, k = 1) => { o.position.set(x, this.floor(x, z) - .1, z); o.scale.setScalar(k); reef.add(o); };
    const branch = (mt, d, l) => { const g = group(mesh(G.cap(.1 + d * .035, l), mt, 0, l / 2, 0), mesh(G.sphere(.13 + d * .035, 12), mt, 0, l + .05, 0)); if (d > 0) for (let i = 0; i < 3; i++) { const b = branch(mt, d - 1, l * .72); b.position.y = l * (.7 + i * .12); b.rotation.set(rnd(-.4, .4), i * 2.1, (i % 2 ? 1 : -1) * rnd(.5, .9)); g.add(b); } return g; };
    for (let i = 0; i < 13; i++) { const x = (i % 2 ? 1 : -1) * rnd(4.4, 13), z = rnd(-14, -1.5); if (i % 3) place(branch(cc[i % 5], 2, rnd(.7, 1.1)), x, z, rnd(.9, 1.5)); else { const g = group(); for (let j = 0; j < 6; j++) { const h = rnd(.6, 1.9); g.add(mesh(new THREE.CylinderGeometry(.24, .16, h, 18, 1, false), cc[i % 5], rnd(-.6, .6), h / 2, rnd(-.6, .6)), mesh(G.torus(.21, .06, 20), cc[(i + 1) % 5], g.children.at(-1)?.position.x ?? 0, h, g.children.at(-1)?.position.z ?? 0, { r: [PI / 2, 0, 0] })); } place(g, x, z, 1.1); } }
    s.add(fuse(reef));
    // light shafts
    this.shafts = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6 + (i % 3), 34), shader('', `uniform float k; void main(){ float a=smoothstep(0.,.5,vUv.x)*smoothstep(1.,.5,vUv.x)*smoothstep(0.,.9,vUv.y)*(.6+.4*sin(uTime*.6+k*3.)); gl_FragColor=vec4(vec3(.55,1.,.95)*a*.17,0.); }`, { k: uni(i) }, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.position.set(-15 + i * 5, 5, -9 - (i % 3) * 3); m.rotation.z = -.32; s.add(m); return m; });
    // fish
    const fg = new THREE.SphereGeometry(.3, 14, 10).scale(1.3, .8, .4), tail = new THREE.ConeGeometry(.22, .34, 4).rotateZ(-PI / 2).scale(1, 1, .25).translate(-.5, 0, 0); this.schools = [0xffc83d, 0xff6fa0, 0x9affd8].map((c, i) => { const mt = std(c, { rough: .3, rim: 1, emissive: c, ei: .2 }), a = new THREE.InstancedMesh(fg, mt, 12), b = new THREE.InstancedMesh(tail, mt, 12); a.frustumCulled = b.frustumCulled = false; s.add(a, b); return { a, b, i, o: Array.from({ length: 12 }, () => V3(rnd(-2.2, 2.2), rnd(-1, 1), rnd(-1.4, 1.4))) }; });
    // stage
    this.stage = group(); s.add(this.stage); this.big = mesh(G.sphere(1.75, 40), bubbleMat(), 0, 0, 0, { cast: false, recv: false }); this.big.renderOrder = 6; this.stage.add(this.big); this.slots = group(); this.letters = group(); s.add(this.slots, this.letters); this.shell = std(0xffffff, { rough: .15, rim: 1, env: 1.3 });
  }
  dims() { const pt = this.app.engine.portrait, cam = this.app.engine.camera, d = pt ? 15 : 12.5, H = 2 * Math.tan(25 * PI / 180) * d; return { pt, d, H, W: H * cam.aspect }; }
  enter() {
    const { app } = this; this.scene.add(app.mango.root, app.fx.points); if (save.hatched) this.scene.add(app.dragon.root); app.engine.fx.tilt = app.engine.low ? 0 : .5; app.engine.fx.bloom = 1.05; this.words = pickWords(save.age, 4); this.wi = -1; this.miss = 0; this.t = 0; app.ui.progress(0, 4); app.ui.question(null); app.ui.say('Pop the bubbles to spell it!'); this.busy = true; this.clearWord(); wait(1.6).then(() => app.world === this && this.next());
  }
  clearWord() { this.slots.clear(); this.letters.clear(); if (this.thing) this.stage.remove(this.thing); this.thing = null; this.items = []; }
  next() {
    this.clearWord(); this.wi++; this.word = this.words[this.wi]; this.at = 0; this.wrong = 0; this.slips = 0; this.busy = false; this.thing = makeThing(this.word); this.thing.scale.setScalar(.001); this.stage.add(this.thing); tween(.7, t => this.thing?.scale.setScalar(ease.back(t) * 1.08)); const n = this.word.length;
    for (let i = 0; i < n; i++) { const g = group(mesh(G.torus(.5, .07, 32), this.shell, 0, 0, 0), mesh(new THREE.CircleGeometry(.48, 32), new THREE.MeshBasicMaterial({ color: 0x043a5c, transparent: true, opacity: .62, depthWrite: false }), 0, 0, -.05, { cast: false })); if (save.age === 0 || i === 0) { const gh = mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ map: textTex(this.word[i], '#fff', 'rgba(0,0,0,0)'), transparent: true, opacity: .38, depthWrite: false, fog: false }), 0, 0, .02, { cast: false }); g.add(gh); g.userData.ghost = gh; } this.slots.add(g); }
    const ls = makeLetters(this.word, Math.max(n + (save.age === 0 ? 2 : 2), 6)); this.items = ls.map((ch, i) => { const g = group(mesh(G.sphere(.74, 30), bubbleMat(), 0, 0, 0, { cast: false, recv: false }), new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(ch, LC[i % 6], '#ffffff'), depthWrite: false, depthTest: false, fog: false }))); g.children[1].scale.setScalar(1.15); g.children[0].renderOrder = 4; g.children[1].renderOrder = 8; g.position.set(rnd(-3, 3), -9 - i * .5, 0); this.letters.add(g); return { g, ch, i, p: rnd(TAU), state: 'float', wob: 0 }; });
    sfx('whoosh'); speak(this.word.toLowerCase());
  }
  spot(i, n) { const { W, H, pt } = this.dims(), per = pt ? 3 : Math.min(n, 8), rows = Math.ceil(n / per), row = i / per | 0, inRow = Math.min(per, n - row * per), c = i % per, sx = Math.min(pt ? 2.15 : 2.05, W * .94 / per); return V3((c - (inRow - 1) / 2) * sx, (pt ? -H * .115 : -H * .265) - row * (pt ? Math.min(1.95, H * .3 / rows) : 1.8) + (c % 2 ? .14 : -.14), 0); }
  slotPos(i) { const { W, H, pt } = this.dims(), n = this.word.length, sx = Math.min(1.28, W * .94 / n); return V3((i - (n - 1) / 2) * sx, pt ? H * .035 : -H * .062, .2); }
  slotScale() { return Math.min(1, this.dims().W * .94 / this.word.length / 1.28); }
  pointer(type, ray) { if (type !== 'down' || this.busy) return; let best = null, bd = .98; for (const b of this.items) if (b.state === 'float') { const d = ray.distanceToPoint(b.g.position); if (d < bd) { bd = d; best = b; } } if (best) this.tap(best); else if (ray.distanceToPoint(this.stage.position) < 1.7) { speak(this.word.toLowerCase(), .8); this.spin = 1; } }
  async tap(b) {
    const { app } = this, st = save.stats.words; if (b.ch === this.word[this.at]) {
      const i = this.at++; b.state = 'fly'; sfx('pop', i); speak(b.ch.toLowerCase(), .9); app.fx.burst(b.g.position, 22, { colors: [0xffffff, 0x9af0ff, 0xffd0f0], v: 3.2, vy: 1, size: .28, life: .7, k: 1.4 }); b.g.children[0].visible = false; this.wrong = 0; const a = b.g.position.clone(); app.mango.bump(4); if (this.at === this.word.length) this.busy = true;
      await tween(.42, t => { b.g.position.lerpVectors(a, this.slotPos(i), t); b.g.position.y += sin(t * PI) * .8; b.g.scale.setScalar(lerp(1, .86 * this.slotScale(), t)); }); b.state = 'set'; b.slot = i; const gh = this.slots.children[i]?.userData.ghost; if (gh) gh.visible = false; if (this.at === this.word.length && i === this.at - 1) this.solved();
    } else { b.wob = 1; this.wrong++; this.slips++; this.miss++; sfx('bad'); app.mango.play('no', .8); if (this.wrong === 2) speak(`Find the letter ${this.word[this.at]}`); }
    store();
  }
  async solved() {
    const { app } = this, st = save.stats.words; st[1]++; if (!this.slips) st[0]++; await wait(.25); speak(this.word.toLowerCase(), .85); sfx('good', this.wi + 1); app.mango.play('yay', 1.2); this.spin = 1.6; app.fx.confetti(this.stage.position, 70); app.earn(4, this.stage.position); app.ui.progress(this.wi + 1, 4); store();
    for (const b of this.items) if (b.state === 'float') { b.state = 'gone'; b.v = rnd(1, 3); } await wait(2.3); if (app.world !== this) return; if (this.wi < 3) this.next(); else { sfx('win'); app.win('words', this.miss <= 2 ? 3 : this.miss <= 6 ? 2 : 1); }
  }
  update(dt) {
    const { app } = this, m = app.mango, cam = app.engine.camera, t = this.t += dt, { W, H, d, pt } = this.dims(); if (cam.fov !== 50) { cam.fov = 50; cam.updateProjectionMatrix(); }
    cam.position.set(sin(t * .3) * .25, .1 + sin(t * .4) * .12, d); cam.lookAt(0, 0, 0); const sy = pt ? H * .21 : H * .17;
    this.stage.position.set(pt ? W * .12 : 0, sy + sin(t * 1.4) * .1, 0); this.stage.scale.setScalar(pt ? Math.min(1, W / 6.6) : 1); this.spin = Math.max(0, (this.spin || 0) - dt); if (this.thing) this.thing.rotation.y = sin(t * .9) * .45 + smooth(0, 1, this.spin) * TAU;
    m.root.scale.setScalar(pt ? .72 : 1); m.root.position.set(pt ? -W * .3 : -Math.min(W * .34, 5.6), sy - (pt ? .9 : 1.5), pt ? .6 : 0); m.root.rotation.y = damp(m.root.rotation.y, pt ? .45 : .6, 4, dt); m.look.set(.6, -.2, 0); m.update(dt, { mode: 'swim' }); if (Math.random() < dt * 2.2) app.fx.emit(m.root.position.x + .3, m.root.position.y + 1.4, .8, { v: .15, vy: 1.6, color: 0xc8f8ff, size: .22, life: 2.2, drag: .1, k: 1 });
    this.slots.children.forEach((g, i) => { g.position.copy(this.slotPos(i)); const on = i === this.at && !this.busy; g.scale.setScalar(this.slotScale() * (on ? 1.08 + sin(t * 5) * .05 : 1)); });
    for (const b of this.items) { const g = b.g; if (b.state === 'float') { const p = this.spot(b.i, this.items.length); b.wob = Math.max(0, b.wob - dt * 1.6); p.x += sin(t * 1.1 + b.p) * .1 + sin(b.wob * 28) * b.wob * .28; p.y += sin(t * 1.5 + b.p * 2) * .13; g.position.lerp(p, 1 - Math.exp(-3.5 * dt)); const hint = this.wrong >= 2 && b.ch === this.word[this.at]; g.scale.setScalar(damp(g.scale.x, (pt ? Math.min(1, W / 6.6) : 1) * (hint ? 1.16 + sin(t * 7) * .09 : 1), 9, dt)); g.children[1].material.opacity = 1; } else if (b.state === 'set') { g.position.copy(this.slotPos(b.slot)); g.position.z += .15; g.position.y += this.busy ? abs(sin(t * 5 - b.slot * .5)) * .22 : 0; } else if (b.state === 'gone') { g.position.y -= -dt * (2 + b.v); g.position.x += sin(t * 3 + b.p) * dt; g.scale.multiplyScalar(1 - dt * .7); } }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = V3(1, 1, 1); for (const s of this.schools) { const a = t * .16 * (s.i % 2 ? -1 : 1) + s.i * 2.2, c = V3(cos(a) * (10 + s.i * 2), 1.6 + s.i * 1.1 + sin(t * .5 + s.i), -9 + sin(a) * 5), h = Math.atan2(-cos(a) * 5, -sin(a) * (10 + s.i * 2)) * 1 + (s.i % 2 ? PI : 0); s.o.forEach((o, i) => { q.setFromEuler(new THREE.Euler(0, h + sin(t * 9 + i) * .16, sin(t + i) * .1)); M.compose(c.clone().add(o).add(V3(sin(t * .8 + i) * .3, sin(t * 1.1 + i * 2) * .25, 0)), q, one); s.a.setMatrixAt(i, M); s.b.setMatrixAt(i, M); }); s.a.instanceMatrix.needsUpdate = s.b.instanceMatrix.needsUpdate = true; }
    if (Math.random() < dt * 5) app.fx.emit(rnd(-9, 9), -5, rnd(-8, 2), { v: .15, vy: rnd(1, 2.4), color: 0xbff4ff, size: .2, life: 5, drag: 0, k: .8 });
    if (save.hatched) app.dragon.update(dt, pt ? V3(W * .36, sy + 2.2, -1.5) : V3(W * .3, sy + .8, 0), -.4); this.sun.follow(V3(0, 0, -3));
  }
  exit() { this.app.mango.look.set(0, 0, 0); this.app.mango.root.scale.setScalar(1); this.clearWord(); }
}
