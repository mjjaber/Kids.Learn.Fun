// Mango (shell-fur hero), hats, and the baby dragon.
import { THREE, V3, C, U, uni, std, glow, mesh, group, G, shader, damp, lerp, clamp, sin, cos, abs, PI, TAU, rnd, smooth, mergeGeometries } from './kit.js';

export const PETS = { teal: 0x19c9b2, ruby: 0xf0304f, violet: 0x8b4dff, golden: 0xffb81f, star: 0xff8ae0, mint: 0x6dffb0, ice: 0x9fe4ff, candy: 0xff7ac0, lava: 0xff5a1a, shadow: 0x4a3a8a, rainbow: 0xffffff };
const SHINE = { star: 0xc040ff, lava: 0xff3a00, shadow: 0x5a20c0, ice: 0x2a80ff, rainbow: 0xff40a0 };
export const FURS = {
  mango: { root: 0xf56a10, tip: 0xffb330, belly: 0xffe6b0, skin: 0xd8480f },
  berry: { root: 0xc2185b, tip: 0xff7ab8, belly: 0xffe0ee, skin: 0xb0164f },
  ocean: { root: 0x0a5fc4, tip: 0x3fd8ff, belly: 0xd9fbff, skin: 0x0a57b0 },
  snow: { root: 0xa9c4e6, tip: 0xffffff, belly: 0xffffff, skin: 0x7f9cc4 },
  rainbow: { root: 0xffffff, tip: 0xffffff, belly: 0xffffff, skin: 0xd8480f, rainbow: 1 },
  galaxy: { root: 0x1a1250, tip: 0x7a4dff, belly: 0xb8c8ff, skin: 0x2a1a80, rainbow: 2 },
  gold: { root: 0xd98200, tip: 0xffe27a, belly: 0xfff6cf, skin: 0xc87800, rainbow: 3 },
  magma: { root: 0xc01a08, tip: 0xffa01f, belly: 0xffe08a, skin: 0x5a1a10, rainbow: 2.2, boost: 1.5 },
  neon: { root: 0x5a10c0, tip: 0x3dff9a, belly: 0xff8af0, skin: 0x3a0a90, rainbow: 0, boost: 1.9 },
  glow: { root: 0x0a3f9c, tip: 0x4dffd8, belly: 0xd8fff4, skin: 0x0a3f9c, boost: 1.7 },
};
const fur = { root: uni(C(0)), tip: uni(C(0)), belly: uni(C(0)), rainbow: uni(0), sway: uni(V3()), len: uni(.17) };
function furMat(dens) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff }); m.alphaToCoverage = true;
  const uDens = uni(dens);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { fRoot: fur.root, fTip: fur.tip, fBelly: fur.belly, fRain: fur.rainbow, fSway: fur.sway, fLen: fur.len, fDens: uDens, uTime: U.time });
    s.vertexShader = `attribute float aShell; attribute vec3 aDir; attribute vec2 aFur; uniform vec3 fSway; uniform float fLen; varying float vS; varying vec3 vD; varying vec2 vF;\n` + s.vertexShader
      .replace('#include <begin_vertex>', `vS=aShell; vD=aDir; vF=aFur; float L=fLen*aFur.x; vec3 transformed=position+normal*L*aShell+(fSway+vec3(0.,-.45,0.))*L*aShell*aShell;`);
    s.fragmentShader = `uniform vec3 fRoot,fTip,fBelly; uniform float fRain,fDens,uTime; varying float vS; varying vec3 vD; varying vec2 vF;
      float fh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }\n` + s.fragmentShader
      .replace('#include <color_fragment>', `
        vec3 d=normalize(vD), a=abs(d); vec2 q=a.x>a.y&&a.x>a.z?d.yz/a.x:(a.y>a.z?d.xz/a.y+7.:d.xy/a.z+13.);
        q*=fDens; vec2 id=floor(q), f=fract(q)-.5; float h=fh(id), h1=fh(id+3.7);
        f-=(vec2(h1,fh(id+9.1))-.5)*.45; float hi=.45+.55*h; float w=.62*(1.-vS/hi);
        float al=1.; if(vS>.001){ if(vS>hi) discard; float aa=max(fwidth(q.x)+fwidth(q.y),.001)*.5; al=mix(1.-smoothstep(w-aa,w+aa,length(f)),min(2.6*w*w,1.),smoothstep(.25,.8,aa)); if(al<.05) discard; }
        vec3 tip=mix(fTip,fBelly,vF.y), root=mix(fRoot,fBelly*.9,vF.y);
        if(fRain>1.5){ float tw=step(fRain>2.5?.8:.9,h)*pow(.5+.5*sin(uTime*3.+h1*40.),4.); tip+=(fRain>2.5?vec3(1.6,1.2,.4):vec3(1.6,1.8,2.4))*tw; tip=mix(tip,fRain>2.5?tip:vec3(.95,.25,.75),smoothstep(-.2,.9,sin(d.y*4.+d.x*3.))*.35*step(fRain,2.5)); } else if(fRain>.5){ vec3 r=.5+.5*cos(6.283*(d.y*.45+d.x*.12-uTime*.12+vec3(0.,.33,.67))); r=pow(r,vec3(1.6)); tip=mix(r*1.25+.05,vec3(1.),vF.y*.8); root=mix(r*.55,vec3(.7),vF.y*.8); }
        vec3 fc=mix(root,tip,smoothstep(0.,.85,vS))*(.66+.5*smoothstep(0.,.6,vS))*(.86+.28*h1);
        diffuseColor=vec4(fc,al);`)
      .replace('#include <opaque_fragment>', `outgoingLight+=fc*.34; outgoingLight+=tip*pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.2)*vS*.3;\n#include <opaque_fragment>`);
  };
  return m;
}
let SHELLS = 22;
/** Turn a shape function dir->{p, len, belly} into fur layers. */
function furPart(shape, dens, seg = 40) {
  const g = new THREE.SphereGeometry(1, seg, seg * .75 | 0), p = g.attributes.position, dir = p.clone(), info = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const d = V3().fromBufferAttribute(p, i), s = shape(d.clone()); p.setXYZ(i, s.p.x, s.p.y, s.p.z); info[i * 2] = s.len ?? 1; info[i * 2 + 1] = s.belly ?? 0; }
  g.computeVertexNormals();
  // close the sphere seam so fur has no visible parting
  const n = g.attributes.normal, row = seg + 1; for (let i = 0; i < p.count; i += row) { const a = V3().fromBufferAttribute(n, i).add(V3().fromBufferAttribute(n, i + seg)).normalize(); n.setXYZ(i, a.x, a.y, a.z); n.setXYZ(i + seg, a.x, a.y, a.z); }
  const ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.instanceCount = SHELLS;
  ig.setAttribute('position', p); ig.setAttribute('normal', n); ig.setAttribute('aDir', dir); ig.setAttribute('aFur', new THREE.BufferAttribute(info, 2));
  ig.setAttribute('aShell', new THREE.InstancedBufferAttribute(Float32Array.from({ length: SHELLS }, (_, i) => i / (SHELLS - 1)), 1));
  const m = new THREE.Mesh(ig, furMat(dens)); m.receiveShadow = false; m.castShadow = false; m.frustumCulled = false;
  const cast = new THREE.Mesh(g, castMat); cast.castShadow = true; m.add(cast);
  return m;
}
const castMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

