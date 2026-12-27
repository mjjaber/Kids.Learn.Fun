// Lists every line the game can say, grouped into packs: core, and one per age.
// Fixed lines are found in the source; words, times and sentences come from the lists in logic.js.
import { readFileSync, readdirSync } from 'node:fs';
import { SENTENCES, OPPOSITES, CLUES, clockText } from '../src/logic.js';
import { FRIENDS, RIDDLES, WHO } from '../src/logic3.js';
import { fileURLToPath } from 'node:url';
export function voiceLines() {
  const core = new Set(['Nice try!', 'Great job!', 'Superstar!', 'Play more games to get this!', 'Combo!', 'On fire!', 'Unstoppable!', 'Time is up! Great blasting!', 'Hop away from the crocodile!', 'Your friends are here to help!', 'All together now!']), dir = fileURLToPath(new URL('../src/', import.meta.url));
  for (const f of readdirSync(dir)) for (const m of readFileSync(dir + f, 'utf8').matchAll(/(?:speak|say|rush)\(([^\n]*?)\);/g)) for (const q of m[1].matchAll(/'([A-Z][^'\n]+)'|"([A-Z][^"\n]+)"/g)) core.add(q[1] ?? q[2]);
  for (const f of ['hub.js', 'lands.js']) { const t = readFileSync(dir + f, 'utf8'); for (const m of t.matchAll(/label: '([^']+)'|\bat\([^()']*'([^']+)'\)/g)) (m[1] ?? m[2]) > 'Z' || core.add((m[1] ?? m[2]) + '!'); for (const m of t.matchAll(/(?:open|knock): '([^']+)'/g)) core.add(m[1]); for (const m of t.matchAll(/hello: \[([^\]]+)\]/g)) for (const q of m[1].matchAll(/'([^']+)'/g)) core.add(q[1]); }
  for (let h = 1; h < 13; h++) for (let m = 0; m < 60; m += 5) core.add(clockText(h, m));
  for (const f of Object.values(FRIENDS)) for (const t of [f.help, f.find, f.thanks]) core.add(t);
  for (const t of ['Here is my riddle!', 'What comes next?', 'Spell the magic word!', 'Turn on all the lamps!']) core.add(t);
  for (const f of ['quests.js', 'main.js', 'extras.js']) for (const m of readFileSync(dir + f, 'utf8').matchAll(/\bline: ([^\n]*?) \}\)/g)) for (const q of m[1].matchAll(/'([A-Z][^'\n]+)'/g)) core.add(q[1]);
  const ages = [0, 1, 2, 3].map(age => [...new Set([...CLUES[age].map(c => c[0].toLowerCase()), ...SENTENCES[age].map(s => s[0]), ...OPPOSITES[age].flatMap(p => p.slice(0, 2)), ...RIDDLES[age].map(q => q.text), ...WHO[age].flatMap(q => [q.name, ...q.clues])])].filter(t => !core.has(t)).sort());
  return { core: [...core].sort(), age0: ages[0], age1: ages[1], age2: ages[2], age3: ages[3] };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(voiceLines()));
