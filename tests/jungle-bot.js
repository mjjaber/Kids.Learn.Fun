// A bot plays a level of Rest in Fruit without any animal's ability, so every animal can finish it.
import { newGame, step, T } from '../jungle/sim.js';
import { buildLevel } from '../jungle/levels.js';
const copy = G => ({ ...G, p: { ...G.p }, ents: G.ents.map(e => ({ ...e })), got: { ...G.got }, blades: G.blades.map(b => ({ ...b })), shots: G.shots.map(s => ({ ...s })), ev: [] });
const ACTS = [{ x: 1, jump: false }, { x: 1, jump: true }, { x: 0, jump: false }, { x: -1, jump: false }, { x: 0, jump: true }, { x: -1, jump: true }];

export function play(n, hero = '', width = 45) {
  let seed = 7 + n; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const L = buildLevel(n), at = () => `level ${n + 1}, tile ${(beam[0].p.x / T).toFixed(1)}, boss ${JSON.stringify(beam[0].ents.find(e => e.type === 'boss'))}`;
  let beam = [newGame(L, hero)];
  const worth = G => {
    const b = G.ents.find(e => e.type === 'boss'), noise = rnd() * 160;
    if (G.won) return 1e9; if (G.bossDead) return 1e6 + G.p.x; if (!G.fight) return G.p.x + noise;
    return 5e5 - b.hp * 5e4 + (b.soft ? 900 - Math.abs(b.x - G.p.x) : Math.min(260, Math.abs(b.x - G.p.x))) + noise * 2 + (G.p.vy < 0 && b.soft ? 60 : 0);
  };
  for (let r = 0; r < 2200 && !beam[0].won; r++) {
    const next = [];
    for (const G of beam) for (const a of ACTS) { const C = copy(G); for (let i = 0; i < 14 && !C.p.dead; i++) step(C, L, a); if (!C.p.dead && !C.p.swell) { C.w = worth(C); next.push(C); } }
    if (!next.length) throw new Error('no way on: ' + at());
    next.sort((a, b) => b.w - a.w);
    // keep some that stand safely too, or everyone leaps into the same pit
    beam = [...new Set([...next.slice(0, width), ...next.filter(G => G.p.ground).slice(0, width)])];
  }
  if (!beam[0].won) throw new Error('out of time: ' + at());
  return { G: beam[0], L };
}
