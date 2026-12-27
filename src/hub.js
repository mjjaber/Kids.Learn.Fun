// The seven islands Mango walks around on. Sky Island and Glow Land are described here, the others in lands.js.
import { THREE, V3, C, U, uni, std, glow, mesh, group, G, shader, sky, envFrom, lights, cloudGeo, cloudMat, noise, seeded, clamp, lerp, damp, smooth, sin, cos, abs, PI, TAU, rnd, fuse, tween, wait, ease, canvasTex, drawText, coinGeo, coinMat } from './kit.js';
import { makeHat } from './mango.js';
import { save, store } from './save.js';
import { sfx, speak } from './audio.js';
import { findPath, clearLine } from './path.js';
import { Door, makeKey } from './door.js';
import { Show } from './party.js';
import { trail } from './mango.js';
import { model } from './things.js';
import { chestCoins, GOLDEN, boost, addSticker, MEDALS, medalGoal } from './rewards.js';
import { Quest } from './quests.js';
import { LANDS, LAND_AIR, LANDMARK, floraOf, crystalsOf } from './lands.js';
import { makeShrooms, makeCrystals } from './glowland.js';

const MATH = [0xff4f9a, 0xffc14d], ENGLISH = [0x12a8ff, 0x8dffe0], TOYS = [0xff9d0a, 0xffe873], MUSIC = [0xa54dff, 0xffb0f4], SHOP = [0x18b56b, 0xc8ffd8];
// Colour tells you the subject: pink is math, blue is English, orange is building, purple is music.
const at = (x, z, [c, c2], label, from) => ({ x, z, c, c2, label, from });
export const WORLDS = {
  hub: {
    name: 'Sky Island', next: 'glow', prize: 0, door: {}, open: 'Five keys! The magic door is opening!', knock: 'Win five keys to open the magic door!', sparse: 1,
    R: 36, wave: [1.7, 1.1, 1, 2], seed: 40, need: 5, goal: 'door', order: ['math', 'words', 'feed', 'catch', 'pads', 'pairs', 'build'],
    places: {
      math: { ...at(-9, -7, MATH), label: 'Comet Run' }, words: { ...at(9, -7, ENGLISH), label: 'Bubble Bay' }, build: { ...at(-14, -21, TOYS, null, 'math'), label: 'Gem Blast' }, feed: { ...at(-24, -9, MATH, null, 'math'), label: 'Hungry Monster' },
      pads: { ...at(-21, 9, MATH), label: 'Lily Hop' }, catch: { ...at(24, -10, ENGLISH, null, 'words'), label: 'Word Catch' }, pairs: { ...at(21, 9, ENGLISH), label: 'Match Up' }, shop: { ...at(8.5, 8, SHOP), label: 'Hat Shop' }, door: { ...at(0, -15, [0x5a4be0, 0xb8fff0]), label: 'Glow Land' },
    },
    pond: V3(-9, 0, 9), chests: [[0, -28], [-23, -20], [15, -22], [-30, 1], [30, 1], [-9, 24], [9, 24]],
    coins: [[-4.6, 3], [4.6, 3], [-16.5, -8], [16.5, -8], [-14, 5], [14, 5], [0, 16], [-24, -2], [24, -2], [-8, -23], [8, -20], [0, -7]],
    land: { grass: [0x2f9e4f, 0x8fc63d], sand: 0xf2c98a, wet: 0x2fa8a0, rocks: [0xffa27a, 0xe5735f, 0xc25068, 0x8d4274, 0x5b3a78] }, blades: [[.03, .24, .09], [.25, .66, .11], [.62, .84, .18]], shine: 0,
  },
  glow: {
    name: 'Glow Land', next: 'frost', prize: 500, door: { look: [0xc9c4ff, 0x3f8ad8, 0x8fd0ff], light: [0x2a6ab8, 0x9fd8ff, 0xffffff] }, open: 'All the keys! The ice door is opening!', knock: 'Win five keys to open the ice door!', hello: ['Wow! A new world!', 'Welcome to Glow Land!'], sparse: 1, backLook: { look: [0xc9c4ff, 0xff8a3d, 0xffb35c], light: [0xff7a3d, 0xffc46b, 0xfff3c0] },
    R: 32, wave: [2.6, 1.6, 2, 4], seed: 90, need: 5, goal: 'door', order: ['clock', 'train', 'pizza', 'flip', 'tune'],
    places: {
      clock: { ...at(-10, -5, MATH), label: 'Clock Tower' }, train: { ...at(11, -8, ENGLISH), label: 'Word Train' }, pizza: { ...at(-20, -15, MATH, null, 'clock'), label: 'Pizza Party' }, flip: { ...at(22, 3, ENGLISH, null, 'train'), label: 'Opposites' },
      tune: { ...at(-19, 9, MUSIC), label: 'Singing Mushrooms' }, shop: { ...at(-8, 8.5, SHOP), label: 'Hat Shop' }, door: { ...at(0, -15, [0x3f8ad8, 0xffffff]), label: 'Frost Peaks' }, back: { ...at(13, 15, [0xff8a3d, 0xffe0a0]), label: 'Sky Island' },
    },
    pond: V3(9.5, 0, 5.5), chests: [[0, -26], [21, -14], [-26, -2], [-6, 23], [26, 11]],
    coins: [[-4.6, 3], [4.6, 0], [-15, -9], [16.5, -5], [-13, 5], [16, 9], [0, 14], [-24, 4], [6, -20], [-8, -20], [0, -7]],
    land: { grass: [0x0f3b6e, 0x1b6a80], sand: 0xb7a0b4, wet: 0x19b9c9, rocks: [0x5c5fc9, 0x4a45b0, 0x3a2f92, 0x2a2070, 0x1a1450] }, blades: [[.01, .06, .2], [.02, .36, .46], [.2, .75, .72]], shine: .55,
  },
  ...LANDS,
};
export const ISLES = Object.keys(WORLDS); // in the order Mango finds them
for (const w of Object.values(WORLDS)) for (const p of Object.values(w.places)) p.say = p.label + '!';
export const PLACES = WORLDS.hub.places, MID = V3(0, 0, -1.5);
const seg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
/** The shape of the ground: coast line, height and paths. */
function makeLand({ R, wave: [w3, w5, p3, p5], seed, places, pond, goal }) {
  const all = Object.values(places), big = places[goal];
  const edge = a => R + w3 * sin(a * 3 + p3) + w5 * sin(a * 5 + p5) + .5 * sin(a * 11), clear = (x, z) => Math.hypot(x - pond.x, (z - pond.z) * 1.15) > 3.7;
  const height = (x, z) => {
    let h = (noise(x * .16 + seed, z * .16 + seed) - .45) * 1.5 + smooth(18, 32, -z) * 2.2; for (const p of [...all, MID]) { const k = p === big ? 1.4 : 1; h *= smooth(3.2 * k, 7.5 * k, Math.hypot(x - p.x, z - p.z)); }
    const d = Math.hypot(x - pond.x, (z - pond.z) * 1.15); h = lerp(h, -.12, smooth(5, 3.4, d)) - 1.1 * smooth(3.5, 1.6, d); return h - 1.6 * smooth(.88, 1, Math.hypot(x, z) / edge(Math.atan2(z, x))) ** 2;
  };
  const path = (x, z) => {
    let d = Math.min(Math.hypot(x - MID.x, z - MID.z) - 2.2, Math.hypot(x - big.x, z - big.z) - 4.6, seg(x, z, 0, 0, 0, 12));
    for (const p of all) { const q = p.from ? places[p.from] : MID, a = Math.atan2(p.z - q.z, p.x - q.x), e = p.from ? 1.5 : 0; d = Math.min(d, seg(x, z, q.x + cos(a) * e, q.z + sin(a) * e, p.x, p.z) - (p === big ? .7 : .15), Math.hypot(x - p.x, z - p.z) - 2); }
    return smooth(1.15, .7, d + (noise(x * 1.7, z * 1.7) - .5) * .7);
  };
  return { edge, clear, height, path, pond };
}

function island(rad, seed, hf, P, L) {
  const N = L ? 210 : 70, M = L ? 92 : 16, pos = [], col = [], idx = [], c = C(0), grass = C(P.grass[0]), grass2 = C(P.grass[1]), sand = C(P.sand), wet = C(P.wet), POND = L?.pond;
  for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) {
    const a = i / N * TAU, r = (j / M) ** .85 * rad(a), x = cos(a) * r, z = sin(a) * r; pos.push(x, hf(x, z), z);
    c.copy(grass).lerp(grass2, noise(x * .3 + seed, z * .3)); if (L) { c.lerp(sand, L.path(x, z)); c.lerp(sand, smooth(3.9, 3.2, Math.hypot(x - POND.x, (z - POND.z) * 1.15))); c.lerp(wet, smooth(2.6, 1.6, Math.hypot(x - POND.x, (z - POND.z) * 1.15))); } col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, d = a + N, e = b + N; idx.push(a, b, d, b, e, d); }
  const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); top.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); top.setIndex(idx); top.computeVertexNormals();
  const p2 = [], c2 = [], i2 = [], n = 46, m = 11, rocks = P.rocks.map(C), full = rad(0);
  for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) {
    const a = i / n * TAU, t = j / m, e = rad(a), q = noise(i * .45 + seed, j * .8 + seed), r = j === 0 ? e * .995 : e * (1 - t ** 1.7) * (.86 + q * .28), x = cos(a) * r, z = sin(a) * r;
    p2.push(x, j === 0 ? hf(cos(a) * e, sin(a) * e) + .05 : -1.2 - t * Math.min(full * .8, 17) - q * Math.min(full * .09, 2), z); const k = clamp(t * 1.2 + (q - .5) * .35) * 3.99; c.copy(rocks[k | 0]).lerp(rocks[(k | 0) + 1], k % 1); c2.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, d = a + n, e = b + n; i2.push(a, b, d, b, e, d); }
  const und = new THREE.BufferGeometry(); und.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); und.setAttribute('color', new THREE.Float32BufferAttribute(c2, 3)); und.setIndex(i2); const u2 = und.toNonIndexed(); u2.computeVertexNormals();
  return group(mesh(top, std(0xffffff, { vc: 1, rough: .95, rim: .1, env: .3 }), 0, 0, 0, { cast: false }), mesh(u2, std(0xffffff, { vc: 1, rough: .9, flat: 1, rim: .5, env: .6 }), 0, 0, 0, { cast: false }));
}

