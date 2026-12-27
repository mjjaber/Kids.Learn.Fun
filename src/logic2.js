// Learning logic of Frost Peaks, Dragon Volcano and Star Kingdom: no graphics, so it can be tested.
// These islands are different from the first two, not harder: only the player's age changes the content.
import { shuffle, YOUNG } from './logic.js';
import { FORGE } from './words.js';
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), pick = (r, a) => a[Math.floor(r() * a.length)];
const T = '\u00d7', D = '\u00f7', M = '\u2212', neg = n => n < 0 ? M + -n : String(n), W = s => s.split(' ');
const PR = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47], NP = [9, 15, 21, 25, 27, 33, 35, 39, 45, 49, 51];

/* ---------- Snow Slalom: ride through the gate that fits the rule ---------- */
const multiple = n => ({ text: `Multiple of ${n}`, yes: r => String(n * int(r, 3, 12)), no: r => String(n * int(r, 3, 12) + int(r, 1, n - 1)) }), list = (text, yes, no) => ({ text, yes: r => pick(r, yes), no: r => pick(r, no) });
const EQ = { '1/2': ['2/4 5/10 4/8 7/14 50% 0.5', '3/5 2/5 4/10 5/12 0.2 12%'], '3/4': ['6/8 9/12 15/20 75% 0.75', '4/5 5/8 34% 0.34 6/12 3/8'], '1/5': ['2/10 20% 0.2 3/15 5/25', '1/4 0.5 15% 5/10 3/10 0.15'], '2/3': ['4/6 6/9 8/12 10/15', '3/4 5/6 6/8 4/9 5/9'] }, equal = k => list(`Same as ${k}`, W(EQ[k][0]), W(EQ[k][1]));
const SLALOM = [[multiple(6), multiple(7), multiple(8), multiple(9), equal('1/2'), list('Square number', W('16 25 36 49 64 81'), W('24 18 45 60 72 50'))], [multiple(7), multiple(12), list('Prime number', PR.slice(4).map(String), NP.map(String)), equal('3/4'), equal('1/5'), list('Square number', W('49 64 81 100 121 144'), W('72 90 110 125 140 48'))], [multiple(13), list('Prime number', PR.slice(6).map(String), NP.slice(3).map(String)), equal('2/3'), equal('3/4'), list('Less than zero', [`3 ${M} 8`, `${M}4 + 1`, `5 ${M} 9`, `${M}2 ${T} 3`], [`9 ${M} 5`, `${M}2 + 6`, `${M}3 ${T} ${M}2`, `7 ${M} 7`]), list('Cube number', W('8 27 64 125'), W('9 36 81 100 25'))], [multiple(2), multiple(5), multiple(10), multiple(3), list('More than 50', W('51 68 74 90 83 59'), W('49 15 38 27 44 5')), list('Odd number', W('7 13 25 31 49 57'), W('8 14 26 30 48 56'))]];
export function makeSlalom(age, r = Math.random, n = 12) {
  const rules = shuffle(SLALOM[age], r).slice(0, n / 3); return Array.from({ length: n }, (_, i) => { const q = rules[i / 3 | 0], right = q.yes(r), o = new Set([right]); while (o.size < 3) o.add(q.no(r)); return { rule: q.text, right, opts: shuffle([...o], r) }; });
}

