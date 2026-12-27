import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, step, T } from '../jungle/sim.js';
import { buildLevel, LEVELS } from '../jungle/levels.js';

test('every fruit hangs where the hero can jump to it', () => {
  LEVELS.forEach((_, n) => {
    const L = buildLevel(n), tops = [...L.solids, ...L.plats, ...L.ents.filter(e => e.type === 'crumble'), ...L.ents.filter(e => e.type === 'mover').map(e => e.circ ? { x: e.x - e.circ, w: e.w + 2 * e.circ, y: e.y - e.circ } : { x: e.x, w: e.w + e.dx, y: e.y - e.dy }), ...L.ents.filter(e => e.type === 'spring').map(e => ({ x: e.x - 10, w: 20, y: e.y - 6 * T }))];
    for (const f of L.fruits) assert.ok(tops.some(s => f.x > s.x - 2.2 * T && f.x < s.x + s.w + 2.2 * T && s.y - f.y < 4.5 * T && s.y > f.y - T * 4), `level ${n + 1}: ${f.kind} at tile ${(f.x / T).toFixed(1)}`);
  });
});

test('running blindly is deadly', () => {
  LEVELS.forEach((_, n) => { const L = buildLevel(n), G = newGame(L); for (let i = 0; i < 120 * 60 && !G.p.dead; i++) step(G, L, { x: 1, jump: false }); assert.ok(G.p.dead); });
});

test('abilities: the turtle takes a hit, the bunny jumps higher, the panda jumps twice', () => {
  const L = buildLevel(0), top = (hero, press) => { const G = newGame(L, hero); let y = 0; for (let i = 0; i < 160; i++) { step(G, L, { x: 0, jump: press(i) }); y = Math.min(y, G.p.y); } return -y; };
  const hold = i => i < 90, plain = top('', hold);
  assert.ok(top('hopkins', hold) > plain * 1.2); assert.ok(top('bix', i => i < 40 || (i > 44 && i < 120)) > plain * 1.4);
  const G = newGame(L, 'sheldon'); let shells = 0; for (let i = 0; i < 120 * 30 && !G.p.dead; i++) { step(G, L, { x: 1, jump: false }); shells += G.ev.splice(0).filter(e => e.e === 'shell').length; } assert.equal(shells, 1); assert.ok(G.p.dead);
});