// Grass: one patch of blades that follows the view, reading height and paths from a small map.
function grassField(count, { edge, path, clear, height }, [g0, g1, g2], shine) {
  const v3 = a => `vec3(${a.map(n => n.toFixed(3))})`;
  const N = 256, S = 84, H = THREE.DataUtils.toHalfFloat, data = new Uint16Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i / (N - 1) - .5) * S, z = (j / (N - 1) - .5) * S, e = Math.hypot(x, z) / edge(Math.atan2(z, x)), k = e > 1.03 ? 0 : (1 - path(x, z)) * smooth(.985, .955, e) * (clear(x, z) ? 1 : 0); data.set([H(height(x, z)), H(k), H(noise(x * .22 + 9, z * .22 + 3)), H(noise(x * .5, z * .5))], (j * N + i) * 4); }
  const map = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  const b = new THREE.InstancedBufferGeometry(), v = [-.055, 0, 0, .055, 0, 0, -.045, .4, 0, .045, .4, 0, -.026, .75, 0, .026, .75, 0, 0, 1, 0], P = 44; b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(Array(7).fill([0, 1, 0]).flat(), 3)); b.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
  const r = seeded(5), a = new Float32Array(count * 4); for (let i = 0; i < count; i++) a.set([r() * P, r() * P, r() * TAU, r()], i * 4); b.setAttribute('aRoot', new THREE.InstancedBufferAttribute(a, 4)); b.instanceCount = count;
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), at = uni(new THREE.Vector2());
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: U.time, uHero: U.hero, uMap: { value: map }, uAt: at });
    s.vertexShader = `attribute vec4 aRoot; uniform sampler2D uMap; uniform vec2 uAt; uniform float uTime; uniform vec3 uHero; varying float vH,vR,vK; vec4 wp;\n` + s.vertexShader.replace('#include <begin_vertex>', `
      vec2 root=uAt+mod(aRoot.xy-uAt,${P}.)-${P / 2}.; vec4 g=texture2D(uMap,root/${S}.*${((N - 1) / N).toFixed(5)}+.5); float k=position.y; vH=k; vR=aRoot.w; vK=g.z;
      vec2 ed=abs(root-uAt)/${P / 2}.; float sc=smoothstep(.45+vR*.3,.8+vR*.2,g.y)*smoothstep(1.,.75,max(ed.x,ed.y)); vec3 transformed=vec3(position.x*1.25*step(.05,sc),k*(.3+g.w*.3+vR*.1)*sc,0.);
      float ca=cos(aRoot.z),sa=sin(aRoot.z); transformed.xz=vec2(ca*transformed.x,sa*transformed.x); float gust=sin(root.x*.35+root.y*.22-uTime*1.7)*.5+.5; float wv=(sin(uTime*2.6+root.x*1.3+root.y)*.12+gust*.38+vR*.25)*k*k*sc;
      vec3 off=vec3(wv*.4,-wv*wv*.3,wv*.15); vec2 dh=root-uHero.xz; float near=(1.-smoothstep(.35,1.35,length(dh)))*(1.-smoothstep(.4,1.4,uHero.y-g.x)); off.xz+=normalize(dh+.001)*near*.5*k; off.y-=near*.42*k; transformed+=off+vec3(root.x,g.x-.02,root.y);`);
    s.fragmentShader = `varying float vH,vR,vK;\n` + s.fragmentShader
      .replace('#include <color_fragment>', `vec3 tint=vec3(mix(.8,1.25,vK),1.,mix(1.6,.7,vK)); diffuseColor.rgb=mix(${v3(g0)},mix(${v3(g1)},${v3(g2)},vR*.7),vH*vH*.8+.2*vH)*tint;`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*vH*vH*vH*${shine.toFixed(2)};`)
      .replace('#include <normal_fragment_begin>', `vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;`);
  };
  m.customProgramCacheKey = () => 'grass' + shine; const o = new THREE.Mesh(b, m); o.receiveShadow = true; o.frustumCulled = false; o.userData.at = at.value; return o;
}

const leafTex = () => canvasTex(128, 128, g => { g.fillStyle = '#fff'; const r = seeded(3); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 42; g.save(); g.translate(64 + cos(a) * d, 64 + sin(a) * d); g.rotate(r() * TAU); g.beginPath(); g.ellipse(0, 0, 15, 8, 0, 0, TAU); g.fill(); g.restore(); } });
/** Fluffy trees: leaf cards lit as if each clump were a soft ball. */
export function makeTrees(list) {
  const r = seeded(12), P = [], N = [], UV = [], I = [], blobs = [[0, 0, 0, 1], [.75, -.3, .25, .68], [-.7, -.25, .3, .66], [.1, -.2, -.75, .66], [0, .65, .1, .66]];
  for (const [bx, by, bz, br] of blobs) for (let i = 0; i < 46 * br; i++) {
    const d = V3(r() - .5, r() - .42, r() - .5).normalize(), c = d.clone().multiplyScalar(br * (.82 + r() * .16)).add(V3(bx, by, bz)), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d.clone().add(V3(r() - .5, r() - .5, r() - .5)).normalize()), s = .36 * (.8 + r() * .5), k = P.length / 3, nn = d.clone().multiplyScalar(1).add(V3(bx, by + .25, bz).multiplyScalar(.6)).normalize();
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = V3(x * s, y * s, 0).applyQuaternion(q).add(c); P.push(v.x, v.y, v.z); N.push(nn.x, nn.y, nn.z); UV.push(x / 2 + .5, y / 2 + .5); } I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  const tex = leafTex(), m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: tex, alphaTest: .5 }); m.alphaToCoverage = true;
  m.onBeforeCompile = s => { s.uniforms.uTime = U.time; s.uniforms.uHero = U.hero; s.vertexShader = 'uniform float uTime; uniform vec3 uHero; varying float vHt;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position; vHt=position.y; float ph=instanceMatrix[3].x+instanceMatrix[3].z; transformed+=normal*.05*sin(uTime*2.2+position.x*4.+position.z*3.+ph); transformed.x+=sin(uTime*1.1+ph)*.05*(position.y+1.); vec3 rt=instanceMatrix[3].xyz; transformed*=1.-.88*(1.-smoothstep(2.6,4.,abs(rt.x-uHero.x)))*smoothstep(.2,1.8,rt.z-uHero.z)*(1.-smoothstep(13.,16.,rt.z-uHero.z));`);
    s.fragmentShader = 'varying float vHt;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', `vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;`).replace('#include <opaque_fragment>', `outgoingLight*=mix(.55,1.25,smoothstep(-1.,1.2,vHt)); outgoingLight+=diffuseColor.rgb*.3*pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.);\n#include <opaque_fragment>`); };
  const leaves = new THREE.InstancedMesh(g, m, list.length), tg = new THREE.CylinderGeometry(.11, .24, 1.5, 9, 4).translate(0, .72, 0), tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const y = tp.getY(i); tp.setX(i, tp.getX(i) + sin(y * 1.9) * .13); } tg.computeVertexNormals();
  const tm = std(0x8a4a52, { rough: .9 }), was = tm.onBeforeCompile; tm.onBeforeCompile = (s, r) => { was?.(s, r); s.uniforms.uHero = U.hero; s.vertexShader = 'uniform vec3 uHero;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 rt=instanceMatrix[3].xyz; transformed*=1.-.95*(1.-smoothstep(2.6,4.,abs(rt.x-uHero.x)))*smoothstep(.2,1.8,rt.z-uHero.z)*(1.-smoothstep(13.,16.,rt.z-uHero.z));'); }; tm.customProgramCacheKey = () => 'trunk';
  const trunks = new THREE.InstancedMesh(tg, tm, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  list.forEach(([x, y, z, s, c], i) => { q.setFromAxisAngle(V3(0, 1, 0), i * 2.4); trunks.setMatrixAt(i, M.compose(V3(x, y - .1, z), q, V3(s, s, s))); leaves.setMatrixAt(i, M.compose(V3(x, y + 2.05 * s, z), q, V3(s, s, s))); leaves.setColorAt(i, C(c)); });
  leaves.castShadow = trunks.castShadow = leaves.receiveShadow = trunks.receiveShadow = true; leaves.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .5 }); m.alphaToCoverage = true;
  return group(leaves, trunks);
}