export function makeHat(id) {
  const g = group();
  if (id === 'propeller') {
    const cols = [0xff4d6d, 0xffd23f, 0x2ec4ff, 0x3ddc84];
    for (let i = 0; i < 8; i++) g.add(mesh(new THREE.SphereGeometry(.5, 6, 14, i * PI / 4, PI / 4, 0, PI / 2), std(cols[i % 4], { rough: .6 }), 0, 0, 0, { s: [1, .8, 1] }));
    g.add(mesh(G.torus(.5, .05), std(0x1f3a8a), 0, .01, 0, { r: [PI / 2, 0, 0] }), mesh(G.cyl(.03, .03, .22), std(0xdddddd, { metal: .8 }), 0, .48, 0));
    const p = group(mesh(G.cap(.07, .5), std(0xff4d6d), .28, 0, 0, { r: [.4, 0, PI / 2], s: [1, 1, .4] }), mesh(G.cap(.07, .5), std(0x2ec4ff), -.28, 0, 0, { r: [-.4, 0, PI / 2], s: [1, 1, .4] }), mesh(G.sphere(.075), std(0xffd23f)));
    p.position.y = .6; g.add(p); g.userData.tick = (t, v) => { p.rotation.y = t * (6 + v * 20); };
  } else if (id === 'wizard') {
    const m = std(0x4a2bd6, { rough: .7, rim: .8, rimColor: 0x9ad0ff }); g.add(mesh(G.cyl(.86, .86, .05, 40), m), mesh(G.torus(.86, .035), m, 0, 0, 0, { r: [PI / 2, 0, 0] }));
    const c = new THREE.CylinderGeometry(.02, .5, 1.25, 28, 14).translate(0, .62, 0), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + y * y * .22); p.setZ(i, p.getZ(i) - y * y * .12); } c.computeVertexNormals();
    g.add(mesh(c, m), mesh(G.torus(.49, .06), std(0xffc83d, { metal: .5, rough: .3 }), 0, .08, 0, { r: [PI / 2, 0, 0] }));
    for (const [a, y, s] of [[.1, .4, .11], [1.5, .55, .08], [-1.1, .3, .09], [2.8, .38, .1], [.5, .78, .07]]) { const r = .5 * (1 - y / 1.25) + .035; g.add(mesh(G.star(s, .02, s * .5, 5, .01), glow(0xffd23f, 1.7), sin(a) * r + y * y * .22, y, cos(a) * r - y * y * .12, { r: [0, a, 0], cast: false })); }
  } else if (id === 'crown') {
    const m = std(0xffb81f, { metal: .85, rough: .2, emissive: 0xff8000, ei: .25, env: 1.4 });
    g.add(mesh(new THREE.CylinderGeometry(.5, .44, .26, 36, 1, true), Object.assign(m.clone(), { side: THREE.DoubleSide, onBeforeCompile: m.onBeforeCompile }), 0, .12, 0), mesh(G.torus(.44, .05), m, 0, 0, 0, { r: [PI / 2, 0, 0] }));
    const gem = [0xff2d6f, 0x22d3ff, 0x4dff9a]; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, s = sin(a), c = cos(a); g.add(mesh(G.cone(.14, .34), m, s * .5, .38, c * .5, { r: [c * .1, 0, -s * .1] }), mesh(G.sphere(.07, 12), m, s * .52, .57, c * .52), mesh(G.sphere(.065, 12), std(gem[i % 3], { rough: .08, emissive: gem[i % 3], ei: .7 }), s * .49, .13, c * .49)); }
  } else if (id === 'flowers') {
    const col = [0xff5d8f, 0xffffff, 0xffc83d, 0x9a7bff]; g.add(mesh(G.torus(.56, .07), std(0x35a85a), 0, -.08, 0, { r: [PI / 2, 0, 0] })); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, f = group(mesh(G.sphere(.07, 12), std(0xffb81f), 0, 0, .05)), m = std(col[i % 4], { rough: .6 }); for (let k = 0; k < 5; k++) f.add(mesh(G.sphere(.09, 10), m, cos(k / 5 * TAU) * .1, sin(k / 5 * TAU) * .1, 0, { s: [1, 1, .4] })); f.position.set(sin(a) * .62, -.04, cos(a) * .62); f.rotation.set(-.3, a, 0, 'YXZ'); g.add(f); }
  } else if (id === 'phones') {
    const b = std(0xff3d6e, { rough: .3, rim: .6 }), k = std(0x22284a, { rough: .5 }); g.add(mesh(G.torus(.86, .08, 40, PI), b, 0, -.62, 0)); for (const s of [-1, 1]) g.add(mesh(G.cyl(.3, .3, .2), b, s * .9, -.68, 0, { r: [0, 0, PI / 2] }), mesh(G.torus(.23, .09), k, s * .8, -.68, 0, { r: [0, PI / 2, 0] }), mesh(G.sphere(.1, 14), glow(0x5ff2ff, 1.8), s * 1.0, -.68, 0, { s: [.4, 1, 1] }));
  } else if (id === 'unicorn') {
    const c = [0xff5d8f, 0xffc83d, 0x3ddc84, 0x2aa9ff, 0x9a5cff], h = group(mesh(G.cone(.2, 1.1), std(0xfff3d0, { metal: .35, rough: .2, rim: 1 }), 0, .5, 0)); for (let i = 0; i < 6; i++) h.add(mesh(G.torus(.185 - i * .028, .022, 24), std(0xffb81f, { metal: .8, rough: .2 }), 0, .1 + i * .15, 0, { r: [PI / 2 + .3, 0, 0] })); h.position.set(0, -.02, .3); h.rotation.x = .35; g.add(h); for (let i = 0; i < 9; i++) g.add(mesh(G.sphere(.2, 16), std(c[i % 5], { rough: .6 }), (i % 2 ? .1 : -.1), .02 - (i * i) * .012, .08 - i * .115, { s: [1, .9, 1] }));
  } else if (id === 'champ') {
    const m = std(0xffc62e, { metal: .8, rough: .18, emissive: 0xff9000, ei: .35, env: 1.5, rim: 1 }), s = mesh(G.star(.34, .1, .16, 5, .04), glow(0xfff0a0, 1.6), 0, .86, 0); g.add(mesh(G.cyl(.56, .48, .3, 36), m, 0, .12, 0), mesh(G.torus(.5, .06), std(0xff3d7a, { rough: .5 }), 0, -.02, 0, { r: [PI / 2, 0, 0] }), s); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = [0xff4f9a, 0x2ad8ff, 0x5dff9a, 0xffe27a][i % 4]; g.add(mesh(G.cone(.13, .46), m, sin(a) * .5, .46, cos(a) * .5), mesh(G.sphere(.085, 12), glow(c, 1.7), sin(a) * .5, .72, cos(a) * .5, { cast: false }), mesh(G.sphere(.06, 10), glow(c, 1.4), sin(a + .39) * .55, .14, cos(a + .39) * .55, { cast: false })); } g.userData.tick = t => { s.rotation.y = t * 2; };
  } else if (id === 'halo') {
    const h = mesh(G.torus(.46, .07, 44), glow(0xffe88a, 1.7), 0, .5, 0, { r: [PI / 2 - .15, 0, 0], cast: false }); g.add(h); g.userData.tick = t => { h.position.y = .5 + sin(t * 2.2) * .06; };
  } else if (id === 'storm') {
    const m = std(0x3a4a9a, { metal: .7, rough: .2, env: 1.4, rim: 1.2, rimColor: 0x8fe0ff }), b = glow(0xfff07a, 1.9), l = []; g.add(mesh(G.cyl(.52, .46, .28, 36), m, 0, .12, 0)); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, s = mesh(G.shape(q => { q.moveTo(.06, .42); q.lineTo(-.14, .02); q.lineTo(0, .02); q.lineTo(-.06, -.36); q.lineTo(.16, .1); q.lineTo(.02, .1); q.closePath(); }, .04, .015), b, sin(a) * .5, .52, cos(a) * .5, { r: [0, a, 0], s: 1.05, cast: false }); l.push(s); g.add(s); } g.userData.tick = t => { l.forEach((s, i) => s.scale.setScalar(1 + .22 * Math.max(0, sin(t * 4 + i * 2.1)))); };
  } else if (id === 'pirate') {
    const b = std(0x1f2238, { rough: .6, rim: .7 }), y = std(0xffc62e, { metal: .5, rough: .3 }), w = std(0xffffff, { rough: .5 }), side = z => mesh(G.shape(q => { q.moveTo(-.95, .05); q.quadraticCurveTo(-.55, .12, -.42, .62); q.quadraticCurveTo(0, .86, .42, .62); q.quadraticCurveTo(.55, .12, .95, .05); q.quadraticCurveTo(0, -.22, -.95, .05); }, .06, .04), b, 0, .34, z, { r: [z > 0 ? -.22 : .22, 0, 0] }); g.add(side(.34), side(-.3), mesh(G.sphere(.52, 24), b, 0, .06, 0, { s: [1, .8, .9] }), mesh(G.sphere(.17, 16), w, 0, .42, .46, { s: [1, .95, .4] }), mesh(G.box(.17, .1, .08, .03), w, 0, .27, .5)); for (const s of [-1, 1]) g.add(mesh(G.sphere(.045, 8), b, s * .06, .43, .54), mesh(G.cap(.03, .42), w, 0, .22, .47, { r: [0, 0, s * 1.1] }), mesh(G.sphere(.07, 10), y, s * .93, .32, .1));
  } else if (id === 'dino') {
    const o = std(0x52c878, { rough: .6, rim: .8 }), d = std(0xff9a3a, { rough: .5 }), w = std(0xffffff, { rough: .3 }), e = std(0x14102a, { rough: .05 }); g.add(mesh(G.sphere(.66, 28), o, 0, -.02, -.06, { s: [1.1, .85, 1.05] }), mesh(G.sphere(.3, 20), o, 0, .08, .55, { s: [1.5, .6, 1] })); for (let i = 0; i < 5; i++) g.add(mesh(G.cone(.14, .36, 8), d, 0, .62 - i * i * .05, .2 - i * .24, { r: [-.3 - i * .25, 0, 0] })); for (const s of [-1, 1]) g.add(mesh(G.sphere(.17, 16), w, s * .32, .46, .3), mesh(G.sphere(.09, 12), e, s * .32, .48, .43)); for (let i = 0; i < 6; i++) g.add(mesh(G.cone(.05, .14, 6), w, (i - 2.5) * .14, -.06, .78 - abs(i - 2.5) * .04, { r: [PI, 0, 0] }));
  } else if (id === 'space') {
    const glass = shader('', `void main(){ float f=pow(1.-abs(dot(vN,vV)),2.5); float s=pow(max(dot(reflect(-vV,vN),normalize(vec3(-.5,.8,.6))),0.),60.); vec3 c=mix(vec3(.25,.75,1.),vec3(1.,.8,.95),vN.y*.5+.5)*f*1.3+s*2.5; gl_FragColor=vec4(c,f*.5+s); }`, {}, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const b = mesh(G.sphere(1.12, 40), glass, 0, -.62, 0, { cast: false, recv: false }); b.renderOrder = 5;
    g.add(b, mesh(G.torus(.84, .1), std(0xf2f6ff, { rough: .3 }), 0, -1.38, 0, { r: [PI / 2, 0, 0] }), mesh(G.cyl(.02, .02, .4), std(0xffffff), .3, .6, 0, { r: [0, 0, -.2] }), mesh(G.sphere(.08), glow(0xff3d5a, 3), .35, .82, 0));
  }
  return g;
}

