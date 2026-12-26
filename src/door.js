// The big prizes that keys open: the magic door and the giant treasure chest.
import { THREE, V3, C, uni, std, glow, mesh, group, G, shader, sin, cos, PI, TAU, fuse, coinGeo, coinMat, clamp } from './kit.js';

let kg; const keyGold = std(0xffc52e, { metal: .65, rough: .22, env: 1.4, rim: 1, emissive: 0xffa000, ei: .25 });
/** A chunky key, 2 units tall, with a gem in the colour of the game it came from. */
export function makeKey(color = 0xff4f9a) {
  kg ??= fuse(group(mesh(G.torus(.42, .15, 36), keyGold, 0, .62, 0), mesh(G.cyl(.13, .13, 1.35, 18), keyGold, 0, -.42, 0), mesh(G.box(.42, .2, .2, .05), keyGold, .24, -.92, 0), mesh(G.box(.32, .18, .2, .05), keyGold, .2, -.58, 0), mesh(G.cyl(.21, .21, .2, 20), keyGold, 0, .18, 0)));
  return group(kg.clone(), mesh(G.sphere(.27, 20), std(color, { rough: .1, emissive: color, ei: .7, rim: 1 }), 0, .62, 0));
}
const add1 = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

class Locked {
  constructor() { this.g = group(); this.locks = []; this.open = 0; this.shake = 0; this.t = 0; this.u = { on: uni(0), open: uni(0) }; }
  // five round locks, dark until a key hangs on them
  lock(x, y, z, r) {
    const dark = std(0x4b4470, { rough: .5, rim: .4 }), hole = std(0x17102c, { rough: .8, rim: 0 }), g = group(mesh(G.cyl(r, r, .16, 30), dark, 0, 0, 0, { r: [PI / 2, 0, 0] }), mesh(G.torus(r, r * .17, 30), std(0xffb938, { metal: .7, rough: .25, env: 1.3 }), 0, 0, .06), mesh(G.sphere(r * .3, 14), hole, 0, r * .16, .08, { s: [1, 1, .3], cast: false }), mesh(G.box(r * .26, r * .6, .06, .02), hole, 0, -r * .24, .09, { cast: false }));
    g.position.set(x, y, z); this.g.add(g); this.locks.push({ g, m: dark, r, key: null, on: 0 });
  }
  fill(i, color, on = 1) { const l = this.locks[i]; if (!l) return; if (l.key) l.g.remove(l.key); l.key = null; l.on = on; if (color === null) { l.m.emissive.set(0); l.m.color.set(0x4b4470); return; } l.key = makeKey(color); l.key.scale.setScalar(l.r * .82); l.key.position.set(0, 0, .24); l.g.add(l.key); l.m.color.set(color); l.m.emissive.set(color); }
  show(colors) { this.locks.forEach((_, i) => this.fill(i, colors[i] ?? null, colors[i] === undefined ? 0 : 1)); }
  at(i) { return this.locks[i].g.getWorldPosition(V3()); }
  update(dt) {
    const t = this.t += dt; let n = 0; for (const l of this.locks) { n += l.on; l.m.emissiveIntensity = l.on * (.55 + .15 * sin(t * 3 + l.r * 90)); if (l.key) l.key.rotation.y = sin(t * 1.7 + l.g.position.x) * .5; }
    this.u.on.value = this.locks.length ? n / this.locks.length : 1; this.u.open.value = this.open; this.shake = Math.max(0, this.shake - dt); this.pose(sin(this.shake * 45) * .06 * Math.min(1, this.shake * 2));
  }
}

