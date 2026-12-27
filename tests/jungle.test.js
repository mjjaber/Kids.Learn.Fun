// A bot plays the jungle: it must be able to finish without losing its head.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLevel, newGame, step, T } from '../jungle/sim.js';

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const copy = G => { G.ev.length = 0; return structuredClone(G); };

test('the level can be finished without dying', () => {
  const L = buildLevel(); let beam = [newGame(L)], steps = 0;
  const acts = [{ x: 1, jump: false }, { x: 1, jump: true }, { x: 0, jump: false }, { x: -1, jump: false }, { x: 0, jump: true }];
  while (!beam[0].won && steps++ < 1500) {
    const next = [];
    for (const G of beam) for (const a of acts) {
      const C = copy(G); for (let i = 0; i < 14; i++) step(C, L, a);
      if (!C.p.dead && !C.p.swell) next.push(C);
    }
    assert.ok(next.length, `stuck near tile ${(beam[0].p.x / T).toFixed(1)}`);
    next.sort((a, b) => (b.won - a.won) || (b.p.x + rnd() * 160) - (a.p.x + rnd() * 160));
    // keep some that stand safely too, or everyone leaps into the same pit
    beam = [...new Set([...next.slice(0, 45), ...next.filter(G => G.p.ground).slice(0, 45)])];
  }
  assert.ok(beam[0].won, `only reached tile ${(beam[0].p.x / T).toFixed(1)}`);
  assert.equal(beam[0].deaths, 0);
  console.log(`finished in ${beam[0].time.toFixed(0)} s with ${beam[0].fruit}/${L.fruits.length} fruit`);
});

test('every fruit hangs where the hero can jump to it', () => {
  const L = buildLevel();
  const tops = [...L.solids.map(s => s), ...L.plats, ...L.ents.filter(e => e.type === 'mover').map(e => ({ x: e.x, w: e.w + e.dx, y: e.y - e.dy }))];
  for (const f of L.fruits) {
    const ok = tops.some(s => f.x > s.x - 2.2 * T && f.x < s.x + s.w + 2.2 * T && s.y - f.y < 4.5 * T && s.y > f.y);
    assert.ok(ok, `${f.kind} at tile ${(f.x / T).toFixed(1)}`);
  }
});

test('running blindly is deadly', () => {
  const L = buildLevel(), G = newGame(L);
  for (let i = 0; i < 120 * 60 && !G.p.dead; i++) step(G, L, { x: 1, jump: false });
  assert.ok(G.p.dead);
});