/** Wings for Mango's back. They flap on their own. */
export function makeWings(id) {
  const g = group(), both = (geo, m, x, y, z) => [-1, 1].map(s => { const h = group(mesh(geo, m, 0, 0, 0, { cast: false })); h.scale.x = s; h.position.set(s * x, y, z); g.add(h); return h; }), sheet = (draw, dx = 0) => G.shape(draw, .03, .02).translate(dx, 0, 0); let w = [], k = 1;
  if (id === 'bee') { w = both(sheet(q => { q.moveTo(0, 0); q.bezierCurveTo(.3, .9, 1.1, .8, .95, .2); q.bezierCurveTo(.8, -.3, .3, -.2, 0, 0); }, .5), std(0xe0f6ff, { rough: .1, alpha: .7, rim: 1.2, side: 2 }), .2, 1.15, -.72); k = 5; }
  if (id === 'butterfly') { w = both(sheet(q => { q.moveTo(0, 0); q.bezierCurveTo(.2, 1.3, 1.5, 1.4, 1.35, .5); q.bezierCurveTo(1.3, .1, .8, 0, .5, -.05); q.bezierCurveTo(1.2, -.3, 1, -1.1, .5, -.95); q.bezierCurveTo(.2, -.8, .1, -.4, 0, 0); }, .65), std(0xff7a2f, { rough: .4, rim: .8, emissive: 0xff4f9a, ei: .35, side: 2 }), .15, 1.1, -.75); w.forEach(h => { for (const [x, y, r, c] of [[.95, .55, .2, 0xffe27a], [.6, .75, .13, 0xffffff], [.6, -.45, .16, 0x5ad8ff]]) h.add(mesh(new THREE.CircleGeometry(r, 20), glow(c, 1.1, { side: 2 }), x, y, .06, { cast: false }), mesh(new THREE.CircleGeometry(r, 20), glow(c, 1.1, { side: 2 }), x, y, -.06, { cast: false })); }); k = 1.6; }
  if (id === 'angel' || id === 'stars') { const st = id === 'stars', m = std(st ? 0x7a5cff : 0xffffff, { rough: .5, rim: 1, emissive: st ? 0x5a30ff : 0xfff0c0, ei: st ? .7 : .2 }), f = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) { const a = 1 - i * .3 - r * .1, l = (1.15 - r * .3) * (1 - i * .07); f.push(new THREE.SphereGeometry(1, 12, 8).scale(l / 2, .13, .05).translate(l / 2, 0, r * .05).rotateZ(a).translate(.08 * i, -.06 * i, 0)); } w = both(mergeGeometries(f), m, .18, 1.2, -.75); if (st) w.forEach(h => { for (const [x, y, s] of [[.8, .75, .16], [1.05, .3, .13], [.85, -.1, .11], [.45, .5, .1]]) h.add(mesh(G.star(s, .03, s * .5, 5, .01), glow(0xffe27a, 1.8), x, y, .14, { cast: false }), mesh(G.star(s, .03, s * .5, 5, .01), glow(0xffe27a, 1.8), x, y, -.08, { cast: false })); }); k = 1.3; }
  if (id === 'dragon') { const m = std(0xb01a3a, { rough: .4, rim: 1.1, rimColor: 0xffb060, side: 2 }), b = std(0x3a1024, { rough: .5 }); w = both(sheet(q => { q.moveTo(0, 0); q.quadraticCurveTo(.5, 1.25, 1.75, 1.15); q.quadraticCurveTo(1.45, .75, 1.6, .25); q.quadraticCurveTo(1.15, .45, 1.05, -.2); q.quadraticCurveTo(.7, .15, .45, -.4); q.quadraticCurveTo(.3, -.05, 0, 0); }, .85), m, .16, 1.15, -.75); w.forEach(h => { for (const [a, l] of [[.6, 2], [.13, 1.5], [-.25, 1]]) h.add(mesh(G.cap(.045, l), b, cos(a) * l * .47, sin(a) * l * .47 + .05, 0, { r: [0, 0, a - PI / 2], cast: false })); h.add(mesh(G.cone(.09, .3, 10), b, 1.7, 1.25, 0, { r: [0, 0, -.4], cast: false })); }); k = 1.2; }
  g.userData.tick = (t, v) => w.forEach((h, i) => { h.rotation.y = (i ? -1 : 1) * (.35 + sin(t * (id === 'bee' ? 26 : 3.2 * k + v * 7)) * (id === 'bee' ? .35 : .42)); }); return g;
}
/** Something to ride on: `y` is how high Mango stands. */
export function makeRide(id) {
  const g = group(); let y = 0;
  if (id === 'board') { y = .55; g.add(mesh(G.box(1.1, .14, 2.3, .07), std(0x22c0e8, { rough: .2, rim: 1 }), 0, .42, 0), mesh(G.box(.5, .04, 1.9, .02), std(0xffd23f, { rough: .3 }), 0, .5, 0)); for (const z of [-.75, .75]) g.add(mesh(G.cyl(.34, .24, .14, 24), glow(0x7df4ff, 1.8), 0, .28, z, { cast: false })); }
  if (id === 'cloud') { y = .8; const m = std(0xffffff, { rough: 1, rim: .8, rimColor: 0xffc0e0 }); for (const [x, z, r] of [[0, 0, .8], [.75, .1, .55], [-.75, .1, .58], [.35, .5, .5], [-.4, .5, .5], [.4, -.5, .52], [-.4, -.5, .5]]) g.add(mesh(G.sphere(r, 20), m, x, .4, z, { s: [1, .62, 1] })); }
  if (id === 'ufo') { y = .85; g.add(mesh(G.sphere(1.25, 34), std(0xb8c4e0, { metal: .6, rough: .2, env: 1.3, rim: 1 }), 0, .55, 0, { s: [1, .26, 1] }), mesh(G.torus(1.2, .09, 40), std(0xff4f9a, { rough: .3 }), 0, .55, 0, { r: [PI / 2, 0, 0] })); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.add(mesh(G.sphere(.1, 10), glow([0x7dffd0, 0xffe27a, 0xff7ad8][i % 3], 1.8), cos(a) * .98, .74, sin(a) * .98, { cast: false })); } g.add(mesh(G.cone(.8, .5, 26), glow(0x7df4ff, .9, { transparent: true, opacity: .35, depthWrite: false }), 0, .2, 0, { cast: false })); }
  let wings; if (id === 'bigdragon') { y = 1.35; const o = std(0x2fb86a, { rough: .4, rim: 1, rimColor: 0xe0ffb0 }), b = std(0xfff0b0, { rough: .5 }), h = std(0xffa62b, { rough: .35 }), e = std(0x14102a, { rough: .05 }), w = std(0xffffff, { rough: .1 }); g.add(mesh(G.sphere(.85, 28), o, 0, .72, 0, { s: [1, .8, 1.5] }), mesh(G.sphere(.76, 24), b, 0, .6, .08, { s: [.95, .74, 1.45] }), mesh(G.cyl(.3, .42, 1, 18), o, 0, 1.2, 1.25, { r: [.5, 0, 0] }), mesh(G.sphere(.5, 26), o, 0, 1.8, 1.65, { s: [1, .9, 1.1] }), mesh(G.sphere(.33, 20), o, 0, 1.68, 2.1, { s: [1.1, .7, 1] }), mesh(G.cone(.36, 1.7, 16), o, 0, .75, -1.8, { r: [-1.75, 0, 0] }), mesh(G.star(.3, .08, .16, 4, .05), h, 0, .9, -2.6)); for (const s of [-1, 1]) { g.add(mesh(G.sphere(.17, 16), w, s * .26, 2, 1.98), mesh(G.sphere(.1, 12), e, s * .25, 2, 2.11), mesh(G.cone(.1, .5, 12), h, s * .28, 2.35, 1.45, { r: [-.5, 0, -s * .25] })); for (const z of [.7, -.7]) g.add(mesh(G.sphere(.27, 16), o, s * .62, .18, z, { s: [1, .7, 1.3] })); } const f = makeWings('dragon'); f.scale.setScalar(1.25); f.position.set(0, -.35, 1); f.traverse(q => { if (q.isMesh && q.material.side === 2) q.material = h; }); g.add(f); wings = f.userData.tick; }
  g.userData.y = y; g.userData.tick = (t, v) => { wings?.(t, v); if (id === 'ufo') g.children[0].rotation.y = t; }; return g;
}
/** Sparks behind Mango while running. */
export function trail(id, fx, p, dt, v) {
  if (id === 'notrail' || v < 2) return; const n = 34 * dt; if (Math.random() > n) return; const e = (o, y = .3) => fx.emit(p.x + rnd(-.3, .3), p.y + y + rnd(-.1, .3), p.z + rnd(-.3, .3), o), hue = [0xff4f5e, 0xff9a2f, 0xffe04a, 0x4be08a, 0x3fb8ff, 0xa86bff];
  if (id === 'bubbles') e({ v: .4, vy: 1.4, color: 0x9fe8ff, size: .4, life: 1.2, k: 1.2 }); if (id === 'hearts') e({ v: .5, vy: 1.6, color: rnd() < .5 ? 0xff5fa0 : 0xffb0d0, size: .5, life: 1, k: 1.6, kind: 2 }); if (id === 'fire') { e({ v: .4, vy: 2, color: 0xff5a1a, size: .75, life: .6 }); e({ v: .3, vy: 1.4, color: 0xffc83a, size: .5, life: .5 }); }
  if (id === 'rainbowt') hue.forEach((c, i) => fx.emit(p.x + (i - 2.5) * .16, p.y + .3 + i * .16, p.z, { v: .05, color: c, size: .42, life: .9, drag: 3, k: 1.7 })); if (id === 'lightning') { let x = p.x + rnd(-.5, .5), y = p.y + 1.6; for (let i = 0; i < 9; i++) { fx.emit(x, y, p.z, { v: .05, color: i % 2 ? 0xffffff : 0x7dd8ff, size: .42, life: .28, k: 2.4 }); x += rnd(-.3, .3); y -= .2; } }
  if (id === 'snowt') e({ v: .6, vy: 1, g: -1, color: 0xffffff, size: .32, life: 1.3, k: 1.1 }, .6); if (id === 'magic') e({ v: .8, vy: .8, color: hue[rnd(6) | 0], size: .55, life: 1.1, kind: 2, k: 2 }, .6);
}