export function portalSurface(r, a, b) {
  return new THREE.Mesh(new THREE.CircleGeometry(r, 48), shader('', `uniform vec3 a,b; uniform float on; void main(){ vec2 p=vUv*2.-1.; float r=length(p),t=atan(p.y,p.x); float s=fbm(vec2(t*1.6+r*5.-uTime*.9,r*3.-uTime*.7)+4.)+.35*sin(t*3.+r*9.-uTime*2.5); vec3 c=mix(a*.35,a,smoothstep(.1,.6,s)); c=mix(c,b*1.9,smoothstep(.55,1.05,s)); c+=b*1.6*pow(r,7.); c+=b*.7*exp(-r*5.); gl_FragColor=vec4(c*on,1.); }`, { a: uni(C(a)), b: uni(C(b)), on: uni(1) }, { side: THREE.DoubleSide }));
}
const badge = (key, p) => {
  const t = canvasTex(256, 256, g => {
    g.fillStyle = 'rgba(16,26,60,.28)'; g.beginPath(); g.arc(128, 138, 108, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 126, 108, 0, TAU); g.fill(); g.fillStyle = '#' + C(p.c).getHexString(); g.beginPath(); g.arc(128, 126, 92, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(128, 78, 66, 32, 0, 0, TAU); g.fill();
    if (key === 'math') drawText(g, '1+2', 128, 128, 88); if (key === 'words') drawText(g, 'ABC', 128, 128, 84);
    const poly = (pts, f) => { g.fillStyle = f; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); };
    if (key === 'build') { poly([[88, 72], [168, 72], [198, 112], [128, 196], [58, 112]], '#fff'); poly([[104, 112], [152, 112], [128, 172]], '#ffd76a'); }
    const N = (s, z) => drawText(g, s, 128, 128, z); if (key === 'pads') N('2,4', 92);
    if (key === 'feed') { g.fillStyle = '#fff'; for (const x of [98, 158]) { g.beginPath(); g.arc(x, 98, 24, 0, TAU); g.fill(); } g.beginPath(); g.arc(128, 132, 54, 0, PI); g.fill(); g.fillStyle = '#7a1040'; for (const x of [100, 160]) { g.beginPath(); g.arc(x, 101, 11, 0, TAU); g.fill(); } g.beginPath(); g.arc(128, 142, 36, 0, PI); g.fill(); }
    if (key === 'catch') { drawText(g, 'A', 128, 96, 86); g.strokeStyle = '#fff'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.arc(128, 122, 58, .25, PI - .25); g.stroke(); }
    if (key === 'pairs') { g.fillStyle = '#fff'; g.fillRect(62, 82, 60, 84); g.fillRect(134, 82, 60, 84); g.fillStyle = '#12a8ff'; g.beginPath(); g.arc(92, 124, 19, 0, TAU); g.fill(); drawText(g, 'a', 164, 122, 62, { fill: '#12a8ff' }); }
    if (key === 'clock') { g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 126, 66, 0, TAU); g.fill(); g.lineCap = 'round'; g.lineWidth = 15; g.strokeStyle = '#ff4f9a'; g.beginPath(); g.moveTo(128, 82); g.lineTo(128, 126); g.lineTo(158, 146); g.stroke(); }
    if (key === 'pizza') { g.fillStyle = '#e8a04a'; g.beginPath(); g.moveTo(128, 194); g.arc(128, 194, 128, -PI / 2 - .5, -PI / 2 + .5); g.fill(); g.fillStyle = '#ffe27a'; g.beginPath(); g.moveTo(128, 194); g.arc(128, 194, 106, -PI / 2 - .5, -PI / 2 + .5); g.fill(); g.fillStyle = '#ff3d4a'; for (const [x, y] of [[112, 108], [146, 116], [127, 146]]) { g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill(); } }
    if (key === 'train') { g.fillStyle = '#fff'; g.fillRect(66, 108, 62, 46); g.fillRect(122, 78, 56, 76); g.fillRect(78, 80, 18, 32); g.fillStyle = '#12a8ff'; g.fillRect(136, 92, 28, 24); g.fillStyle = '#fff'; for (const x of [84, 122, 160]) { g.beginPath(); g.arc(x, 164, 15, 0, TAU); g.fill(); } }
    if (key === 'flip') { poly([[128, 48], [172, 104], [146, 104], [146, 122], [110, 122], [110, 104], [84, 104]], '#fff'); poly([[128, 204], [172, 148], [146, 148], [146, 130], [110, 130], [110, 148], [84, 148]], '#fff'); }
    if (key === 'tune') { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(94, 164, 24, 18, -.3, 0, TAU); g.ellipse(160, 150, 24, 18, -.3, 0, TAU); g.fill(); poly([[106, 164], [106, 84], [182, 66], [182, 150], [168, 150], [168, 98], [120, 110], [120, 164]], '#fff'); }
    const dot = (x, y, r, f = '#fff') => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }, line = (w, f, ...p) => { g.strokeStyle = f; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
    if (key === 'board') { poly([[52, 184], [128, 66], [204, 184]], '#fff'); poly([[104, 104], [128, 66], [152, 104], [138, 122], [126, 108], [114, 122]], '#8fd8ff'); }
    if (key === 'snow') { dot(98, 150, 34); dot(160, 150, 34); dot(129, 98, 34); }
    if (key === 'slide') { line(17, '#fff', [76, 90], [176, 90], [176, 168], [92, 168]); poly([[98, 140], [98, 196], [62, 168]], '#fff'); }
    if (key === 'code') { dot(94, 94, 27, '#ff3d6e'); dot(162, 94, 27, '#18b4ff'); dot(94, 160, 27, '#fff'); drawText(g, '?', 162, 160, 76); }
    if (key === 'meteor') { line(15, '#ffe08a', [196, 62], [140, 116]); line(12, '#ffe08a', [176, 50], [128, 92]); line(12, '#ffe08a', [206, 84], [164, 124]); dot(108, 148, 46); }
    if (key === 'forge') { drawText(g, 'W', 128, 88, 70); drawText(g, 'O', 84, 158, 70); drawText(g, 'D', 172, 158, 70); }
    if (key === 'cannon') drawText(g, '45\u00b0', 134, 128, 88);
    if (key === 'pipes') { line(34, '#fff', [66, 92], [128, 92], [128, 164], [190, 164]); line(14, '#ff5a1a', [66, 92], [128, 92], [128, 164], [190, 164]); }
    if (key === 'graph') { const p = [[78, 160], [106, 92], [152, 128], [184, 80]]; line(9, '#fff', ...p); for (const q of p) dot(...q, 17, '#ffe27a'); }
    if (key === 'truth') { line(19, '#fff', [62, 128], [86, 156], [122, 98]); line(19, '#fff', [146, 104], [192, 150]); line(19, '#fff', [192, 104], [146, 150]); }
    if (key === 'scale') { dot(128, 126, 44, '#ffe27a'); g.strokeStyle = '#fff'; g.lineWidth = 13; g.beginPath(); g.ellipse(128, 126, 80, 24, -.35, 0, TAU); g.stroke(); }
    if (key === 'market') { dot(128, 126, 60, '#ffe27a'); drawText(g, '$', 128, 128, 92); }
    if (key === 'dive') { line(13, '#fff', [92, 66], [92, 190]); for (const y of [74, 102, 130, 158, 186]) line(11, '#fff', [92, y], [y % 56 === 18 ? 128 : 116, y]); poly([[148, 128], [196, 96], [196, 160]], '#ffe27a'); }
    if (key === 'sub') { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(124, 140, 66, 38, 0, 0, TAU); g.fill(); g.fillRect(106, 84, 36, 30); line(11, '#fff', [124, 88], [124, 66], [146, 66]); poly([[184, 140], [212, 114], [212, 166]], '#fff'); for (const x of [92, 124, 156]) dot(x, 140, 11, '#ff9d0a'); }
    if (key === 'dig') { line(28, '#fff', [92, 162], [164, 90]); for (const [x, y] of [[78, 158], [96, 176], [160, 76], [178, 94]]) dot(x, y, 20); }
    if (key === 'stomp') { dot(128, 154, 42); for (const [x, y] of [[80, 104], [128, 84], [176, 104]]) dot(x, y, 21); }
    if (key === 'who') drawText(g, '?', 128, 130, 150);
    if (key === 'shop') { poly([[82, 156], [66, 84], [102, 116], [128, 70], [154, 116], [190, 84], [174, 156]], '#fff'); g.fillStyle = '#fff'; g.fillRect(82, 162, 92, 16); }
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: true, fog: false })); s.scale.setScalar(1.5); s.position.y = 4.15; return s;
};

// Bronze, silver or gold next to the picture of a game.
const medalMat = {}, medalSprite = t => { medalMat[t] ??= new THREE.SpriteMaterial({ map: canvasTex(128, 128, g => { const p = (pts, f) => { g.fillStyle = f; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); }; p([[34, 4], [58, 4], [76, 54], [52, 60]], '#ff4f6e'); p([[94, 4], [70, 4], [52, 54], [76, 60]], '#3f8aff'); g.fillStyle = '#14224f'; g.beginPath(); g.arc(64, 80, 46, 0, TAU); g.fill(); g.fillStyle = MEDALS[t - 1].color; g.beginPath(); g.arc(64, 80, 39, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - PI / 2, r = i % 2 ? 11 : 26; g[i ? 'lineTo' : 'moveTo'](64 + cos(a) * r, 81 + sin(a) * r); } g.fill(); }), transparent: true, fog: false }); const s = new THREE.Sprite(medalMat[t]); s.position.set(.5, .32, .02); s.scale.setScalar(.56); s.renderOrder = 3; return s; };