const arch = (s, w, h, r = w) => { s.moveTo(-w, 0); s.lineTo(-w, h); s.absarc(0, h, r, PI, 0, true); s.lineTo(w, 0); s.closePath(); };
const plate = (draw, depth, bevel = .05) => { const s = new THREE.Shape(); draw(s); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 26 }); };
export class Door extends Locked {
  /** look: [surround, wood, wood 2]; light: [dark, mid, bright] of the world behind it. */
  constructor({ look = [0xfff0e2, 0x3f49c8, 0x6a4be0], light = [0x12083f, 0x18c7c4, 0xb8fff0], locks = 5 } = {}) {
    super(); const W = 1.75, H = 2.7, stone = std(look[0], { rough: .65, rim: .5 }), gold = std(0xffb938, { metal: .75, rough: .25, env: 1.3, rim: .8 });
    const frame = plate(q => { q.moveTo(-2.75, 0); q.lineTo(-W, 0); q.lineTo(-W, H); q.absarc(0, H, W, PI, 0, true); q.lineTo(W, 0); q.lineTo(2.75, 0); q.lineTo(2.75, H); q.absarc(0, H, 2.75, 0, PI, false); q.lineTo(-2.75, 0); }, .9, .09).translate(0, .45, -.45);
    const still = group(mesh(frame, stone), mesh(G.torus(W + .02, .1, 40, PI), gold, 0, H + .45, .5), mesh(G.torus(2.77, .11, 48, PI), gold, 0, H + .45, .46)); for (const s of [-1, 1]) still.add(mesh(G.cyl(.1, .1, H, 14), gold, s * W, .45 + H / 2, .5), mesh(G.cyl(.11, .11, H, 14), gold, s * 2.77, .45 + H / 2, .46), mesh(G.box(1.35, .55, 1.35, .1), stone, s * 2.26, .5, 0), mesh(G.sphere(.34, 20), gold, s * 2.77, H + 1.05, 0));
    still.add(mesh(G.cyl(3.7, 3.95, .24, 56), stone, 0, .1, .4), mesh(G.cyl(3.15, 3.35, .22, 56), stone, 0, .3, .2), mesh(G.star(.42, .16, .2, 5, .05), gold, 0, H + 3.62, 0)); this.g.add(fuse(still));
    // the world behind
    const view = new THREE.Shape(); arch(view, W, H); const vg = new THREE.ShapeGeometry(view, 30); vg.translate(0, .45, -.2); const cu = { a: uni(C(light[0])), b: uni(C(light[1])), c: uni(C(light[2])), ...this.u };
    this.g.add(new THREE.Mesh(vg, shader('vUv=p.xy;', `uniform vec3 a,b,c; uniform float on,open; void main(){ vec2 p=vUv-vec2(0.,2.6); float r=length(p),t=atan(p.y,p.x); float s=fbm(vec2(t*1.6+r*2.4-uTime*.6,r*1.4-uTime*.5)+4.)+.3*sin(t*3.+r*4.-uTime*2.); vec3 k=mix(a,b,smoothstep(.15,.75,s)); k=mix(k,c*1.7,smoothstep(.6,1.1,s)); k+=c*1.3*exp(-r*1.3); vec2 g=floor(p*7.); k+=step(.93,hash(g))*smoothstep(.32,.05,length(fract(p*7.)-.5))*c*(1.4+1.2*sin(uTime*4.+g.x*3.+g.y)); gl_FragColor=vec4(k*(.8+open*.9),1.); }`, cu, { side: THREE.DoubleSide })));
    // two leaves with bands and a star
    const wood = std(look[1], { rough: .5, rim: .6 }), wood2 = std(look[2], { rough: .5, rim: .6 }); this.leaves = [-1, 1].map(s => {
      const half = (w, k) => plate(q => { q.moveTo(.05 + k, k); q.lineTo(w - k, k); q.lineTo(w - k, H + W - k * 1.6 - .02); q.absarc(w, H, W - k - .02, PI / 2 + .02, PI, false); q.lineTo(.05 + k, k); }, k ? .05 : .16, .03);
      const L = group(mesh(half(W - .03, 0), wood), mesh(half(W - .03, .2), wood2, 0, 0, .17)); for (const y of [.75, 1.75, 2.75]) L.add(mesh(G.box(W - .16, .15, .1, .04), gold, W / 2, y, .27)); for (const y of [.75, 1.75, 2.75]) for (const x of [.3, .85, 1.4]) L.add(mesh(G.sphere(.065, 10), gold, x, y, .33)); L.add(mesh(G.torus(.17, .045, 24), gold, W - .33, 2.15, .3), mesh(G.star(.26, .06, .12, 5, .03), gold, W * .55, 3.3, .3));
      const F = fuse(L); F.position.set(s * W, .45, .02); F.scale.x = -s; this.g.add(F); return F;
    });
    // light leaking out through the gap and over the ground
    const lk = { c: uni(C(light[2])), ...this.u };
    this.leak = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 4.3).translate(0, 2.6, .42), shader('', `uniform vec3 c; uniform float on,open; void main(){ float x=abs(vUv.x-.5)*2.; float k=exp(-x*26.)*2.6+exp(-x*5.)*.5*(.6+.4*sin(uTime*2.6)); k*=smoothstep(0.,.06,vUv.y)*smoothstep(1.,.8,vUv.y); gl_FragColor=vec4(c*k*(.45+on*.9)*(1.-open),0.); }`, lk, add1)); this.leak.renderOrder = 3;
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 8).rotateX(-PI / 2).translate(0, .46, 4), shader('p.y-=smoothstep(.0,.3,1.-uv.y)*.3;', `uniform vec3 c; uniform float on,open; void main(){ float y=1.-vUv.y; float x=abs(vUv.x-.5)*2.; float w=mix(.1,.9,y)*mix(.3,1.,open); float k=smoothstep(w,w*.3,x)*pow(1.-y,1.6)*smoothstep(0.,.04,y); float ray=.7+.3*sin(atan(vUv.x-.5,y+.05)*24.+uTime); gl_FragColor=vec4(c*k*ray*(.12+on*.15+open*.8),0.); }`, lk, add1)); this.pool.renderOrder = 2;
    this.g.add(this.leak, this.pool); for (let i = 0; i < locks; i++) { const a = PI * (.1 + .8 * i / (locks - 1)); this.lock(-cos(a) * 2.26, H + .45 + sin(a) * 2.26, .56, .36); }
  }
  pose(s) { this.leaves.forEach((l, i) => { l.rotation.y = (i ? 1 : -1) * (this.open * 1.95 + Math.abs(s)); }); this.leak.visible = this.open < .98; }
}