export class Mango {
  constructor({ low, phone } = {}) {
    SHELLS = low ? 14 : phone ? 18 : 22;
    const o = this.root = group(), b = this.body = group(); o.add(b);
    this.skin = std(0xd8480f, { rough: .7 });
    const face = d => smooth(.62, .92, d.dot(V3(0, .22, 1).normalize()));
    const bodyP = d => { const w = .76 * (1 + .1 * -d.y - .05 * d.y * d.y); return V3(d.x * w, .98 + d.y * .84, d.z * w * .95); };
    b.add(furPart(d => ({ p: bodyP(d), len: lerp(1, .4, face(d)) * (d.y > .75 ? 1.25 : 1), belly: smooth(.72, .9, d.clone().multiply(V3(1.05, .8, 1)).normalize().dot(V3(0, -.35, 1).normalize())) }), 34, 48));
    const ears = this.ears = [-1, 1].map(s => { const e = furPart(d => ({ p: V3(d.x * .2, d.y * .27 + .16, d.z * .12), len: .65, belly: smooth(.55, .85, d.z) }), 11, 20); const h = group(e); h.position.set(s * .5, 1.6, .02); h.rotation.z = -s * .55; b.add(h); return h; });
    this.arms = [-1, 1].map(s => { const e = furPart(d => ({ p: V3(d.x * .15, d.y * .3 - .22, d.z * .15), len: .6 }), 12, 20); const h = group(e, mesh(G.sphere(.135, 18), this.skin, 0, -.5, 0)); h.position.set(s * .7, 1.12, .06); h.rotation.z = s * .45; b.add(h); return h; });
    this.feet = [-1, 1].map(s => { const h = group(mesh(G.sphere(.24, 22), this.skin, 0, 0, .08, { s: [1, .68, 1.35] })); for (let i = -1; i < 2; i++) h.add(mesh(G.sphere(.085, 12), std(0xffe6b0), i * .13, -.02, .36 - abs(i) * .04)); h.position.set(s * .33, .15, .06); o.add(h); return h; });
    const tail = this.tail = group(furPart(d => ({ p: V3(d.x * .17, d.y * .17 + .1, d.z * .17 - .12), len: .9 }), 11, 20)); tail.position.set(0, .55, -.72); b.add(tail);
    // face
    const white = std(0xffffff, { rough: .12, rim: .15, env: .6 }), black = std(0x1a0f1f, { rough: .06, rim: .5, env: 1.2 }), hi = glow(0xffffff, 1.6);
    this.eyes = [-1, 1].map(s => {
      const pupil = group(mesh(G.sphere(.175, 24), black, 0, 0, 0, { s: [1, 1.08, .5], cast: false }), mesh(G.torus(.125, .02, 28), glow(0x7a3bff, 1.1), 0, 0, .075, { s: [1, 1.08, .6], cast: false }), mesh(G.sphere(.052, 12), hi, -.055, .075, .085, { cast: false, s: [1, 1, .5] }), mesh(G.sphere(.026, 10), hi, .06, -.06, .09, { cast: false, s: [1, 1, .5] }));
      pupil.position.set(-s * .025, 0, .155);
      const e = group(mesh(G.sphere(.265, 28), white, 0, 0, 0, { s: [1, 1.1, .72], cast: false }), pupil); e.userData.p = pupil; e.position.set(s * .275, 1.27, .64); e.rotation.set(-.12, s * .28, 0); b.add(e); return e;
    });
    this.mouth = group(mesh(G.shape(s => { s.moveTo(-.2, 0); s.quadraticCurveTo(0, .035, .2, 0); s.quadraticCurveTo(.17, -.24, 0, -.24); s.quadraticCurveTo(-.17, -.24, -.2, 0); }, .02, .015), std(0x5a0f22, { rough: .5, rim: 0 }), 0, 0, 0, { cast: false }), mesh(G.sphere(.1, 16), std(0xff6b7f, { rough: .4, rim: 0 }), 0, -.075, .012, { s: [1, .5, .22], cast: false }), mesh(G.box(.15, .06, .03, .014), white, 0, .085, .022, { cast: false }));
    this.mouth.position.set(0, .87, .84); this.mouth.rotation.x = -.02; b.add(this.mouth);
    const cheek = std(0xff5d73, { rough: .9, alpha: .75, rim: 0 }); for (const s of [-1, 1]) b.add(mesh(G.sphere(.09, 14), cheek, s * .46, .98, .665, { s: [1, .65, .4], r: [0, s * .6, 0], cast: false }));
    this.nose = mesh(G.sphere(.07, 16), black, 0, 1.06, .875, { s: [1.25, .85, .8], cast: false }); b.add(this.nose);
    this.hatSpot = group(); this.hatSpot.position.set(0, 1.78, 0); b.add(this.hatSpot);
    this.t = 0; this.blink = 2; this.vel = V3(); this.prev = V3(); this.pose = 'idle'; this.poseT = 0; this.look = V3(); this.squash = 0; this.sv = 0; this.phase = 0; this.sway = V3(); this.energy = 0;
    this.wear({ hat: 'none', fur: 'mango' });
  }
  wear({ hat, fur: f, wings, trail: tr, ride }) {
    if (wings !== undefined && wings !== this.wings) { this.wings = wings; if (this.wingObj) this.body.remove(this.wingObj); this.wingObj = makeWings(wings); this.body.add(this.wingObj); }
    if (tr !== undefined) this.trail = tr; if (ride !== undefined && ride !== this.ride) { this.ride = ride; if (this.rideObj) this.root.remove(this.rideObj); this.rideObj = makeRide(ride); this.root.add(this.rideObj); this.rideObj.visible = false; }
    if (hat !== undefined && hat !== this.hat) { this.hat = hat; this.hatSpot.clear(); this.hatObj = makeHat(hat); this.hatSpot.add(this.hatObj); this.ears.forEach(e => { e.visible = hat !== 'space'; }); }
    const c = FURS[f]; if (c) { fur.root.value.set(c.root); fur.tip.value.set(c.tip).multiplyScalar(c.boost ?? 1); fur.belly.value.set(c.belly); fur.rainbow.value = c.rainbow ?? 0; this.skin.color.set(c.skin); this.fur = f; }
  }
  /** Only on the islands: Mango stands on the ride. Returns true when there is one. */
  mount(on, t, v = 0) { const r = this.rideObj, y = on && r ? r.userData.y : 0, go = y > 0; if (r) { r.visible = go; if (go) { r.userData.tick(t, v); r.position.y = sin(t * 2.6) * .07; } } this.lift = go ? y + sin(t * 2.6) * .07 : 0; return go; }
  play(pose, dur = 1.1) { this.pose = pose; this.poseT = this.poseD = dur; }
  bump(v = 5) { this.sv = v; }
  update(dt, { speed = 0, mode = 'ground' } = {}) {
    const t = this.t += dt, b = this.body, run = clamp(speed / 6); this.energy = damp(this.energy, run, 9, dt);
    const E = this.energy; this.phase += dt * lerp(0, 13, E);
    // springy squash
    this.sv += (-this.squash * 190 - this.sv * 13) * dt; this.squash += this.sv * dt;
    const hop = abs(sin(this.phase)) * E, breathe = sin(t * 2.4) * .018 * (1 - E);
    let y = hop * .34, sq = 1 + this.squash * .2 + breathe + (hop - .35 * E) * .16, rx = E * .2, ry = 0, rz = sin(this.phase) * .07 * E;
    let arm = [.45 + sin(t * 2.4) * .06, .45 + sin(t * 2.4) * .06], armX = [sin(this.phase) * 1.1 * E, -sin(this.phase) * 1.1 * E], footX = [sin(this.phase) * .42 * E, -sin(this.phase) * .42 * E], footY = [Math.max(0, cos(this.phase)) * .28 * E, Math.max(0, -cos(this.phase)) * .28 * E], mouth = 1;
    if (mode === 'surf') { ry = -.5; rx = .1; arm = [1.35 + sin(t * 5) * .15, 1.2 + cos(t * 5) * .15]; y = .04 + sin(t * 6) * .03; }
    if (mode === 'swim') { y = sin(t * 1.8) * .14; rx = .12 + sin(t * 1.8) * .05; arm = [1.1 + sin(t * 3.4) * .45, 1.1 + sin(t * 3.4) * .45]; footX = [sin(t * 5) * .16, -sin(t * 5) * .16]; footY = [y, y]; }
    if (this.poseT > 0) {
      this.poseT -= dt; const k = 1 - clamp(this.poseT / this.poseD), w = sin(k * PI);
      if (this.pose === 'yay') { y += abs(sin(k * PI * 2)) * .75; ry += smooth(.05, .6, k) * TAU; arm = [lerp(arm[0], 2.7, w), lerp(arm[1], 2.7, w)]; mouth = 1.35; sq += abs(sin(k * PI * 2)) * .1; }
      if (this.pose === 'no') { ry += sin(k * PI * 5) * .3 * w; sq -= .1 * w; mouth = .4; }
      if (this.pose === 'wave') { arm = [arm[0], lerp(arm[1], 2.6 + sin(t * 14) * .35, smooth(0, .15, w))]; rz += -.08 * w; mouth = 1.2; }
      if (this.pose === 'push') { rx += w * .3; armX = [-1.7 * w, -1.7 * w]; }
    }
    const up = this.lift || 0; y += up; b.position.y = y; b.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); b.rotation.set(rx, ry, rz);
    this.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.z = damp(a.rotation.z, s * arm[i], 16, dt); a.rotation.x = damp(a.rotation.x, armX[i], 18, dt); });
    this.feet.forEach((f, i) => { f.position.z = .06 + footX[i]; f.position.y = .15 + up + footY[i] + (this.poseT > 0 && this.pose === 'yay' ? (y - up) * .9 : 0); f.rotation.x = -footX[i] * .8; });
    this.ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.z = -s * (.55 + E * .2 + sin(t * 1.3 + i) * .05 - this.squash * .5); e.rotation.x = -E * .3; });
    this.tail.rotation.y = sin(t * (3 + E * 12)) * .5;
    this.blink -= dt; if (this.blink < -.14) this.blink = rnd(1.6, 4.5);
    const lid = this.blink < 0 ? clamp(abs(this.blink + .07) / .07, .08) : 1;
    this.eyes.forEach((e, i) => { e.scale.y = lid; const p = e.userData.p, s = i ? 1 : -1; p.position.x = damp(p.position.x, -s * .025 + this.look.x * .06, 8, dt); p.position.y = damp(p.position.y, this.look.y * .06, 8, dt); });
    this.mouth.scale.set(1, damp(this.mouth.scale.y, mouth, 14, dt), 1);
    // fur lags behind the motion
    const w = this.root.getWorldPosition(V3()), v = w.clone().sub(this.prev).divideScalar(Math.max(dt, .001)); this.prev.copy(w); if (v.length() > 40) v.set(0, 0, 0);
    v.applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion()).invert()).multiplyScalar(-.09).clampLength(0, .9);
    if (mode === 'surf') v.set(sin(t * 9) * .15, .1, -.85); if (mode === 'swim') v.set(sin(t * 1.6) * .35, .55, 0);
    v.x += sin(t * 1.7) * .1; v.y -= this.squash * .5; this.sway.lerp(v, 1 - Math.exp(-7 * dt)); fur.sway.value.copy(this.sway);
    this.hatObj?.userData.tick?.(t, E); this.wingObj?.userData.tick?.(t, E);
  }
}