// Everything that differs in the air: sky, sun, clouds, planet.
const AIR = {
  hub: {
    fog: [0xffc9a0, 55, 270], env: .75, light: { sun: 0xffd9a0, k: 3.3, sky: 0x9fdcff, ground: 0xb46a5a, h: 1.15, dir: V3(-9, 13, 6) }, bloom: .6, cloud: [0xfff3e2, 0x8fb2dd, 0xffc79a, .012],
    sky: `
      float y=d.y; vec3 hz=vec3(1.,.62,.36), mid=vec3(.34,.72,.86), top=vec3(.035,.2,.56);
      c=mix(hz,mid,smoothstep(-.02,.3,y)); c=mix(c,top,smoothstep(.2,.85,y)); c=mix(c,vec3(1.,.42,.36),.55*exp(-abs(y-.03)*13.));
      float sd=max(dot(d,normalize(vec3(-.55,.2,-.8))),0.); c+=vec3(1.,.62,.28)*(pow(sd,6.)*.45+pow(sd,60.)*.7)+vec3(1.,.9,.7)*smoothstep(.9975,.9985,sd)*5.;
      if(y>.02){ vec2 q=d.xz/(y+.16); float n=fbm(q*1.1+uTime*.012); float n2=fbm(q*1.1+uTime*.012+vec2(-.12,-.16)); float a=smoothstep(.48,.78,n)*smoothstep(.02,.16,y); vec3 k=mix(vec3(.96,.55,.5),vec3(1.12,1.,.88),smoothstep(-.12,.12,n-n2)); c=mix(c,k,a*.85); }
      vec2 sp=floor(d.xz/(y+.4)*70.); float st=step(.9965,hash(sp)); c+=st*smoothstep(.5,.9,y)*(.6+.4*sin(uTime*3.+sp.x));`,
    sea: ['vec3(.36,.42,.72)', 'vec3(1.,.8,.7)', 'vec3(1.1,.98,.88)', 'vec3(1.,.6,.4)'], fall: ['vec3(.3,.75,.95)', 'vec3(1.25)'],
  },
  glow: {
    fog: [0x1c1a5e, 34, 190], env: .8, light: { sun: 0xa9c4ff, k: 2.1, sky: 0x6f86ff, ground: 0x8a3fc0, h: 1.35, dir: V3(6, 14, 7) }, bloom: .8, cloud: [0x5b64c8, 0x251f6e, 0x3a2a90, .02],
    sky: `
      float y=d.y; vec3 hz=vec3(.34,.13,.52), mid=vec3(.05,.07,.3), top=vec3(.008,.014,.085);
      c=mix(hz,mid,smoothstep(-.02,.28,y)); c=mix(c,top,smoothstep(.2,.8,y)); c+=vec3(.05,.5,.55)*.35*exp(-abs(y-.02)*11.);
      float az=atan(d.x,-d.z); for(int i=0;i<2;i++){ float k=float(i); float h=.05+.09*k+.04*sin(az*(3.+k)+uTime*.16+k*2.)+.03*fbm(vec2(az*4.,uTime*.08+k*7.)); float b=smoothstep(h-.015,h+.03,y)*exp(-max(y-h,0.)*(7.-k*2.)); float ray=.45+.55*vn(vec2(az*26.+k*9.,uTime*.45)); c+=mix(vec3(.05,1.,.6),vec3(.6,.22,1.),smoothstep(h,h+.3,y)+k*.3)*b*ray*.75; }
      float md=max(dot(d,normalize(vec3(.2,.17,-.96))),0.); vec3 mo=vec3(.85,.92,1.); c+=mo*(pow(md,14.)*.16+pow(md,90.)*.35); float disc=smoothstep(.9925,.9932,md); vec2 mp=vec2(d.x,d.y)*34.; c=mix(c,mo*(1.15-.35*smoothstep(.45,.7,vn(mp*.8)))*1.25,disc);
      vec2 sp=floor(vec2(az*60.,y*110.)); float st=step(.986,hash(sp)); vec2 sf=fract(vec2(az*60.,y*110.))-.5; c+=st*smoothstep(.4,.0,length(sf))*smoothstep(.05,.3,y)*(1.-disc)*(1.1+.7*sin(uTime*2.5+sp.x*7.))*mix(vec3(1.),vec3(.6,.9,1.),hash(sp+3.));`,
    sea: ['vec3(.03,.04,.2)', 'vec3(.16,.17,.52)', 'vec3(.3,.42,.85)', 'vec3(.22,.11,.45)'], fall: ['vec3(.05,.5,.9)', 'vec3(.6,1.5,1.5)'], rock: 0x6a62d0, pond: ['vec3(.02,.5,.75)', 'vec3(.2,1.35,1.3)', 'vec3(.5,.4,1.)'], petals: [0xd9b8ff, 0xffb0f4], glowPetal: 0x7a5cff, motes: { rate: 9, colors: [0x7dffe0, 0xffb0f4, 0xfff0a0], size: .2, vy: .2 }, step: 0xd9f27a,
  },
  ...LAND_AIR,
};
const DAY = { rock: 0xc99a9e, pond: ['vec3(.02,.42,.62)', 'vec3(.16,.86,.82)', 'vec3(1.,.78,.6)'], petals: [0xffffff, 0xfff4c4], glowPetal: 0, motes: { rate: 1.5, colors: [0xffe9a0], size: .13, vy: .2 }, step: 0xd9f27a };

