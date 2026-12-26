// Lists every line the game can say, grouped into packs: core, and one per age.
// Fixed lines are found in the source; math questions come from running the question makers many times.
import { readFileSync, readdirSync } from 'node:fs';
import { makeQuestion, makeFeed, makeHops, makeCatch, makeClock, makePizza, SENTENCES, EXTRA, OPPOSITES, WORDS, TOYS } from '../src/logic.js';
import { fileURLToPath } from 'node:url';
export function voiceLines() {
  const core = new Set(['Nice try!', 'Great job!', 'Superstar!', 'Play more games to get this!', 'Combo!', 'On fire!', 'Unstoppable!']), dir = fileURLToPath(new URL('../src/', import.meta.url));
  for (const f of readdirSync(dir)) for (const m of readFileSync(dir + f, 'utf8').matchAll(/(?:speak|ui\.say)\(([^\n]*?)\);/g)) for (const q of m[1].matchAll(/'([A-Z][^'\n]+)'|"([A-Z][^"\n]+)"/g)) core.add(q[1] ?? q[2]);
  for (const m of readFileSync(dir + 'hub.js', 'utf8').matchAll(/label: '([^']+)'/g)) core.add(m[1] + '!');
  for (let i = 0; i <= 130; i++) core.add(String(i));
  const letters = [...new Set(WORDS.flat().join(''))]; for (const l of letters) { core.add(l.toLowerCase()); core.add(`Find the letter ${l}`); }
  for (const w of WORDS.flat()) core.add(w.toLowerCase());
  for (const t of TOYS.flat()) core.add(`You built ${/^[aeiou]/.test(t.name) ? 'an' : 'a'} ${t.name}!`);
  const ages = [0, 1, 2].map(age => {
    const s = new Set(); for (let road = 0; road < 3; road++) for (let level = 0; level < 4; level++) for (let i = 0; i < 12000; i++) { const q = makeQuestion(age, road, level); s.add(q.say); }
    for (let i = 0; i < 4000; i++) { for (let r = 0; r < 6; r++) s.add(`Feed me ${makeFeed(age, r).target}`); const h = makeHops(age, i % 4); if (h.by > 1) s.add(`Count by ${h.by}!`); for (const q of makeCatch(age)) s.add(`Catch things that ${q.last ? 'end' : 'start'} with ${q.letter}`); }
    for (let r = 0; r < 5; r++) for (let i = 0; i < 4000; i++) { s.add(makeClock(age, r).say); s.add(makePizza(age, r).say); }
    for (const t of SENTENCES[age]) { s.add(t); for (const w of t.split(' ')) s.add(w.toLowerCase()); } for (const w of EXTRA[age]) s.add(w);
    for (const w of OPPOSITES[age].flatMap(p => p.slice(0, 2))) { s.add(w); s.add(`What is the opposite of ${w}?`); }
    return [...s].filter(t => !core.has(t)).sort();
  });
  return { core: [...core].sort(), age0: ages[0], age1: ages[1], age2: ages[2] };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(voiceLines()));