export class Dragon {
  constructor() {
    const o = this.root = group(), skin = this.skin = std(0x19c9b2, { rough: .35, rim: 1, rimColor: 0xc8fff0 }), belly = std(0xfff0b8, { rough: .5 }), horn = std(0xffa62b, { rough: .35 }), dark = std(0x1a0f1f, { rough: .06 }), hi = glow(0xffffff, 1.6);
    const b = this.b = group(mesh(G.sphere(.32), skin, 0, 0, 0, { s: [1, 1.1, .95] }), mesh(G.sphere(.27), belly, 0, -.02, .1, { s: [.85, 1, .9] }), mesh(G.sphere(.34), skin, 0, .48, .06, { s: [1.1, .95, 1] }), mesh(G.sphere(.17), skin, 0, .4, .32, { s: [1.15, .75, .9] }));
    for (const s of [-1, 1]) b.add(mesh(G.sphere(.12, 20), std(0xffffff, { rough: .1 }), s * .17, .58, .28, { s: [1, 1.15, .7] }), mesh(G.sphere(.085, 18), dark, s * .165, .58, .35, { s: [1, 1.1, .5] }), mesh(G.sphere(.028, 8), hi, s * .15 - .02, .62, .395), mesh(G.cone(.065, .22), horn, s * .2, .84, -.04, { r: [-.3, 0, -s * .3] }), mesh(G.sphere(.022, 8), dark, s * .07, .44, .47), mesh(G.sphere(.1, 14), skin, s * .17, -.32, .08, { s: [1, .8, 1.3] }));
    for (let i = 0; i < 5; i++) b.add(mesh(G.cone(.06 - i * .006, .15), horn, 0, .72 - i * .22, -.24 - (i > 1 ? .08 : 0), { r: [-1.1, 0, 0] }));
    const wg = G.shape(s => { s.moveTo(0, 0); s.quadraticCurveTo(.3, .5, .85, .42); s.quadraticCurveTo(.68, .24, .7, .08); s.quadraticCurveTo(.5, .1, .42, -.08); s.quadraticCurveTo(.24, .02, 0, -.1); }, .02, .015).translate(.42, 0, 0);
    this.w = [-1, 1].map(s => { const w = group(mesh(wg, horn)); w.scale.set(s, 1, 1); w.position.set(s * .18, .12, -.2); b.add(w); return w; });
    this.tail = group(mesh(G.cone(.13, .7), skin, 0, 0, -.3, { r: [-PI / 2, 0, 0] }), mesh(G.star(.13, .05, .07, 4, .03), horn, 0, 0, -.64)); this.tail.position.set(0, -.14, -.18); b.add(this.tail);
    o.add(b); this.t = 0; this.p = V3();
  }
  /** Pets grow when they are fed. */
  size(k) { this.b.scale.setScalar(k); }
  wear(id) { this.id = id; this.root.visible = id in PETS; if (!this.root.visible) return; this.skin.color.set(PETS[id]); this.skin.metalness = id === 'golden' ? .6 : 0; this.skin.emissive.set(SHINE[id] ?? 0); this.skin.emissiveIntensity = .55; this.skin.needsUpdate = true; }
  update(dt, target, face) {
    const t = this.t += dt; if (this.id === 'rainbow') this.skin.color.setHSL(t * .12 % 1, .85, .6); this.p.lerp(target, 1 - Math.exp(-3.2 * dt)); this.root.position.copy(this.p); this.root.position.y += sin(t * 3) * .14;
    this.w.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (sin(t * 16) * .65 - .1); }); this.tail.rotation.y = sin(t * 4) * .4; this.b.rotation.z = sin(t * 2) * .08;
    let d = face - this.root.rotation.y; d = Math.atan2(sin(d), cos(d)); this.root.rotation.y += d * (1 - Math.exp(-5 * dt));
  }
}
