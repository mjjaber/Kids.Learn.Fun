// Plants of Glow Land: giant glowing mushrooms and crystals.
import { THREE, V3, C, U, std, mesh, group, seeded, sin, cos, PI, TAU, mergeGeometries } from './kit.js';

// Shrinks anything that stands between Mango and the camera, like the trees on Sky Island.
const duck = `vec3 rt=instanceMatrix[3].xyz; transformed*=1.-.92*(1.-smoothstep(2.6,4.,abs(rt.x-uHero.x)))*smoothstep(.2,1.8,rt.z-uHero.z)*(1.-smoothstep(13.,16.,rt.z-uHero.z));`;
export function plant(o, name, frag) {
  const m = std(0xffffff, o), was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was(s, r); s.uniforms.uHero = U.hero; s.uniforms.uTime = U.time; s.vertexShader = 'uniform vec3 uHero; uniform float uTime; varying vec3 vO; varying float vPh;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position; vPh=instanceMatrix[3].x+instanceMatrix[3].z; transformed.x+=sin(uTime*.9+vPh)*.03*max(position.y,0.); ${duck}`); s.fragmentShader = 'varying vec3 vO; varying float vPh; uniform float uTime;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', frag); };
  m.customProgramCacheKey = () => name; return m;
}
const COLS = [0xff5fc8, 0x38e0ff, 0xa66bff, 0x4dffb8, 0xffa14d];
/** list: [x, y, z, size] */
export function makeShrooms(list) {
  const cap = new THREE.LatheGeometry([[0, 1.02], [.3, .99], [.65, .84], [.98, .52], [1.16, .14], [1.14, -.02], [1.02, -.08], [.6, .1], [.2, .16], [0, .17]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 36), stem = new THREE.CylinderGeometry(.15, .3, 2.2, 12, 6).translate(0, 1.1, 0), p = stem.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + sin(p.getY(i) * 1.5) * .16); stem.computeVertexNormals();
  const top = plant({ rough: .35, rim: .9, rimColor: 0xbfe8ff }, 'cap', `float under=1.-smoothstep(-.02,.2,vO.y-.1*smoothstep(.9,1.2,length(vO.xz))); float a=atan(vO.z,vO.x); vec2 q=vec2(a*2.2,vO.y*4.2); vec2 f=fract(q)-.5; float sp=(1.-smoothstep(.2,.3,length(f)))*step(.12,vO.y)*step(vO.y,.96); float pu=.8+.2*sin(uTime*1.6+vPh); totalEmissiveRadiance+=diffuseColor.rgb*(.34+sp*1.3+smoothstep(.4,.05,vO.y)*.45)*pu; if(!gl_FrontFacing||vNormal.y<-.2) totalEmissiveRadiance+=diffuseColor.rgb*(.7+.5*step(.5,fract(a*7.)))*pu;`);
  const leg = plant({ rough: .7, rim: .6 }, 'leg', 'totalEmissiveRadiance+=diffuseColor.rgb*.22*smoothstep(.6,2.2,vO.y);');
  const caps = new THREE.InstancedMesh(cap.translate(.02, 2.05, 0), top, list.length), legs = new THREE.InstancedMesh(stem, leg, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach(([x, y, z, k], i) => { q.setFromEuler(e.set(sin(i * 3) * .1, i * 2.4, cos(i * 5) * .1)); const s = k * (i % 3 ? 1.05 : 1.4); M.compose(V3(x, y - .1, z), q, V3(s, s * (1 + (i % 4) * .1), s)); caps.setMatrixAt(i, M); legs.setMatrixAt(i, M); caps.setColorAt(i, C(COLS[i % COLS.length])); legs.setColorAt(i, C(0xcfd4ff)); });
  caps.castShadow = legs.castShadow = legs.receiveShadow = true; caps.frustumCulled = legs.frustumCulled = false; return group(caps, legs);
}
export function makeCrystals(list, cols = [0x2fd8ff, 0x9b6bff, 0xff6fd0]) {
  const r = seeded(9), bits = [[0, 0, 0, .3, 1.7], [.34, .3, -.5, .2, 1.05], [-.32, .1, .5, .22, 1.2], [.05, -.35, .1, .17, .8]].map(([x, z, t, w, h]) => { const c = new THREE.CylinderGeometry(w, w * .8, h, 6, 1).translate(0, h / 2, 0).toNonIndexed(), p = new THREE.ConeGeometry(w, w * 1.5, 6, 1).translate(0, h + w * .75, 0).toNonIndexed(), g = mergeGeometries([c, p]); g.rotateZ(t * .8); g.translate(x, 0, z); return g; }), geo = mergeGeometries(bits); geo.computeVertexNormals();
  const m = plant({ rough: .12, flat: 1, rim: 1.2, rimColor: 0xd0f4ff, env: 1.4 }, 'gem', 'totalEmissiveRadiance+=diffuseColor.rgb*(.25+.55*smoothstep(1.8,0.,vO.y))*(.8+.2*sin(uTime*1.3+vPh));'), o = new THREE.InstancedMesh(geo, m, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  list.forEach(([x, y, z, k], i) => { q.setFromAxisAngle(V3(0, 1, 0), r() * TAU); o.setMatrixAt(i, M.compose(V3(x, y - .12, z), q, V3(k, k, k))); o.setColorAt(i, C(cols[i % 3])); }); o.castShadow = true; o.frustumCulled = false; return o;
}
