// Shared building blocks: materials, text textures, particles, tweens, sky, clouds.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from '../vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
export { THREE, mergeGeometries, RoundedBoxGeometry };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C = h => new THREE.Color(h);
export const TAU = Math.PI * 2, { sin, cos, abs, min, max, PI } = Math;
export const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = smooth(0, 1, x - i), g = smooth(0, 1, y - j); return lerp(lerp(h2(i, j), h2(i + 1, j), f), lerp(h2(i, j + 1), h2(i + 1, j + 1), f), g); }

export const U = { time: { value: 0 }, bend: { value: new THREE.Vector2() }, hero: { value: V3(0, -99, 0) }, sun: { value: V3(-.5, .55, -.35).normalize() } };
export const NOISE = `
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }`;
const BEND = `#include <project_vertex>
mvPosition.xy += uBend*mvPosition.z*mvPosition.z; gl_Position=projectionMatrix*mvPosition;`;

/** Standard material with soft coloured rim light and world bending. */
export function std(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .55, metalness: o.metal ?? 0, emissive: o.emissive ?? 0, emissiveIntensity: o.ei ?? 1, flatShading: !!o.flat, vertexColors: !!o.vc, transparent: !!o.alpha, opacity: o.alpha ?? 1, side: o.side ?? THREE.FrontSide, map: o.map ?? null, envMapIntensity: o.env ?? .8 });
  const rim = { value: C(o.rimColor ?? 0xffe2b8).multiplyScalar(o.rim ?? .35) };
  m.onBeforeCompile = s => {
    s.uniforms.uRim = rim; s.uniforms.uBend = U.bend;
    s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', BEND);
    s.fragmentShader = 'uniform vec3 uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight+=uRim*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*(.6+.4*normal.y);\n#include <opaque_fragment>`);
  };
  return m;
}
export const glow = (color, k = 2.5, o = {}) => { const m = new THREE.MeshBasicMaterial({ color: C(color).multiplyScalar(k), fog: false, ...o }); m.onBeforeCompile = s => { s.uniforms.uBend = U.bend; s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', BEND); }; return m; };
/** Raw shader with the shared uniforms ready to use. */
export function shader(vert, frag, uniforms = {}, o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: U.time, uBend: U.bend, uSun: U.sun, ...uniforms }, ...o,
    vertexShader: `uniform float uTime; uniform vec2 uBend; varying vec2 vUv; varying vec3 vW,vN,vV;\n${NOISE}
      void main(){ vUv=uv; vec3 p=position; vec3 n=normal; ${vert}
      #ifdef USE_INSTANCING
        mat4 M=modelMatrix*instanceMatrix;
      #else
        mat4 M=modelMatrix;
      #endif
      vec4 w=M*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(M)*n); vec4 mv=viewMatrix*w; vV=normalize(cameraPosition-w.xyz); mv.xy+=uBend*mv.z*mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uSun; varying vec2 vUv; varying vec3 vW,vN,vV;\n${NOISE}\n${frag}`,
  });
}
export const uni = v => ({ value: v });

export function mesh(geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (o.r) m.rotation.set(...o.r); if (o.s) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s);
  m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true; return m;
}
export const group = (...kids) => { const g = new THREE.Group(); if (kids.length) g.add(...kids); return g; };
export const G = {
  sphere: (r = 1, d = 28) => new THREE.SphereGeometry(r, d, d * .7 | 0), box: (x, y, z, r = .12) => new RoundedBoxGeometry(x, y, z, 4, r),
  cyl: (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n), cone: (r, h, n = 28) => new THREE.ConeGeometry(r, h, n),
  torus: (r, t, n = 48, arc = TAU) => new THREE.TorusGeometry(r, t, 14, n, arc), cap: (r, l) => new THREE.CapsuleGeometry(r, l, 8, 20),
  gem: (r, h) => { const g = new THREE.CylinderGeometry(r * .02, r, h * .32, 6, 1).translate(0, h * .5, 0).toNonIndexed(), b = new THREE.CylinderGeometry(r, r * .72, h * .68, 6, 1).toNonIndexed(); const m = mergeGeometries([g, b]); m.computeVertexNormals(); return m; },
  star: (R = 1, depth = .3, r = R * .5, n = 5, bevel = .12) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / n * PI + PI / 2, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](cos(a) * q, sin(a) * q); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4 }).translate(0, 0, -depth / 2); },
  shape: (draw, depth = .3, bevel = .1, seg = 16) => { const s = new THREE.Shape(); draw(s); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: seg }); g.center(); return g; },
};