export class Treasure extends Locked {
  constructor() {
    super(); const wood = std(0xe0366e, { rough: .5, rim: .7 }), wood2 = std(0xb8205c, { rough: .55, rim: .5 }), gold = std(0xffc02e, { metal: .7, rough: .25, env: 1.3, rim: .8 }), stone = std(0x6a6fc0, { rough: .7, rim: .6 });
    const base = group(mesh(G.cyl(3.7, 3.95, .24, 56), stone, 0, .1, .2), mesh(G.cyl(3.2, 3.4, .22, 56), stone, 0, .3, .2), mesh(G.box(4.6, 2, 2.8, .16), wood, 0, 1.45, 0), mesh(G.box(4.72, .3, 2.94, .08), gold, 0, 2.4, 0), mesh(G.box(4.72, .24, 2.94, .08), gold, 0, .58, 0)); for (const x of [-2.1, 2.1]) base.add(mesh(G.box(.34, 2.05, 2.96, .08), gold, x, 1.45, 0)); this.g.add(fuse(base));
    const lid = group(mesh(new THREE.CylinderGeometry(1.4, 1.4, 4.6, 30, 1, false, 0, PI), wood2, 0, 0, 1.4, { r: [0, 0, PI / 2] })); for (const x of [-2.1, 0, 2.1]) lid.add(mesh(new THREE.CylinderGeometry(1.47, 1.47, .34, 30, 1, false, 0, PI), gold, x, 0, 1.4, { r: [0, 0, PI / 2] })); lid.add(mesh(G.star(.42, .16, .2, 5, .05), gold, 0, .55, 2.75)); this.lid = fuse(lid); this.lid.position.set(0, 2.5, -1.4); this.g.add(this.lid);
    const heap = this.heap = group(); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46), c = mesh(coinGeo(), coinMat(), cos(a) * r * 1.9, 2.3 + (1 - r) * .7, sin(a) * r * 1.05, { r: [i, i * 1.7, 0] }); heap.add(c); } heap.visible = false; this.g.add(heap);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 1.7, 9, 30, 1, true).translate(0, 7, 0), shader('', `uniform float open; void main(){ float f=pow(abs(dot(vN,vV)),2.); gl_FragColor=vec4(vec3(1.,.85,.4)*open*f*pow(1.-vUv.y,1.5)*(.8+.2*sin(vUv.x*60.+uTime*2.)),0.); }`, this.u, add1)); this.g.add(this.beam);
    for (let i = 0; i < 5; i++) this.lock((i - 2) * .84, 1.48, 1.48, .34);
  }
  pose(s) { this.lid.rotation.x = -this.open * 1.75 - Math.abs(s); this.heap.visible = this.open > .02; this.beam.visible = this.open > .02; }
}
