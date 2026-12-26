// Lists every line the game can say, grouped into packs: core, and one per age.
// Fixed lines are found in the source; words, times and sentences come from the lists in logic.js.
import { readFileSync, readdirSync } from 'node:fs';
import { SENTENCES, OPPOSITES, CLUES, clockText } from '../src/logic.js';
import { fileURLToPath } from 'node:url';
export function voiceLines() {
  const core = new Set(['Nice try!', 'Great job!', 'Superstar!', 'Play more games to get this!', 'Combo!', 'On fire!', 'Unstoppable!', 'Time is up! Great blasting!', 'Hop away from the crocodile!']), dir = fileURLToPath(new URL('../src/', import.meta.url));
  for (const f of readdirSync(dir)) for (const m of readFileSync(dir + f, 'utf8').matchAll(/(?:speak|ui\.say)\(([^\n]*?)\);/g)) for (const q of m[1].matchAll(/'([A-Z][^'\n]+)'|"([A-Z][^"\n]+)"/g)) core.add(q[1] ?? q[2]);
  for (const m of readFileSync(dir + 'hub.js', 'utf8').matchAll(/label: '([^']+)'/g)) core.add(m[1] + '!');
  for (let h = 1; h < 13; h++) for (let m = 0; m < 60; m += 5) core.add(clockText(h, m));
  const ages = [0, 1, 2].map(age => [...new Set([...CLUES[age].map(c => c[0].toLowerCase()), ...SENTENCES[age].map(s => s[0]), ...OPPOSITES[age].flatMap(p => p.slice(0, 2))])].filter(t => !core.has(t)).sort());
  return { core: [...core].sort(), age0: ages[0], age1: ages[1], age2: ages[2] };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(voiceLines()));