/* text and icons on canvas */
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export function drawText(g, s, x, y, size, { fill = '#fff', stroke, lw = size * .16 } = {}) { g.font = `${size}px "Lilita One"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.strokeText(s, x, y + size * .05); } g.fillStyle = fill; g.fillText(s, x, y + size * .05); }
const texCache = {};
export const textTex = (s, fill = '#fff', stroke = '#123') => texCache[s + fill + stroke] ??= canvasTex(256, 256, g => drawText(g, s, 128, 128, String(s).length > 2 ? 118 : String(s).length > 1 ? 150 : 190, { fill, stroke, lw: 26 }));

/* tweens on game time */
const tweens = new Set();
export const ease = { out: t => 1 - (1 - t) ** 3, io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, lin: t => t };
export const tween = (d, fn, e = ease.io) => new Promise(done => tweens.add({ t: 0, d, fn, e, done }));
export const wait = s => tween(s, () => {});
export function runTweens(dt) { for (const w of [...tweens]) { w.t = min(w.t + dt, w.d); w.fn(w.e(w.t / w.d)); if (w.t >= w.d) { tweens.delete(w); w.done(); } } }

/* particles: kind 0 = glowing dot, 1 = confetti, 2 = sparkle */
export class Particles {
  constructor(n = 700) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0 }));
    const g = this.geo = new THREE.BufferGeometry(); this.a = {};
    for (const [k, s] of [['position', 3], ['aCol', 3], ['aInfo', 3]]) g.setAttribute(k, this.a[k] = new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage));
    this.scale = uni(800);
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uS: this.scale },
      vertexShader: `attribute vec3 aCol,aInfo; varying vec3 vC,vI; uniform float uS; void main(){ vC=aCol; vI=aInfo; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=aInfo.x*uS/max(-m.z,.1); if(aInfo.x<=0.) gl_Position=vec4(9.,9.,9.,1.); }`,
      fragmentShader: `varying vec3 vC,vI; void main(){ vec2 p=gl_PointCoord*2.-1.; float a=vI.y; mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));
        if(vI.z<.5){ float d=max(1.-length(p),0.); gl_FragColor=vec4(vC*(d*d*1.6+smoothstep(.62,.8,d)),0.); }
        else if(vI.z<1.5){ p=r*p; p.x/=max(abs(cos(a*1.7)),.12); if(max(abs(p.x),abs(p.y)*1.5)>.6) discard; gl_FragColor=vec4(vC*(.75+.35*cos(a*1.7)),1.); }
        else { p=r*p; float d=max(1.-length(p),0.); float s=d*.05/(abs(p.x*p.y)*3.+.012); gl_FragColor=vec4(vC*min(s,3.)*d,0.); } }` }));
    this.points.frustumCulled = false; this.points.renderOrder = 20;
  }
  emit(x, y, z, o = {}) { const p = this.p[this.i = (this.i + 1) % this.n]; const v = o.v ?? 1; Object.assign(p, { x, y, z, vx: (o.vx ?? 0) + rnd(-v, v), vy: (o.vy ?? 0) + rnd(-v, v), vz: (o.vz ?? 0) + rnd(-v, v), g: o.g ?? 0, life: o.life ?? 1, max: o.life ?? 1, size: (o.size ?? .3) * rnd(.6, 1.2), kind: o.kind ?? 0, a: rnd(TAU), w: rnd(-6, 6), c: C(o.color ?? 0xffd36b).multiplyScalar(o.k ?? 1.6), drag: o.drag ?? 1.5 }); }
  burst(pos, n, o = {}) { const cs = o.colors; for (let i = 0; i < n; i++) this.emit(pos.x, pos.y, pos.z, { v: 4, ...o, color: cs ? cs[i % cs.length] : o.color }); }
  confetti(pos, n = 90) { this.burst(pos, n, { kind: 1, v: 5, vy: 7, g: -9, life: 2.6, size: .26, k: 1, colors: [0xff4f7b, 0xffc83d, 0x35d6c0, 0x5aa9ff, 0xff8a3d, 0xffffff] }); }
  update(dt) {
    const { position: P, aCol: K, aInfo: I } = this.a;
    this.p.forEach((p, i) => { if (p.life <= 0) { I.array[i * 3] = 0; return; } p.life -= dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.w * dt; const f = clamp(p.life / p.max * 2.5); P.setXYZ(i, p.x, p.y, p.z); K.setXYZ(i, p.c.r * f, p.c.g * f, p.c.b * f); I.setXYZ(i, p.life > 0 ? p.size * (p.kind === 1 ? f : .4 + .6 * f) : 0, p.a, p.kind); });
    P.needsUpdate = K.needsUpdate = I.needsUpdate = true;
  }
}

/** Sky dome. `body` writes vec3 c from the direction d. */
export function sky(body, uniforms) { const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), shader('', `${uniforms?._decl ?? ''} void main(){ vec3 d=normalize(vW-cameraPosition); vec3 c; ${body} gl_FragColor=vec4(c,1.); }`, uniforms?.u ?? {}, { side: THREE.BackSide, depthWrite: false })); m.material.uniforms.uBend = uni(new THREE.Vector2()); m.renderOrder = -10; m.frustumCulled = false; m.onBeforeRender = (r, s, cam) => { m.position.copy(cam.position); m.updateMatrixWorld(); }; return m; }
export function envFrom(renderer, skyMesh) { const s = new THREE.Scene(); const c = skyMesh.clone(); c.onBeforeRender = () => {}; s.add(c); const p = new THREE.PMREMGenerator(renderer); const t = p.fromScene(s, .02, .1, 1000).texture; p.dispose(); return t; }

/** Sun + sky light, the same set in every scene so shaders are shared. */
export function lights(scene, { sun = 0xffe0b0, k = 3, sky: s = 0x9fd8ff, ground = 0x7a5a6a, h = 1.1, dir = V3(-8, 14, 9), size = 15, low } = {}) {
  const d = new THREE.DirectionalLight(sun, k); d.castShadow = true; d.shadow.mapSize.setScalar(low ? 1024 : 2048);
  Object.assign(d.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 70 }); d.shadow.bias = -.0006; d.shadow.normalBias = .05; d.shadow.radius = 4;
  d.userData.dir = dir; d.position.copy(dir); scene.add(d, d.target, new THREE.HemisphereLight(s, ground, h));
  d.follow = p => { d.target.position.copy(p); d.position.copy(p).add(dir.clone().multiplyScalar(1.7)); };
  return d;
}

/** Puffy cloud: noisy spheres with painted light. */
export function cloudGeo(seed, d = 4) {
  const r = seeded(seed), parts = [];
  for (let i = 0; i < 7; i++) {
    const g = mergeVertices(new THREE.IcosahedronGeometry(1, d).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position, n = new Float32Array(p.count * 3), s = 1.5 - abs(i - 3) * .3 + r() * .4, ox = (i - 3) * 1.15, oy = r() * .5 + (i % 2) * .4, oz = (r() - .5) * 1.4;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), q = 1 + (noise(x * 2.4 + i * 9 + 20, y * 2.4 + z * 1.7 + 20) - .5) * .34; n.set([x, y, z], k * 3); p.setXYZ(k, x * s * q + ox, max(y * s * q, -.35) + oy, z * s * q + oz); }
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); parts.push(g);
  }
  return mergeGeometries(parts);
}
export const cloudMat = (light = 0xfff3e2, shade = 0x8fb2dd, haze = 0xffc79a, k = .012) => shader('', `uniform vec3 a,b,h; uniform float k; void main(){ float d=dot(vN,normalize(vec3(-.4,.75,.5)))*.5+.5; vec3 c=mix(b,a,smoothstep(.2,.8,d)); float r=pow(1.-abs(dot(vN,vV)),2.); c+=r*.25*h; float z=length(vW-cameraPosition); c=mix(c,h,1.-exp(-z*k)); gl_FragColor=vec4(c,1.); }`, { a: uni(C(light)), b: uni(C(shade)), h: uni(C(haze)), k: uni(k) });

/** Spinning gold coin with a star. */
export const coinGeo = (() => { let g; return () => g ??= mergeGeometries([[G.cyl(.36, .36, .09).toNonIndexed().rotateX(PI / 2), 0xffcf3a], [G.torus(.36, .06, 28).toNonIndexed(), 0xffa51f], [G.star(.23, .1, .115, 5, .02), 0xff8412]].map(([x, h]) => { x.deleteAttribute('uv'); const c = C(h), n = x.attributes.position.count; x.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); return x; })); })();
export const coinMat = (() => { let m; return () => m ??= std(0xffffff, { vc: 1, metal: .3, rough: .22, emissive: 0xffa000, ei: .28, rim: .8, env: 1.2 }); })();

/** Merge a still group into one mesh per material, so phones draw it in a few calls. */
export function fuse(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), out = group();
  g.traverse(o => { if (!o.isMesh) return; const x = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); x.attributes.uv ?? x.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2)); x.applyMatrix4(inv.clone().multiply(o.matrixWorld)); by.has(o.material) || by.set(o.material, []); by.get(o.material).push(x); });
  for (const [m, l] of by) out.add(mesh(mergeGeometries(l), m)); out.position.copy(g.position); out.rotation.copy(g.rotation); out.scale.copy(g.scale); return out;
}

const label = (word, fill = '#14224f') => canvasTex(512, 220, g => { let z = 150; g.font = `${z}px "Lilita One"`; z = Math.min(z, z * 452 / g.measureText(word).width); drawText(g, word, 256, 112, z, { fill }); });
/** A word on a chunky block. */
export function wordTile(word, color, w = 1.95) {
  const g = group(mesh(G.box(w, w * .46, .34, .13), std(color, { rough: .35, rim: .6 })), mesh(G.box(w * .92, w * .39, .1, .05), std(0xffffff, { rough: .5, rim: .2 }), 0, 0, .16, { cast: false }), mesh(new THREE.PlaneGeometry(w * .9, w * .9 * 220 / 512), new THREE.MeshBasicMaterial({ map: label(word), transparent: true, depthWrite: false }), 0, 0, .225, { cast: false, recv: false })); return g;
}
// Word blocks and pizzas are made fresh each round, so free the old ones.
export const drop = o => { o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); if (m.material.map) { m.material.map.dispose(); m.material.dispose(); } } }); o.removeFromParent(); };