const P0 = h => h.pos.z;
export class Hub {
  constructor(app, key = 'hub') {
    const W = WORLDS[key], A = { ...DAY, ...AIR[key] }, day = key === 'hub', glowing = key === 'glow', flora = glowing ? makeShrooms : floraOf[key] ?? makeTrees, crystals = glowing ? makeCrystals : crystalsOf[key], L = this.land = makeLand(W), { edge, height, path } = L, POND = W.pond, PLACES = W.places, R = W.R, big = PLACES[W.goal];
    Object.assign(this, { key, W, A, places: PLACES, order: W.order, goal0: V3(big.x, 0, big.z) }); this.app = app; const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog(...A.fog);
    const dome = this.dome = sky(A.sky, A.uniforms);
    s.add(dome); s.environment = envFrom(app.engine.renderer, dome); s.environmentIntensity = A.env;
    this.sun = lights(s, { ...A.light, size: 17, low: app.engine.low });

    // sea of clouds, planet, far islands
    s.add(mesh(new THREE.CircleGeometry(330, 48).rotateX(-PI / 2), shader('', `void main(){ vec2 q=vW.xz*.03; float n=fbm(q+uTime*.02),m=fbm(q*2.3-uTime*.015+n*1.5); float l=smoothstep(.25,.85,n*.55+m*.5); float z=length(vW.xz-cameraPosition.xz); vec3 c=mix(${A.sea[0]},${A.sea[1]},l); c=mix(c,${A.sea[2]},smoothstep(.6,.9,l)); c=mix(c,${A.sea[3]},smoothstep(30.,240.,z)); gl_FragColor=vec4(c,1.); }`), 0, -19, 0, { cast: false, recv: false }));
    if (day) { const planet = group(mesh(G.sphere(26, 48), shader('', `void main(){ float b=vN.y*3.+fbm(vec2(vN.x*2.+uTime*.02,vN.y*7.))*1.4; vec3 c=mix(vec3(.98,.5,.55),vec3(1.,.82,.6),sin(b*3.)*.5+.5); c=mix(c,vec3(.55,.42,.85),smoothstep(.2,1.,sin(b*1.7+1.))*.6); float l=dot(vN,normalize(vec3(-.7,.35,.5)))*.5+.5; c*=mix(.4,1.1,l); c=mix(c,vec3(.52,.76,.9),.42); gl_FragColor=vec4(c,1.); }`), 0, 0, 0, { cast: false }),
      mesh(new THREE.RingGeometry(33, 50, 80), shader('', `void main(){ float r=length(vUv-.5)*2.; float b=vn(vec2(r*46.,1.)); gl_FragColor=vec4(mix(vec3(1.,.8,.65),vec3(.75,.7,.95),b),(.25+.55*b)*smoothstep(1.,.96,r)*smoothstep(.66,.7,r)); }`, {}, { transparent: true, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0, { cast: false, r: [-1.25, .32, 0] }));
    planet.position.set(74, 62, -205); s.add(planet); }
    const far = [[-52, -5, -84, 10, 1], [46, 3, -96, 11, 2], [-62, 9, -110, 12, 3]], ft = []; this.far = [];
    const fall = (w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 12).translate(0, -h / 2, 0), shader('p.z+=(1.-pow(uv.y,2.))*.8;', `void main(){ float n=fbm(vec2(vUv.x*7.,vUv.y*3.+uTime*1.5)); float a=smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x); vec3 c=mix(${A.fall[0]},${A.fall[1]},smoothstep(.4,.65,n)); gl_FragColor=vec4(c,a*smoothstep(0.,.35,vUv.y)*.95); }`, {}, { transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    for (const [x, y, z, r, sd] of far) {
      const f = island(a => r * (1 + .1 * sin(a * 3 + sd) + .06 * sin(a * 7)), sd * 7, (a, b) => 1 - ((a * a + b * b) / (r * r)) * .8, !day ? W.land : { ...W.land, grass: [0x3fae5a, 0xb4d84a] }); f.position.set(x, y, z); const w = fall(r * .32, r * 1.6); w.position.set(r * .1, .3, r * .98); f.add(w); s.add(f); this.far.push(f);
      const q = seeded(sd); for (let i = 0; i < 4; i++) { const a = q() * TAU, d = q() * r * .65; ft.push([x + cos(a) * d, y + .7, z + sin(a) * d, 1 + q() * .8, key === 'star' ? 0xffb0e0 : [0x3fb57a, 0x6cc46a][i % 2]]); }
    }
    s.add(flora(ft));
    const cg = [cloudGeo(1), cloudGeo(8)], cm = cloudMat(...A.cloud); this.clouds = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + rnd(.3), d = 58 + (i * 37 % 60), c = mesh(cg[i % 2], cm, cos(a) * d, -9 - rnd(7) + (i % 6 === 0 ? 26 : 0), sin(a) * d - 14, { s: rnd(1.6, 4), cast: false, recv: false, r: [0, rnd(-.4, .4), 0] }); c.userData.v = rnd(.15, .6); s.add(c); this.clouds.push(c); }

    // main island
    s.add(island(edge, 3, height, W.land, L));
    const solids = this.solids = [{ x: POND.x, z: POND.z, r: 3 }, ...[-1.9, 0, 1.9].map(x => ({ x: big.x + x, z: big.z - .3, r: 1.45 }))];
    s.add(this.grass = grassField((app.engine.low ? 15000 : app.engine.phone ? 24000 : 40000) * W.sparse | 0, L, W.blades, W.shine));
    const trees = [], tr = seeded(31); for (let i = 0; i < 900 && trees.length < 34; i++) { const a = tr() * TAU, d = 9 + Math.sqrt(tr()) * (R - 12), x = cos(a) * d, z = sin(a) * d; if (d > edge(a) - 3.4 || path(x, z) > 0 || Math.hypot(x - POND.x, z - POND.z) < 5 || trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 4.2) || Object.values(PLACES).some(p => Math.hypot(p.x - x, p.z - z) < 4.4 || (abs(p.x - x) < (p === big ? 6 : 3) && z > p.z - (p === big ? 6 : 0) && z < p.z + 9)) || W.chests.some(c => Math.hypot(c[0] - x, c[1] - z) < 3)) continue; trees.push([x, z, 1.15 + tr() * .6, key === 'star' ? [0xffb0e0, 0xffd98a, 0xc8a0ff][i % 3] : z < -17 ? [0xf5a3c0, 0xf8bcd0][i % 2] : x < -13 ? [0xa9c94a, 0x8fbf4a][i % 2] : x > 13 ? [0x2fae98, 0x4bbd9a][i % 2] : [0x3cae74, 0x5fbd62][i % 2]]); }
    s.add(flora(trees.map(([x, z, k, c]) => [x, height(x, z), z, k, c]))); if (crystals) s.add(this.crystals = crystals([...trees.filter((_, i) => i % 2).map(([x, z], i) => [x + 1.5, z + .7, .8 + i % 3 * .25]), ...Array.from({ length: 26 }, (_, i) => { const a = i / 26 * TAU + .1, e = edge(a) - 1.3; return [cos(a) * e, sin(a) * e, 1.1 + i % 4 * .3]; })].map(([x, z, k]) => [x, height(x, z), z, k]))); trees.forEach(([x, z]) => solids.push({ x, z, r: .55 }));
    // flowers, mushrooms, stones
    const r = seeded(77), add = (o, x, z, k = 1) => { o.position.set(x, height(x, z), z); o.scale.setScalar(k); s.add(o); return o; };
    const pet = new THREE.InstancedMesh(new THREE.SphereGeometry(.1, 6, 4).scale(1, .35, .6).translate(.11, 0, 0), std(0xffffff, { rough: .6, ...(A.glowPetal ? { emissive: A.glowPetal, ei: 1.1 } : {}) }), 700), mid = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 6, 4), std(0xffd23f, { emissive: 0xff9d00, ei: .3 }), 140), M = new THREE.Matrix4(), q = new THREE.Quaternion(), fc = A.petals; let fn = 0;
    for (let i = 0; i < 2600 && fn < 140; i++) { const a = r() * TAU, d = Math.sqrt(r()) * (R - 3), x = cos(a) * d, z = sin(a) * d; if (path(x, z) > .1 || !L.clear(x, z) || noise(x * .4 + 60, z * .4) < .68) continue; const y = height(x, z) + .42 + r() * .16, k = .8 + r() * .5, c = C(fc[(noise(x * .3, z * .3 + 50) * 2 + r()) % 2 | 0]); for (let j = 0; j < 5; j++) { q.setFromEuler(new THREE.Euler(0, j / 5 * TAU + i, .25, 'YXZ')); pet.setMatrixAt(fn * 5 + j, M.compose(V3(x, y, z), q, V3(k, k, k))); pet.setColorAt(fn * 5 + j, c); } mid.setMatrixAt(fn++, M.compose(V3(x, y + .03, z), q, V3(k, k, k))); }
    pet.count = fn * 5; mid.count = fn; s.add(pet, mid);
    const shrooms = [], capM = std(0xff4d5e, { rough: .3, emissive: 0xff2040, ei: .15, rim: .8 }), stem = std(0xfff0dc, { rough: .7 }), dot = std(0xffffff, { emissive: 0xffffff, ei: .3 });
    for (const [x, z, k] of !day ? [] : [[-15, 3.4, 1.2], [-14.2, 4, .7], [17, -19, 1.2], [-20, 18, 1]]) { const g = group(mesh(G.cyl(.14, .2, .7), stem, 0, .35, 0), mesh(new THREE.SphereGeometry(.55, 28, 14, 0, TAU, 0, PI / 2), capM, 0, .6, 0, { s: [1, .85, 1] }), mesh(new THREE.CircleGeometry(.55, 28).rotateX(PI / 2), stem, 0, .61, 0)); for (let i = 0; i < 7; i++) { const a = i * 2.4, e = .3 + (i % 3) * .32; g.add(mesh(G.sphere(.075, 10), dot, cos(a) * sin(e) * .55, .6 + cos(e) * .46, sin(a) * sin(e) * .55, { cast: false })); } shrooms.push(add(g, x, z, k)); }
    const still = group(); const rock = std(A.rock, { flat: 1, rough: .9 }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; still.add(add(mesh(new THREE.IcosahedronGeometry(.42, 1), rock, 0, 0, 0, { r: [i, i * 2, 0] }), POND.x + cos(a) * 3.25, POND.z + sin(a) * 2.85, .55 + (i * 7 % 5) * .14)); } if (shrooms.length) still.add(...shrooms); s.add(fuse(still));
    s.add(mesh(new THREE.CircleGeometry(3.15, 48).rotateX(-PI / 2), shader('p.y+=sin(p.x*3.+uTime*2.)*.015;', `void main(){ vec2 p=vUv*2.-1.; float r=length(p); float a=vn(vW.xz*3.+uTime*.5),b=vn(vW.xz*3.4-uTime*.45+9.); float ca=pow(1.-abs(a-b),9.); vec3 c=mix(${A.pond[0]},${A.pond[1]},smoothstep(.35,.95,r)); float f=pow(1.-max(vV.y,0.),3.); c=mix(c,${A.pond[2]},f*.7); c+=ca*.45; c=mix(c,vec3(1.2),smoothstep(.9,.95,r+.03*sin(uTime*1.5+a*9.))); gl_FragColor=vec4(c,.93); }`, {}, { transparent: true }), POND.x, -.3, POND.z, { cast: false, recv: false, s: [1, 1, .87] }));
    if (key === 'lava' || key === 'frost' || key === 'coral') this.lilies = []; else { const lily = std(0x37c46a, { rough: .4, side: THREE.DoubleSide }); this.lilies = [[-1, .4, .5], [.7, -.8, .38], [.2, 1, .33]].map(([x, z, k]) => { const g = group(mesh(new THREE.CircleGeometry(1, 24, .3, TAU - .6).rotateX(-PI / 2), lily)); for (let j = 0; j < 7; j++) g.add(mesh(G.sphere(.2, 10), std(0xff9ccf, { rim: .6 }), cos(j / 7 * TAU) * .24, .18, sin(j / 7 * TAU) * .24, { s: [.7, 1.2, .7] })); g.position.set(POND.x + x, -.24, POND.z + z); g.scale.setScalar(k); s.add(g); return g; }); }

    // portals
    const gold = std(0xffb938, { metal: .75, rough: .25, env: 1.3, rim: .8 }), stone = std(0xfff0e2, { rough: .7, rim: .5 }); this.badges = {}; this.portals = {};
    for (const k of W.order) {
      const p = PLACES[k], g = group(mesh(G.cyl(1.75, 2, .3, 40), stone, 0, .1, 0), mesh(G.cyl(1.4, 1.5, .16, 40), gold, 0, .3, 0)), main = std(p.c, { rough: .3, rim: .9, emissive: p.c, ei: .12 });
      const surf = portalSurface(1.36, p.c, p.c2); surf.position.set(0, 1.95, 0); g.add(surf, mesh(G.torus(1.5, .2, 64), main, 0, 1.95, 0), mesh(G.torus(1.5, .075, 64), gold, 0, 1.95, .19)); 
      const b = this.badges[k] = badge(k, p); g.add(b); this.portals[k] = { g, surf };
      add(g, p.x, p.z); g.rotation.y = clamp(-p.x * .025, -.42, .42); solids.push({ x: p.x, z: p.z - .5, r: 1.2 });
    }
    // shop stall
    { const p = PLACES.shop, g = group(), wood = std(0xb8683f, { rough: .8 }), red = std(0xff5a5f, { rough: .6, side: 2 }), wh = std(0xfff6e8, { rough: .6, side: 2 });
      g.add(mesh(G.box(3, .9, .9, .12), wood, 0, .5, 0), mesh(G.box(3.3, .16, 1.15, .07), std(0xffd9a0, { rough: .6 }), 0, 1, 0)); for (const x of [-1.45, 1.45]) g.add(mesh(G.cyl(.08, .08, 3), wood, x, 1.5, -.55), mesh(G.cyl(.06, .06, 2.6), wood, x, 1.3, .55));
      for (let i = 0; i < 8; i++) g.add(mesh(new THREE.CylinderGeometry(1.05, 1.05, .45, 10, 1, true, 0, PI / 2), i % 2 ? red : wh, -1.575 + i * .45, 2.2, -.45, { r: [0, 0, PI / 2] }));
      for (let i = 0; i < 8; i++) g.add(mesh(G.sphere(.225, 16), i % 2 ? red : wh, -1.575 + i * .45, 2.2, .6, { s: [1, 1, .4] }));
      ['propeller', 'crown', 'wizard'].forEach((h, i) => { const o = makeHat(h); o.scale.setScalar(.62); o.position.set(-1 + i, 1.14, .1); g.add(o); }); const b = this.badges.shop = badge('shop', p); b.position.y = 4; g.add(b); add(g, p.x, p.z); g.rotation.y = -Math.sign(p.x) * .75; solids.push({ x: p.x, z: p.z, r: 1.6 }); }

    // the big door to the next island, and the open one back to the last
    this.gate = new Door({ ...W.door, locks: W.need }); this.gate.g.position.copy(this.goal0); s.add(this.gate.g); this.need = W.need;
    if (PLACES.back) { const p = PLACES.back, d = this.back = new Door({ ...W.backLook, locks: 0 }); d.open = 1; d.g.scale.setScalar(.72); d.g.position.set(p.x, 0, p.z); s.add(d.g); solids.push(...[-1.5, 0, 1.5].map(x => ({ x: p.x + x, z: p.z - .3, r: 1 }))); }

    const cw = std(0xa8623a, { rough: .7 }), tg = std(0xffc02e, { metal: .7, rough: .25 }); this.chests = W.chests.map(([x, z]) => { const lid = group(mesh(new THREE.CylinderGeometry(.42, .42, 1.2, 20, 1, false, 0, PI), cw, 0, 0, .42, { r: [0, 0, PI / 2] }), mesh(G.box(.14, .3, .1, .03), tg, 0, 0, .86)); lid.position.set(0, .62, -.42); const g = group(mesh(G.box(1.2, .62, .84, .05), cw, 0, .31, 0), mesh(G.box(1.26, .1, .9, .03), tg, 0, .58, 0), lid); add(g, x, z, 1.15); g.rotation.y = -x * .015; solids.push({ x, z, r: .55 }); return { g, lid, x, z, open: 0, t: 0, wood: [...g.children, ...lid.children].filter(o => o.material === cw), gold: Math.random() < GOLDEN }; }); this.cw = cw; this.tg = std(0xffc02e, { metal: .55, rough: .2, env: 1.4, rim: 1, emissive: 0xff9a00, ei: .35 });
    this.trail = [0, 1, 2].map(() => { const m = mesh(G.shape(q => { q.moveTo(-.4, -.2); q.lineTo(0, .2); q.lineTo(.4, -.2); q.lineTo(.4, .1); q.lineTo(0, .5); q.lineTo(-.4, .1); q.lineTo(-.4, -.2); }, .04, .03).rotateX(-PI / 2), glow(0xffd21f, 1.3, { transparent: true }), 0, -50, 0, { cast: false, recv: false }); s.add(m); return m; });
    this.arrow = group(mesh(G.cone(.42, .62), glow(0xffd21f, 1.25), 0, 0, 0, { r: [PI, 0, 0], cast: false }), mesh(G.cyl(.17, .17, .5), glow(0xffd21f, 1.25), 0, .5, 0, { cast: false })); s.add(this.arrow);
    // touch marker, ambient life
    this.marker = mesh(new THREE.RingGeometry(.34, .46, 40).rotateX(-PI / 2), glow(0xfff3c4, 1.4, { transparent: true, depthWrite: false }), 0, -50, 0, { cast: false, recv: false }); s.add(this.marker);
    // coins to find
    this.coins = []; for (const [x, z] of W.coins) { const c = mesh(coinGeo(), coinMat(), x, height(x, z) + .75, z); s.add(c); this.coins.push({ c, y: c.position.y, t: 0 }); }
    // the hidden secret of this island
    { const q = seeded(W.seed), id = 's-' + key; if (!save.stickers.includes(id)) { const p = this.spot(q, V3(), R * .62, R - 4), g = model(id); g.scale.setScalar(.8); s.add(g); this.secret = { id, g, ...p }; } }
    this.quest = new Quest(app, this);
    this.pos = V3(0, 0, 7); this.v = V3(); this.face = 0; this.target = null; this.cam = V3(); this.camAt = V3(); this.near = null; this.mode = 'title'; this.t = 0; this.dp = V3(); this.free = save.party; if (key === 'star' && save.party) wait(0).then(() => { this.disco = new Show(app, this); }); this.sight = LANDMARK[key]?.(this, save.party);
  }
  /** A free place to put something: r0 to r1 away from `c`, off the paths, not next to anything solid. */
  spot(r, c, r0, r1, on = false) { for (let i = 0; ; i++) { const a = r() * TAU, d = r0 + r() * (r1 - r0), x = c.x + cos(a) * d, z = c.z + sin(a) * d, m = i > 400 ? 1 : 2.4; if (i > 900) return { x: 0, z: 9 }; if (!this.inside(x, z) || Math.hypot(x, z) > this.land.edge(Math.atan2(z, x)) - 3.2 || !this.land.clear(x, z) || (!on && this.land.path(x, z) > .3) || this.solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + m * .7) || Object.values(this.places).some(p => Math.hypot(p.x - x, p.z - z) < 4.6) || this.W.chests.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.6)) continue; return { x, z }; } }
  exit() { this.app.mango.mount(false); this.quest.leave(); }
  medals() { for (const [k, b] of Object.entries(this.badges)) { const t = save.medals[k] ?? 0; if (b.userData.t === t || k === 'shop') continue; b.userData.t = t; b.clear(); if (t) b.add(medalSprite(t)); } }
  // keys won here, oldest first; only the first five have a lock
  get won() { return save.keys.filter(k => this.order.includes(k)).slice(0, this.need); }
  get opened() { return save.doors.includes(this.key); }
  enter(from) {
    const { app } = this, m = app.mango; this.scene.add(m.root, app.fx.points); m.root.scale.setScalar(1); this.medals();
    this.mode === 'title' || (this.mode = 'play'); this.ghost = false; this.auto = null; { const p = this.places[from]; if (p) { this.pos.set(p.x - Math.sign(p.x) * .7, 0, p.z + (p === this.places[this.W.goal] ? 5.2 : 3.2)); this.face = 0; } }
    this.v.set(0, 0, 0); this.target = null; this.goal = null; this.guide?.done(); this.near = null; this.snap = true; app.engine.fx.tilt = app.engine.low ? 0 : 1; app.engine.fx.bloom = this.A.bloom;
    this.scene.add(app.dragon.root); app.dragon.p.copy(this.pos).add(V3(1, 2, 0)); const w = this.won, nk = app.newKey; app.newKey = null; this.gate.show(w.filter(k => k !== nk).map(k => this.places[k].c)); this.gate.open = this.opened ? 1 : 0;
    if (from === 'boss' && save.won && !save.party) return app.party(); if (this.key !== 'hub' && !save.seen.includes(this.key)) return app.arrive(); if (nk && w.includes(nk)) this.deliver(nk); else this.check();
  }
  // All keys are in but the door is still shut (an older save): open it now.
  check() { if (this.mode === 'play' && !this.opened && this.won.length >= this.need) this.unlock(); }
  view(d = 1) { const g = this.goal0, pt = this.app.engine.portrait; this.shot = { at: V3(g.x, 3, g.z), from: V3(g.x, pt ? 5 : 4.2, g.z + (pt ? 17 : 11.5) * d) }; }
  // A key flies from its game to the next lock.
  async deliver(k) {
    const { app } = this, p = this.places[k], i = this.won.indexOf(k), a = V3(p.x, 2, p.z + .5), b = this.gate.at(i), g = this.goal0, key = makeKey(p.c), pt = app.engine.portrait; this.mode = 'scene'; app.ui.hud(false); this.view();
    this.pos.set(g.x - (pt ? 1.9 : 3.9), 0, g.z + (pt ? 5.2 : 2.4)); this.face = 2.7; app.dragon.p.copy(this.pos).add(V3(-1.4, 2, 0)); key.position.copy(a); this.scene.add(key); app.ui.say('Here is your key!'); await wait(1); sfx('whoosh');
    await tween(1.7, t => { key.position.copy(a).lerp(b, t).add(V3(0, sin(t * PI) * 2.5, sin(t * PI) * 2)); key.rotation.set(0, t * TAU * 2, 0); key.scale.setScalar(lerp(1.1, .4, t * t)); const q = key.position; for (let n = 0; n < 2; n++) app.fx.emit(q.x, q.y, q.z, { v: .5, color: n ? p.c : 0xffd23f, size: .6, life: .7, k: 2 }); });
    this.scene.remove(key); this.gate.fill(i, p.c); this.gate.shake = .5; sfx('unlock'); app.fx.burst(b.setZ(b.z + .3), 46, { colors: [p.c, p.c2, 0xffd23f], v: 5, size: .45, life: 1.2, kind: 2, k: 2 }); app.mango.play('yay', 1.4); await wait(1.5);
    const left = this.need - i - 1; if (!left) return this.unlock(); app.ui.say(`${left} more ${left > 1 ? 'keys' : 'key'} to go!`, false, ['One more key to go!', 'Two more keys to go!', 'Three more keys to go!', 'Four more keys to go!'][left - 1]); await wait(2.4); this.mode = 'play'; app.ui.hud(true);
  }
  // The last lock is open.
  async unlock() {
    const { app } = this, g = this.goal0, gate = this.gate, fx = app.fx, pt = app.engine.portrait; this.mode = 'scene'; app.ui.hud(false); this.view(); this.target = null; this.pos.set(g.x - (pt ? 1.9 : 3.9), 0, g.z + (pt ? 5.2 : 2.4)); this.face = pt ? 2.8 : 2.2;
    app.ui.say(this.W.open); for (let i = 0; i < 3; i++) { gate.shake = .8; sfx('snap', i * 2); app.shake(.1); fx.burst(gate.at(i), 16, { color: 0xffd23f, v: 3, size: .4, kind: 2, k: 2 }); await wait(.75); } sfx('win'); save.doors.push(this.key); store();
    this.view(.8); const c = V3(g.x, 3, g.z + 1); tween(1.8, t => { gate.open = t; }); fx.burst(c, 90, { colors: [0xb8fff0, 0x18c7c4, 0xc9a0ff], v: 7, vz: 3, size: .6, life: 1.7, kind: 2, k: 2 }); fx.confetti(c.clone().setY(5), 160); app.mango.play('yay', 1.6); if (this.W.prize) { for (let i = 0; i < 20; i++) { app.earn(this.W.prize / 20, null, true); fx.burst(c, 5, { colors: [0xffd23f, 0xffa51f], v: 4, vy: 9, g: -12, size: .45, life: 1.4, k: 1.4 }); await wait(.06); } app.ui.say(`You won ${this.W.prize} coins!`, false, 'You found coins!'); if (this.key === 'glow') { if (!save.owned.includes('glow')) save.owned.push('glow'); save.fur = 'glow'; store(); app.mango.wear(save); await wait(1.6); app.ui.say('Wow! Now you glow!'); app.mango.play('yay', 1.6); } } await wait(2); app.ui.say("Let's go!"); await wait(.6); await this.through();
  }
  // Run into the light and on to the other world.
  async through(k = this.W.goal) {
    const { app } = this, p = this.places[k]; this.mode = 'scene'; app.ui.hud(false); this.target = null; this.ghost = true; if (k === this.W.goal) this.view(.8); else this.shot = { at: V3(p.x, 2, p.z), from: V3(p.x, 4, p.z + (app.engine.portrait ? 13 : 9)) }; this.auto = V3(p.x, 0, p.z + 2.6); await wait(.6); this.auto = V3(p.x, 0, p.z - .2); sfx('whoosh');
    await tween(.8, t => { app.engine.fx.flash = t * t; }); const to = k === 'back' ? ISLES[ISLES.indexOf(this.key) - 1] : this.W.next; if (to === 'boss') app.go('boss'); else app.travel(to, k === 'back'); tween(1, t => { app.engine.fx.flash = 1 - t; });
  }
  // Tapping the door or the treasure.
  knock() {
    if (this.opened) return this.free && this.key === 'star' ? this.app.party() : this.through(); this.gate.shake = .9; sfx('locked'); this.app.ui.say(this.W.knock);
  }
  goTo(k) { const p = this.places[k], d = V3(-Math.sign(p.x) * .7, 0, k === this.W.goal ? 3.6 : 2.9); this.walk(V3(p.x + d.x, 0, p.z + d.z)); this.goal = k; this.dest = this.target?.clone(); this.mk = 1; sfx('tap'); if (this.near === k && this.pos.distanceTo(this.target) < 1.2) { this.goal = null; this.target = null; this.app.open(k); } }
  ground(x, z) { return this.land.height(x, z); }
  inside = (x, z) => Math.hypot(x, z) < this.land.edge(Math.atan2(z, x)) - 2;
  walk(to) { this.route = findPath(this.pos, to, this.solids, this.inside).map(p => V3(p.x, 0, p.z)); this.target = this.route.at(-1) ?? null; }
  pointer(type, ray) {
    if (this.mode !== 'play') return; if (type === 'up') { this.held = false; return; }
    if (type === 'down') { this.held = true; if (this.quest.tap(ray)) { this.held = false; return; } for (const [k, p] of Object.entries(this.places)) if (ray.intersectSphere(new THREE.Sphere(V3(p.x, k === this.W.goal ? 3 : 2.2, p.z), k === this.W.goal ? 3 : 2.2), V3())) { this.held = false; return this.goTo(k); } }
    if (!this.held) return; const y = this.pos.y; if (ray.direction.y > -.04) return; const t = (y - ray.origin.y) / ray.direction.y, q = ray.origin.clone().addScaledVector(ray.direction, Math.min(t, 60)); this.goal = null; const mv = !this.raw || this.raw.distanceToSquared(q) > .12; if (mv || type === 'down') { this.raw = q; this.walk(q); } if (type === 'down') { this.mk = 1; sfx('step'); this.disco?.rocket(q.x + rnd(-2, 2), Math.min(q.z, P0(this) - 9)); }
  }
  update(dt) {
    const { app } = this, m = app.mango, cam = app.engine.camera, P = this.pos, { height, edge } = this.land, PLACES = this.places, R = this.W.R; this.t += dt; const t = this.t;
    let want = V3(); if (this.mode === 'play') { const k = app.keys; want.set((k.ArrowRight || k.d ? 1 : 0) - (k.ArrowLeft || k.a ? 1 : 0), 0, (k.ArrowDown || k.s ? 1 : 0) - (k.ArrowUp || k.w ? 1 : 0)); if (want.lengthSq()) { this.target = null; this.goal = null; } else if (this.target) { const R0 = this.route; while (R0.length > 1 && (Math.hypot(R0[0].x - P.x, R0[0].z - P.z) < .3 || clearLine(P, R0[1], this.solids, this.inside))) R0.shift(); want.copy(R0[0]).sub(P).setY(0); const d = want.length(), last = R0.length === 1; if (last && d < .25) { this.target = null; want.set(0, 0, 0); if (this.goal) { const g = this.goal; this.goal = null; this.v.set(0, 0, 0); app.open(g); } } else want.multiplyScalar((last ? Math.min(1, d / 1.1) : 1) / d); } }
    if (this.auto) { want.copy(this.auto).sub(P).setY(0); if (want.length() < .2) want.set(0, 0, 0); }
    if (want.lengthSq() > 1) want.normalize(); const ride = m.mount(this.mode === 'play' || this.mode === 'shop', t, this.v.length() / 9); this.v.lerp(want.multiplyScalar(ride ? 14 : 10.5), 1 - Math.exp(-9 * dt)); const bx = P.x, bz = P.z; P.addScaledVector(this.v, dt);
    if (!this.ghost) for (const s of this.solids) { const dx = P.x - s.x, dz = P.z - s.z, d = Math.hypot(dx, dz), r = s.r + .5; if (d < r) { P.x = s.x + dx / d * r; P.z = s.z + dz / d * r; } }
    const a = Math.atan2(P.z, P.x), rr = Math.hypot(P.x, P.z), lim = edge(a) - 1.9; if (rr > lim) { P.x *= lim / rr; P.z *= lim / rr; }
    const real = Math.hypot(P.x - bx, P.z - bz) / Math.max(dt, .001); if (this.target && real < .4 && this.v.length() > 3) { this.stuck = (this.stuck || 0) + dt; if (this.stuck > .6) { this.stuck = 0; this.walk(this.target); } } else this.stuck = 0;
    P.y = damp(P.y, height(P.x, P.z) + (this.ghost ? .3 : 0), 18, dt); if (real > .5) this.face = Math.atan2(this.v.x, this.v.z); else if (this.mode === 'play' && this.near === null && !this.target) { /* keep facing */ }
    if (this.mode === 'title') this.face = app.engine.portrait ? .1 : .3;
    let df = this.face - m.root.rotation.y; df = Math.atan2(sin(df), cos(df)); m.root.rotation.y += df * (1 - Math.exp(-11 * dt)); m.root.position.copy(P); m.update(dt, { speed: ride ? 0 : Math.min(real, 8.5) }); trail(m.trail, app.fx, P, dt, this.mode === 'shop' ? 5 : real); U.hero.value.copy(P);
    if (real > 3 && Math.random() < dt * 14) app.fx.emit(P.x, P.y + .1, P.z, { v: .6, vy: .8, color: this.A.step, size: .22, life: .5, k: .8 });
    // nearest place
    let near = null; if (this.mode === 'play') for (const [k, p] of Object.entries(PLACES)) if (Math.hypot(P.x - p.x, P.z - p.z) < (k === this.W.goal ? 4.6 : 3.4)) near = k; if (near !== this.near) { this.near = near; if (near) { const p = PLACES[near]; if (!this.goal) app.ui.cta(near === 'shop' ? 'Open shop' : near === this.W.goal && !this.opened ? null : near === 'door' && this.key === 'star' && this.free ? 'Party again!' : p.label, p.c, () => app.open(near), this.order.includes(near) ? [MEDALS[save.medals[near] ?? 0], medalGoal(near, save.medals[near] ?? 0)] : null); if (!this.goal && (near !== 'door' || this.opened)) speak(p.say); } else if (this.mode === 'play') app.ui.cta(null); }
    const nx0 = this.next; for (const [k, b] of Object.entries(this.badges)) { b.position.y = (k === 'shop' ? 4 : 4.15) + sin(t * 2 + b.id) * .12; const q = this.near === k || (nx0 === k) ? 1.85 : 1.35; b.scale.setScalar(damp(b.scale.x, q, 8, dt)); b.visible = this.mode !== 'title' && this.noBadge !== k; }
    for (const c of this.coins) { if (c.t > 0) { c.t -= dt; c.c.visible = c.t <= 0; continue; } c.c.rotation.y = t * 2.5; c.c.position.y = c.y + sin(t * 2 + c.c.id) * .08; if (Math.hypot(P.x - c.c.position.x, P.z - c.c.position.z) < .95 && this.mode === 'play') { c.t = 90; c.c.visible = false; app.earn(Math.round(5 * boost(save, 'ground')), c.c.position); app.note('coin'); } }
    const nx = this.next = this.opened && (this.W.next === 'boss' ? !save.won : !save.seen.includes(this.W.next)) ? 'door' : this.order.find(k => !save.keys.includes(k)); this.arrow.visible = !!nx && this.mode === 'play' && this.near !== nx && !this.guide && !this.quest.on; if (nx) { const p = PLACES[nx]; this.arrow.position.set(p.x, height(p.x, p.z) + (nx === 'door' ? 7.6 : 5.75) + abs(sin(t * 3.2)) * .5, p.z); this.arrow.rotation.y = t * 1.5; }
    // standing still? arrows on the ground point to the next game
    this.still = this.mode === 'play' && real < .4 && !this.near && this.guide?.step !== 'walk' && this.guide?.step !== 'cheer' ? (this.still || 0) + dt : 0; const lead = this.quest.lead(); if ((nx || lead) && this.still > (lead ? 2.5 : 1) && (this.trailT = (this.trailT || 0) - dt) < 0) { this.trailT = 1; const p = lead ?? PLACES[nx]; this.way = [{ x: P.x, z: P.z }, ...findPath(P, lead ? { x: p.x, z: p.z + 1.4 } : { x: p.x, z: p.z + (nx === 'door' ? 3.6 : 2.9) }, this.solids, this.inside)]; }
    this.trail.forEach((m, i) => { const w = this.way, on = (nx || lead) && this.still > (lead ? 2.5 : 1) && w?.length > 1; m.material.opacity = damp(m.material.opacity, on ? .35 + .65 * Math.max(0, sin(t * 5 - i * .9)) : 0, 8, dt); m.visible = m.material.opacity > .02; if (!on) return; let d = 1.7 + i * .8, k = 1; while (k < w.length - 1 && d > Math.hypot(w[k].x - w[k - 1].x, w[k].z - w[k - 1].z)) d -= Math.hypot(w[k].x - w[k - 1].x, w[k].z - w[k++ - 1].z); const dx = w[k].x - w[k - 1].x, dz = w[k].z - w[k - 1].z, l = Math.hypot(dx, dz) || 1, x = w[k - 1].x + dx / l * d, z = w[k - 1].z + dz / l * d; m.position.set(x, height(x, z) + .5, z); m.rotation.y = Math.atan2(-dx, -dz); });
    for (const c of this.chests) { c.t -= dt; if (this.mode === 'play' && c.t <= 0 && Math.hypot(P.x - c.x, P.z - c.z) < 1.75) { c.t = 180; const q = c.g.position.clone(), n = Math.round(chestCoins(c.gold) * boost(save, 'chest') / 5) * 5; q.y += 1; app.rain(n, q, c.gold); m.play('yay', c.gold ? 2 : 1); sfx(c.gold ? 'win' : 'buy'); app.ui.pop(c.gold ? 'Golden chest!' : '', `+${n}`); app.ui.say(c.gold ? 'Wow! A golden chest!' : 'You found treasure!'); app.note('chest'); c.next = Math.random() < GOLDEN; } if (c.t > 0 && c.t < 170 && c.next !== undefined) { c.gold = c.next; c.next = undefined; } const wm = c.gold ? this.tg : this.cw; if (c.wood[0].material !== wm) for (const o of c.wood) o.material = wm; if (c.gold && c.t <= 0 && Math.random() < dt * 12) app.fx.emit(c.x + rnd(-1, 1), c.g.position.y + rnd(2), c.z + rnd(-.6, .6), { v: .3, vy: 1, color: 0xffe27a, size: .42, life: 1, kind: 2, k: 2 }); c.open = damp(c.open, c.t > 0 ? 1 : 0, 7, dt); c.lid.rotation.x = -c.open * 1.9; if (c.t <= 0 && Math.random() < dt * 2) app.fx.emit(c.x + rnd(-.6, .6), c.g.position.y + 1, c.z, { v: .2, vy: .7, color: 0xffd23f, size: .3, life: 1, kind: 2 }); }
    this.grass.userData.at.set(P.x * .95, P.z - 9);
    // life
    this.gate.update(dt); this.back?.update(dt); this.sight?.(dt, t, app.fx, P); this.disco?.update(dt);
    for (const c of this.clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 100) c.position.x = -100; }
    this.far.forEach((f, i) => { f.position.y += sin(t * .4 + i) * dt * .12; });
    const mo = this.A.motes; if (Math.random() < dt * mo.rate) mo.snow ? app.fx.emit(P.x + rnd(-11, 11), P.y + rnd(6, 9), P.z + rnd(-14, 7), { v: .4, vy: -2.4, vx: .8, color: 0xffffff, size: .19, life: 3.6, drag: .02, k: .95 }) : app.fx.emit(P.x + rnd(-9, 9), P.y + rnd(.3, 3), P.z + rnd(-10, 5), { v: .25, vy: mo.vy, color: mo.colors[rnd(mo.colors.length) | 0], size: mo.size, life: 3, drag: .2, k: 1.3, kind: mo.kind });
    this.mk = Math.max(0, (this.mk || 0) - dt * 1.4); this.marker.scale.setScalar(1 + (1 - this.mk) * .9); this.marker.material.opacity = this.held ? .9 : this.mk; if (this.target) this.marker.position.set(this.target.x, height(this.target.x, this.target.z) + .12, this.target.z); this.marker.visible = this.marker.material.opacity > .02 && Math.hypot(this.marker.position.x, this.marker.position.z) < R + 1;
    app.dragon.update(dt, this.mode === 'title' ? V3(P.x - 1.5, P.y + 1.6, P.z - .3) : V3(P.x - sin(this.face) * 1 + 1.45, P.y + 1.9, P.z - cos(this.face) * 1), real < .5 ? 0 : this.face);
    this.guide?.update(dt); this.quest.update(dt);
    if (this.secret) { const q = this.secret, y = height(q.x, q.z); q.g.position.set(q.x, y + .75 + sin(t * 2) * .1, q.z); q.g.rotation.y = t; if (Math.random() < dt * 3) app.fx.emit(q.x + rnd(-.5, .5), y + rnd(1.4), q.z, { v: .2, vy: .5, color: 0xffffff, size: .3, life: .9, kind: 2, k: 1.6 }); if (this.mode === 'play' && !this.quest.on && Math.hypot(P.x - q.x, P.z - q.z) < 1.5) { this.secret = null; this.scene.remove(q.g); app.fx.burst(V3(q.x, y + 1, q.z), 50, { colors: [0xffffff, 0xffe27a, 0x8fe8ff], v: 5, size: .5, life: 1.2, kind: 2, k: 2 }); m.play('yay', 1.6); this.target = null; app.sticker(q.id, 'You found a secret!'); } }
    // camera
    const pt = app.engine.portrait; let at, from, fov = pt ? 62 : 46;
    if (this.mode === 'title') { at = V3(pt ? 0 : 1.2, pt ? 1.7 : 1.45, 6.2); from = V3(pt ? sin(t * .25) * .5 : -1.1 + sin(t * .25) * .4, pt ? 1.75 : 1.5, pt ? 12.9 : 11.6); fov = pt ? 50 : 40; }
    else if (this.mode === 'scene') { at = this.shot.at; from = this.shot.from; fov = this.shot.fov ?? fov; }
    else if (this.mode === 'shop') { const sx = app.engine.h <= 480 ? 2.3 : 0; const l = m.lift || 0; at = V3(P.x + sx, P.y + (pt ? .1 : sx ? 1.3 : .65) + l * .55, P.z); from = V3(P.x + sx, P.y + 1.9 + l * .6, P.z + (pt ? 8.7 : 7.4) + l * 2.4); fov = 42; }
    else { const cl = this.near ? .8 : 1; at = V3(P.x * .92, P.y + 1.5, P.z - 1.7); from = V3(P.x * .86, P.y + (pt ? 7.4 : 4.9) * cl, P.z + (pt ? 13.4 : 10.6) * cl); }
    const k = this.snap ? 1 : 1 - Math.exp(-(this.mode === 'play' ? 5 : 2.6) * dt); this.cam.lerp(from, k); this.camAt.lerp(at, k); cam.position.copy(this.cam); cam.lookAt(this.camAt); if (abs(cam.fov - fov) > .05) { cam.fov = this.snap ? fov : damp(cam.fov, fov, 3, dt); cam.updateProjectionMatrix(); } this.snap = false; this.sun.follow(V3(P.x * .7, 0, P.z - 4));
  }
}
let bm; export function bubbleMat() { return bm ??= shader('p+=n*.02*sin(uTime*2.+p.y*5.+float(p.x)*4.);', `void main(){ float f=clamp(1.-abs(dot(normalize(vN),normalize(vV))),0.,1.); vec3 ir=.5+.5*cos(6.283*(f*1.4+vN.y*.35+uTime*.05+vec3(0.,.33,.67))); float s=pow(max(dot(reflect(-vV,vN),normalize(vec3(-.5,.8,.6))),0.),70.); float s2=pow(max(dot(reflect(-vV,vN),normalize(vec3(.6,-.7,.5))),0.),30.)*.4; vec3 c=mix(vec3(.55,.9,1.),ir,.55)*pow(f,2.2)*1.15+vec3(s*2.2+s2); gl_FragColor=vec4(c+vec3(.75,.93,1.)*.03,.04+f*.3+s); }`, {}, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); }