/* ---------- Snowball Fight: only throw at the words that fit ---------- */
const hunt = (text, good, bad) => ({ text, good: W(good), bad: W(bad) });
export const HUNT = [
  [hunt('misspelled words', 'thier wich becuse peple freind untill', 'their which because people friend until'), hunt('nouns', 'castle teacher river pencil window kitchen', 'quickly heavy jump bright sleep loudly'), hunt('plural words', 'children mice geese teeth feet women', 'child mouse goose tooth dress glass'), hunt('past tense', 'ran wrote caught flew thought swam', 'run write catch fly think swim')],
  [hunt('misspelled words', 'enviroment goverment suprise intresting alot tommorow', 'environment government surprise interesting although tomorrow'), hunt('things that feel cold', 'glacier blizzard icicle frost igloo hail', 'desert furnace lava campfire oven sunshine'), hunt('past tense', 'brought froze chosen taught sought threw', 'bring freeze choose teach seek throw'), hunt('animals with wings', 'falcon moth ostrich beetle penguin heron', 'panther lizard dolphin gopher salmon weasel')],
  [hunt('misspelled words', 'concensus millenium supercede priviledge arguement maintainance', 'consensus millennium supersede privilege argument maintenance'), hunt('words that mean sad', 'gloomy sorrowful dejected mournful downcast forlorn', 'elated serene furious jovial timid content'), hunt('parts of a cell', 'nucleus membrane ribosome cytoplasm vacuole chloroplast', 'femur galaxy proton glacier magma molar'), hunt('abstract nouns', 'liberty loyalty curiosity wisdom ambition mercy', 'ladder violin granite blanket harbor candle')],
  [hunt('misspelled words', 'wich thay woz becos litle sed', 'which they was because little said'), hunt('things you can eat', 'bread cheese banana soup carrot rice', 'chair shoe window pencil rock lamp'), hunt('words for more than one', 'cats boxes children teeth mice feet', 'cat box child tooth mouse foot'), hunt('things in the sky', 'cloud rocket eagle rainbow moon kite', 'tunnel submarine carpet potato cave worm')],
];
export const makeHunt = (age, r = Math.random) => shuffle(HUNT[age], r).slice(0, 3);

/* ---------- Ice Slide: once Mango slides, only a rock or the wall stops the slide ---------- */
export const ICE = 7, DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/** Every cell crossed when sliding from `at`; the gem catches Mango. */
export function slide(at, dir, rocks, goal) { const [dx, dy] = DIRS[dir], out = []; let x = at % ICE, y = at / ICE | 0; for (;;) { x += dx; y += dy; const i = y * ICE + x; if (x < 0 || y < 0 || x >= ICE || y >= ICE || rocks.includes(i)) return out; out.push(i); if (i === goal) return out; } }
/** Fewest slides to the gem: { moves, dir } with the first direction to take, or null when there is no way. */
export function solveSlide(at, rocks, goal) { const seen = new Map([[at, null]]), q = [[at, 0]]; while (q.length) { const [p, n] = q.shift(); for (let d = 0; d < 4; d++) { const e = slide(p, d, rocks, goal).at(-1); if (e === undefined || seen.has(e)) continue; seen.set(e, [p, d]); if (e === goal) { let c = e, f; while (seen.get(c)) [c, f] = seen.get(c); return { moves: n + 1, dir: f }; } q.push([e, n + 1]); } } return null; }
export function makeSlide(round, r = Math.random) {
  const least = [2, 3, 3, 4][round] ?? 3;
  for (;;) {
    const cells = shuffle(Array.from({ length: ICE * ICE }, (_, i) => i), r), rocks = cells.slice(0, 9), start = cells[9], goal = cells[10], s = solveSlide(start, rocks, goal); if (!s || s.moves < least || s.moves > least + 1) continue;
    // no dead ends: wherever Mango stops, the gem can still be reached
    const seen = new Set([start]), q = [start]; let ok = true; while (q.length && ok) { const p = q.pop(); if (!solveSlide(p, rocks, goal)) ok = false; for (let d = 0; d < 4; d++) { const e = slide(p, d, rocks, goal).at(-1); if (e !== undefined && e !== goal && !seen.has(e)) { seen.add(e); q.push(e); } } } if (ok) return { rocks, start, goal, moves: s.moves };
  }
}

/* ---------- Code Breaker ---------- */
export const CODE = [{ size: 3, colors: 4 }, { size: 3, colors: 5 }, { size: 4, colors: 5 }, { size: 3, colors: 4 }];
export const makeCode = (age, r = Math.random) => shuffle(Array.from({ length: CODE[age].colors }, (_, i) => i), r).slice(0, CODE[age].size);
/** Gold: right gem in the right place. White: right gem, wrong place. */
export function checkCode(code, guess) { let gold = 0, same = 0; guess.forEach((g, i) => { if (g === code[i]) gold++; }); for (const c of new Set(code)) same += Math.min(code.filter(x => x === c).length, guess.filter(x => x === c).length); return { gold, white: same - gold }; }

/* ---------- Angle Cannon: 0 degrees points right, 90 straight up, 180 left ---------- */
export function makeAngle(age, r = Math.random) {
  const a = 15 * int(r, 1, 11), k = r(), b = 5 * int(r, 3, 12); let text = `${a}\u00b0`;
  if (age === YOUNG) { if (a === 90) text = 'A right angle'; else if (k < .3 && a > 90) text = `90\u00b0 + ${a - 90}\u00b0`; } else if (age === 0) { if (k < .35) text = a < 90 ? `90\u00b0 ${M} ${90 - a}\u00b0` : `90\u00b0 + ${a - 90}\u00b0`; else if (a === 90) text = 'A right angle'; else if (k < .55 && a % 30 === 0) text = `Double ${a / 2}\u00b0`; }
  else if (age === 1) text = k < .5 ? `180\u00b0 ${M} ${180 - a}\u00b0` : k < .75 && a % 45 === 0 ? `${a / 45}/4 of 180\u00b0` : `Half of ${a * 2}\u00b0`;
  else text = k < .55 && 180 - a - b > 10 ? `Triangle: ${b}\u00b0, ${180 - a - b}\u00b0, ?` : k < .8 ? `360\u00b0 ${D} ${24} ${T} ${a / 15}` : `On a line with ${180 - a}\u00b0`;
  for (;;) { const all = [a, ...Array.from({ length: 3 }, () => 15 * int(r, 1, 11))].sort((x, y) => x - y); if (all.every((x, i) => !i || x - all[i - 1] >= 30)) return { a, text, all }; }
}

/* ---------- Lava Pipes: turn the tiles until lava reaches every one. Bits: up 1, right 2, down 4, left 8 ---------- */
export const turn = (m, n = 1) => { for (let i = 0; i < n % 4; i++) m = (m << 1 | m >> 3) & 15; return m; };
const step = (i, d, c, rows) => { const x = i % c + DIRS[d][0], y = (i / c | 0) + DIRS[d][1]; return x < 0 || y < 0 || x >= c || y >= rows ? -1 : y * c + x; };
/** Tiles the lava reaches, in the order it reaches them. */
export function flow(cells, cols, rows, src) { const out = [src], seen = new Set(out); for (const i of out) for (let d = 0; d < 4; d++) { const j = step(i, d, cols, rows); if (j >= 0 && !seen.has(j) && cells[i] >> d & 1 && cells[j] >> (d + 2) % 4 & 1) { seen.add(j); out.push(j); } } return out; }
export function makePipes(cols, rows, r = Math.random) {
  const goal = Array(cols * rows).fill(0), src = (rows >> 1) * cols + (cols >> 1), inside = [src], got = new Set(inside);
  while (got.size < goal.length) { const i = r() < .6 ? inside.at(-1) : pick(r, inside), open = shuffle([0, 1, 2, 3], r).find(d => { const j = step(i, d, cols, rows); return j >= 0 && !got.has(j) && [0, 1, 2, 3].filter(b => goal[i] >> b & 1).length < 3; }); if (open === undefined) { const k = inside.indexOf(i); if (inside.length > 1) { inside.splice(k, 1); inside.unshift(i); } if (r() < .5) shuffle(inside, r).forEach((v, n) => { inside[n] = v; }); continue; } const j = step(i, open, cols, rows); goal[i] |= 1 << open; goal[j] |= 1 << (open + 2) % 4; got.add(j); inside.push(j); }
  let cells; do cells = goal.map(m => turn(m, int(r, 0, 3))); while (flow(cells, cols, rows, src).length < goal.length * .2 || flow(cells, cols, rows, src).length > goal.length * .6); return { cells, goal, src, cols, rows };
}

/* ---------- Meteor Storm: blast every sum that makes the target ---------- */
export const TARGETS = [[10, 12, 16, 18, 20], [18, 20, 24, 30, 36], [24, 30, 36, 40, 48], [8, 10, 12, 15, 18]];
export function makeMeteor(age, target, right, r = Math.random) {
  const n = right ? target : target + pick(r, [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6]), k = r(), f = []; for (let i = 2; i <= 12; i++) if (n % i === 0 && n / i <= 15 && n / i > 1) f.push(i);
  if (k < .4 && f.length) { const a = pick(r, f); return `${a} ${T} ${n / a}`; } if (k < .6) { const b = int(r, 2, [3, 4, 5, 2][age]); return `${n * b} ${D} ${b}`; } if (k < .8) { const b = int(r, 3, 19); return `${n + b} ${M} ${b}`; } const a = int(r, 2, n - 2); return `${a} + ${n - a}`;
}

/* ---------- Word Forge: swipe letters to make words ---------- */
export const makeForge = (age, r = Math.random) => shuffle(FORGE[age === YOUNG ? 0 : age], r).slice(0, 2).map(([word, common, more]) => ({ word, common: W(common), all: new Set([word, ...W(common), ...W(more)]), letters: shuffle([...word], r) }));

/* ---------- Constellations: tap the points, and a picture appears ---------- */
export const SHAPES = { house: [[-3, -3], [3, -3], [3, 1], [0, 4], [-3, 1]], diamond: [[-2, 3], [2, 3], [4, 1], [0, -4], [-4, 1]], fish: [[-4, 0], [-1, 3], [2, 1], [4, 3], [4, -3], [2, -1], [-1, -3]], crown: [[-4, -3], [-4, 3], [-2, 0], [0, 4], [2, 0], [4, 3], [4, -3]], rocket: [[0, 4], [2, 1], [2, -2], [4, -4], [-4, -4], [-2, -2], [-2, 1]], bolt: [[1, 4], [-3, 0], [0, 0], [-1, -4], [3, 1], [0, 1]], heart: [[0, 2], [2, 4], [4, 2], [0, -4], [-4, 2], [-2, 4]] };
export function makeStars(age, r = Math.random) {
  if (age === YOUNG) age = 0; const o = age ? 0 : 4, dress = n => r() < .5 ? neg(n) : pick(r, [() => { const b = int(r, 2, 6); return `${neg(n + b)} ${M} ${b}`; }, () => { const b = int(r, 2, 3); return `${neg(n * b)} ${D} ${b}`; }])();
  return shuffle(Object.keys(SHAPES), r).slice(0, 3).map(name => { const at = int(r, 0, SHAPES[name].length - 1), l = SHAPES[name], pts = [...l.slice(at), ...l.slice(0, at)].map(([x, y]) => [x + o, y + o]); return { name, pts, text: pts.map(([x, y]) => age < 2 ? `(${neg(x)}, ${neg(y)})` : `(${dress(x)}, ${dress(y)})`) }; });
}

/* ---------- Planet Math: how much is each planet worth? A, B, C are planets ---------- */
export function makePlanets(age, r = Math.random) {
  const [a, b, c] = shuffle([2, 3, 4, 5, 6, 7, 8, 9, 11, 12], r), k = r(); let rows, ask, answer;
  if (age === YOUNG) { const s = Math.min(a, 6), t = Math.min(b, 8); rows = [['A', '+', 'A', s * 2], ['A', '+', 'B', s + t]]; ask = ['B']; answer = t; }
  else if (age === 0) { rows = k < .5 ? [['A', '+', 'A', a * 2], ['A', '+', 'B', a + b]] : [['A', '+', 'A', '+', 'A', a * 3], ['A', '+', 'B', a + b]]; ask = ['B']; answer = b; }
  else if (age === 1) { rows = k < .5 ? [['A', '+', 'A', '+', 'A', a * 3], ['A', '+', 'B', a + b], ['B', '+', 'C', b + c]] : [['A', T, 'A', a * a], ['A', '+', 'B', a + b], ['B', '+', 'C', b + c]]; ask = ['C']; answer = c; }
  else { const h = Math.max(a, b), l = Math.min(a, b); rows = k < .5 ? [['A', '+', 'B', h + l], ['A', M, 'B', h - l], ['B', '+', 'C', l + c]] : [['A', T, 'A', a * a], ['A', T, 'B', a * b], ['B', '+', 'C', b + c]]; ask = ['C']; answer = c; }
  const o = new Set([answer]); for (const v of shuffle([answer + 1, answer - 1, answer + 2, answer - 2, answer + 3], r)) if (o.size < 4 && v > 0) o.add(v); return { rows, ask, answer, options: shuffle([...o], r) };
}

/* ---------- True or False ---------- */
export const FACTS = [
  [['A spider has eight legs', 1], ['Sharks are mammals', 0], ['The Sun is a star', 1], ['A triangle has four sides', 0], ['Water freezes at 0 \u00b0C', 1], ['Penguins live at the North Pole', 0], ['Paris is in France', 1], ['A year has 52 weeks', 1], ['Bats are birds', 0], ['The Moon goes around Earth', 1], ['Africa is a country', 0], ['A verb is an action word', 1], ['Whales breathe air', 1], ['Mars is called the Red Planet', 1], ['An octagon has six sides', 0], ['Tomatoes are fruits', 1]],
  [['Sound can travel through empty space', 0], ['Plants make oxygen', 1], ['An adult has 206 bones', 1], ['Mount Everest is in Africa', 0], ['Diamonds are made of carbon', 1], ['The heart pumps blood', 1], ['Sydney is the capital of Australia', 0], ['Lightning is hotter than the Sun\u2019s surface', 1], ['Gold is heavier than wood', 1], ['A decade is 100 years', 0], ['Jupiter is the biggest planet', 1], ['Antarctica is a desert', 1], ['Adverbs describe nouns', 0], ['The Nile is a river in Africa', 1], ['A right angle is 100\u00b0', 0], ['Venus is hotter than Mercury', 1]],
  [['Light is faster than sound', 1], ['Electrons have a positive charge', 0], ['Venus spins the opposite way to Earth', 1], ['Shakespeare wrote Hamlet', 1], ['The square root of 144 is 14', 0], ['DNA is a double helix', 1], ['Acids have a pH above 7', 0], ['A simile uses like or as', 1], ['Brazil speaks Spanish', 0], ['Every square is a rectangle', 1], ['Mitochondria release energy in cells', 1], ['Zero is an odd number', 0], ['The Moon makes its own light', 0], ['An octopus has three hearts', 1], ['Glass is made from sand', 1], ['The Roman number XL means 60', 0]],
  [['A week has seven days', 1], ['Fish can breathe under water', 1], ['The Sun is cold', 0], ['A square has four sides', 1], ['Frogs start life as tadpoles', 1], ['Snakes have legs', 0], ['Bees make honey', 1], ['Ice is frozen water', 1], ['Penguins can fly', 0], ['We live on planet Mars', 0], ['Trees have roots', 1], ['A baby dog is a kitten', 0], ['There are 60 minutes in an hour', 1], ['Spiders have six legs', 0], ['Some dinosaurs ate plants', 1], ['The opposite of hot is warm', 0]],
];
export function makeTruth(age, r = Math.random) {
  const facts = FACTS[age].map(([text, ok]) => ({ text, ok: !!ok })), sums = Array.from({ length: 14 }, (_, i) => { const ok = i % 2 === 0, off = ok ? 0 : pick(r, [-10, -2, -1, 1, 2, 10]), a = age === YOUNG ? int(r, 2, 6) : int(r, 6, 12), b = age === YOUNG ? int(r, 2, 9) : int(r, 4, 12), k = i % 3; const [t, v] = age === YOUNG && k ? k === 1 ? [`${a * 7} + ${b * 3}`, a * 7 + b * 3] : [`${a * 5 + b} ${M} ${b}`, a * 5] : k === 0 ? [`${a} ${T} ${b}`, a * b] : k === 1 ? age ? [`${[10, 20, 25, 50][b % 4]}% of ${a * 20}`, [10, 20, 25, 50][b % 4] * a / 5] : [`${a * b} ${D} ${b}`, a] : age === 2 ? [`${a}\u00b2 ${M} ${b}`, a * a - b] : [`${a * 7} ${M} ${b * 3}`, a * 7 - b * 3]; return { text: `${t} = ${neg(v + off)}`, ok }; });
  const f = shuffle(facts, r), out = []; shuffle(sums, r).forEach((s, i) => { out.push(s); if (f[i]) out.push(f[i]); }); return [...out, ...f.slice(sums.length)];
}
