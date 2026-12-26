// Pure learning logic: no graphics, so it can be tested with `node --test`.
export const AGES = ['4-5', '6-7', '8+'];
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, a) => a[Math.floor(r() * a.length)];
export function shuffle(a, r = Math.random) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------- math ---------- */
// Three roads for each age; each road is one skill.
export const ROADS = [['Counting', 'Adding', 'Number order'], ['Adding', 'Taking away', 'Missing numbers'], ['Times', 'Sharing', 'Number mix']];
// age 0..2, road 0..2, level 0..3 (rises when it is easy, falls on mistakes).
// `help` describes the picture shown after a mistake.
export function makeQuestion(age, road, level, r = Math.random) {
  const add = top => { const a = int(r, 1, top - 1), b = int(r, 1, top - a); return { text: `${a} + ${b} = ?`, say: `${a} plus ${b}`, answer: a + b, help: { kind: 'add', a, b } }; };
  const steps = (by, from, n = 3) => { const l = Array.from({ length: n }, (_, i) => from + by * i); return { text: l.join(', ') + ', ?', say: l.join(', ') + '. What comes next?', answer: from + by * n, help: { kind: 'step', list: l, by } }; };
  let q;
  if (age === 0) {
    if (road === 0) { const n = int(r, 1, [4, 6, 8, 10][level]); q = { text: '', count: n, say: 'How many stars?', answer: n, help: { kind: 'count', a: n } }; }
    else if (road === 1) q = add([4, 5, 7, 10][level]);
    else if (r() < .5) q = steps(1, int(r, 1, [3, 5, 7, 12][level]));
    else { const top = [6, 9, 12, 20][level], o = shuffle(Array.from({ length: top }, (_, i) => i + 1), r).slice(0, 3); return { text: 'Biggest?', say: 'Which number is the biggest?', answer: Math.max(...o), count: 0, options: o, help: { kind: 'compare', list: o } }; }
  } else if (age === 1) {
    const top = [10, 13, 17, 20][level];
    if (road === 0) q = add(top);
    else if (road === 1) { const a = int(r, 3, top), b = int(r, 1, a - 1); q = { text: `${a} \u2212 ${b} = ?`, say: `${a} minus ${b}`, answer: a - b, help: { kind: 'sub', a, b } }; }
    else if (r() < .55) { const a = int(r, 1, top - 2), b = int(r, 1, top - a); q = { text: `${a} + ? = ${a + b}`, say: `${a} plus what makes ${a + b}?`, answer: b, help: { kind: 'missing', a, b } }; }
    else { const by = pick(r, [[1, 2], [2, 10], [2, 5, 10], [3, 4, 5]][level]); q = steps(by, by * int(r, 1, 4)); }
  } else {
    const t = [5, 7, 9, 12][level], a = int(r, 2, t), b = int(r, 2, Math.min(t + 1, 12));
    if (road === 0) q = { text: `${a} \u00d7 ${b} = ?`, say: `${a} times ${b}`, answer: a * b, help: { kind: 'times', a, b } };
    else if (road === 1) q = { text: `${a * b} \u00f7 ${a} = ?`, say: `${a * b} shared by ${a}`, answer: b, help: { kind: 'times', a, b } };
    else { const k = r(); if (k < .4) q = { text: `${a} \u00d7 ? = ${a * b}`, say: `${a} times what makes ${a * b}?`, answer: b, help: { kind: 'times', a, b } }; else if (k < .7) { const by = int(r, 3, t); q = steps(by, by * int(r, 1, 4)); } else { const x = int(r, 11, [30, 50, 70, 90][level]), y = int(r, 11, [20, 30, 50, 90][level]); q = { text: `${x} + ${y} = ?`, say: 'Add the numbers!', answer: x + y, help: { kind: 'tens', a: x, b: y } }; } }
  }
  // Wrong options are near misses, the way real mistakes look.
  const opts = new Set([q.answer]), near = q.answer > 20 ? [-10, 10, -2, 2, -1, 1] : [-1, 1, -2, 2, 3];
  while (opts.size < 3) { const v = q.answer + pick(r, near); if (v >= (age === 0 ? 1 : 0)) opts.add(v); }
  return { count: 0, ...q, options: shuffle([...opts], r) };
}

/* ---------- words ---------- */
export const WORDS = [
  ['SUN', 'BEE', 'EGG', 'HAT', 'KEY', 'CUP'],
  ['STAR', 'FISH', 'MOON', 'BOAT', 'CAKE', 'TREE'],
  ['ROCKET', 'PLANET', 'FLOWER', 'CASTLE', 'CROWN', 'HEART'],
];
export const pickWords = (age, n = 4, r = Math.random) => shuffle(WORDS[age], r).slice(0, n);
export function makeLetters(word, total, r = Math.random) {
  const out = word.split('');
  // Leave out letters that look or sound alike: they make a young reader guess.
  const pool = shuffle('ABCDEFGHKLMNOPRSTUWY'.split('').filter(c => !word.includes(c)), r);
  while (out.length < total) out.push(pool.pop());
  return shuffle(out, r);
}

/* ---------- small games ---------- */
// Foods to add up to a target. Some set of them always fits exactly.
export function makeFeed(age, round, r = Math.random) {
  const [lo, hi, big] = [[2, 6, 3], [6, 14, 9], [20, 40, 20]][age], target = int(r, lo + round * [1, 1, 5][age] >> 0, hi + round * [1, 2, 8][age] >> 0), parts = []; let left = target;
  const n = age === 0 ? (target > 6 ? 4 : target > 3 ? 3 : 2) : target > big * 2 ? Math.ceil(target / big) + 1 : 2 + (round > 2 ? 1 : 0);
  for (let i = n; i > 1; i--) { const v = int(r, Math.max(1, left - big * (i - 1)), Math.min(big, left - (i - 1))); parts.push(v); left -= v; } parts.push(left);
  while (parts.length < 6) parts.push(int(r, 1, big));
  return { target, items: shuffle(parts, r) };
}
// Eight hops counting in steps; each row has one right number.
export function makeHops(age, level, r = Math.random) {
  const by = pick(r, [[[1], [1], [1, 2], [2]], [[1, 2], [2, 10], [2, 5, 10], [3, 4, 5]], [[2, 3], [3, 4, 5], [4, 6, 10], [6, 7, 8, 9]]][age][Math.min(level, 3)]), start = by === 1 ? int(r, 1, [3, 10, 20][age]) : by;
  const rows = Array.from({ length: 8 }, (_, i) => { const v = start + by * (i + 1), o = new Set([v]), near = by === 1 ? [-2, 1, 2, 3] : [1, -1, by, 2]; while (o.size < 3) { const q = v + pick(r, near); if (q > 0) o.add(q); } return shuffle([...o], r); });
  return { by, start, rows };
}
// Three rounds of "starts with" (or "ends with" for the oldest).
export function makeCatch(age, r = Math.random) {
  const all = WORDS.flat(), last = age === 2, key = w => last ? w.at(-1) : w[0], letters = shuffle(last ? ['T', 'E', 'N', 'R'] : ['S', 'B', 'H', 'C', 'F'], r).slice(0, 3);
  return letters.map(letter => ({ letter, last, good: all.filter(w => key(w) === letter), bad: all.filter(w => key(w) !== letter && !(letter === 'C' && w[0] === 'K')) }));
}

/* ---------- toy builder ---------- */
// A piece is [shape, width, height, x, y, colour, turn (quarter turns), mirror].
// Shapes: box, tri (point up), wedge (square corner bottom left), round, dome, hull.
export function outline(k, w, h, seg = 28) {
  const x = w / 2, y = h / 2, arc = (a, b, cy, ry) => Array.from({ length: seg + 1 }, (_, i) => { const t = a + (b - a) * i / seg; return [Math.cos(t) * x, cy + Math.sin(t) * ry]; });
  return { box: [[-x, -y], [x, -y], [x, y], [-x, y]], tri: [[-x, -y], [x, -y], [0, y]], wedge: [[-x, -y], [x, -y], [-x, y]], round: arc(0, Math.PI * 2, 0, y).slice(0, -1), dome: arc(0, Math.PI, -y, h), hull: [[-x * .62, -y], [x * .62, -y], [x, y], [-x, y]] }[k];
}
export const pieceKey = p => [p[0], p[1], p[2], p[6] || 0, p[7] || 0].join();
export const TOYS = [
  [
    { name: 'house', eyes: [0, -.75, .42], p: [['box', 2.6, 2.2, 0, -1.1, 0], ['tri', 3.6, 1.7, 0, .85, 1], ['round', 1, 1, 1.7, 1.75, 2]] },
    { name: 'ice cream', eyes: [0, .75, .36], p: [['dome', 2.6, 1.5, 0, .8, 0], ['tri', 2.3, 2.3, 0, -1.1, 3, 2], ['round', .7, .7, 0, 1.92, 1]] },
    { name: 'fish', eyes: [-.75, .25, .3], p: [['round', 2.6, 2.2, -.6, 0, 3], ['tri', 2.2, 1.4, 1.4, 0, 2, 1], ['tri', 1.1, .8, -.6, 1.48, 1]] },
    { name: 'car', eyes: [0, .75, .34], p: [['dome', 2.4, 1.25, 0, .73, 4], ['box', 4, 1, 0, -.4, 1], ['round', 1, 1, -1.2, -1.42, 5], ['round', 1, 1, 1.2, -1.42, 5]] },
    { name: 'tree', eyes: [0, -.55, .34], p: [['tri', 2, 1.5, 0, 1.35, 6], ['tri', 3.2, 1.8, 0, -.3, 6], ['box', .8, 1, 0, -1.7, 3]] },
  ],
  [
    { name: 'rocket', eyes: [0, .75, .28], p: [['tri', 1.6, 1.2, 0, 1.95, 1], ['box', 1.6, 1.2, 0, .75, 4], ['box', 1.6, 1.2, 0, -.45, 2], ['wedge', .9, 1.2, 1.25, -.45, 1], ['wedge', .9, 1.2, -1.25, -.45, 1, 0, 1], ['tri', 1.2, 1.1, 0, -1.6, 3, 2]] },
    { name: 'robot', eyes: [0, 1.4, .3], p: [['box', 1.7, 1.2, 0, 1.4, 4], ['box', 2.2, 1.6, 0, 0, 2], ['box', .7, 1.6, -1.45, 0, 1], ['box', .7, 1.6, 1.45, 0, 1], ['box', .8, 1.2, -.6, -1.4, 5], ['box', .8, 1.2, .6, -1.4, 5]] },
    { name: 'boat', eyes: [0, -1.2, .4], p: [['hull', 4.2, 1.2, 0, -1.2, 1], ['wedge', 1.6, 2.4, .85, .6, 2], ['wedge', 1.1, 1.7, -.6, .25, 3, 0, 1], ['round', .9, .9, -1.6, 1.8, 2]] },
    { name: 'train', eyes: [1, .05, .26], p: [['box', 1.5, 2.2, -1.25, .3, 1], ['box', 2.3, 1.2, .65, -.2, 4], ['box', .6, .9, 1.2, .85, 5], ['round', 1, 1, -1.35, -1.32, 5], ['round', 1, 1, -.1, -1.32, 5], ['round', 1, 1, 1.15, -1.32, 5], ['round', .7, .7, .3, .85, 2]] },
    { name: 'flower', eyes: [0, .95, .22], p: [['round', 1.1, 1.1, 0, .95, 2], ['round', 1.1, 1.1, 0, 2.05, 0], ['round', 1.1, 1.1, 0, -.15, 0], ['round', 1.1, 1.1, 1.1, .95, 0], ['round', 1.1, 1.1, -1.1, .95, 0], ['box', .4, 1.7, 0, -1.6, 6]] },
  ],
  [
    { name: 'castle', eyes: [0, -.3, .3], p: [['box', 1.1, 2.6, -1.65, -1, 4], ['box', 1.1, 2.6, 1.65, -1, 4], ['tri', 1.5, 1.2, -1.65, .9, 0], ['tri', 1.5, 1.2, 1.65, .9, 0], ['box', 2.2, 1.8, 0, -.6, 2], ['dome', 2.2, .8, 0, -1.9, 3], ['tri', 1.5, 1.2, 0, .9, 0], ['round', .7, .7, 0, 1.85, 2]] },
    { name: 'butterfly', eyes: [0, 1.6, .17], p: [['box', .6, 2.4, 0, 0, 5], ['round', .8, .8, 0, 1.6, 2], ['wedge', 1.8, 1.7, 1.2, .85, 0, 1], ['wedge', 1.8, 1.7, -1.2, .85, 0, 3, 1], ['round', 1.3, 1.3, .95, -.75, 3], ['round', 1.3, 1.3, -.95, -.75, 3], ['tri', .6, .7, 0, -1.55, 2, 2]] },
    { name: 'truck', eyes: [1.55, .55, .22], p: [['box', 2.6, 1.8, -.95, .4, 2], ['box', 1.4, 1, 1.05, 0, 1], ['wedge', 1.4, .9, 1.05, .95, 4], ['box', 4.4, .5, -.05, -.75, 5], ['round', 1, 1, -1.6, -1.5, 3], ['round', 1, 1, -.4, -1.5, 3], ['round', 1, 1, 1.2, -1.5, 3], ['dome', 1.6, .7, -.95, 1.65, 6]] },
    { name: 'dinosaur', eyes: [1.55, 1.55, .19], p: [['round', 2.6, 1.8, -.2, -.3, 6], ['box', .7, 1.4, 1.3, .55, 6], ['dome', 1.6, 1, 1.5, 1.75, 6], ['wedge', 1.2, 1, -2.05, -.35, 6, 0, 1], ['box', .7, 1, -.75, -1.65, 6], ['box', .7, 1, .4, -1.65, 6], ['tri', .8, .8, -.9, .95, 3], ['tri', .8, .8, -.05, 1.02, 3]] },
  ],
];
export const pickToys = (age, n = 3, r = Math.random) => shuffle(TOYS[age], r).slice(0, n);

/* ---------- shop ---------- */
// A good game earns about 40 to 60 coins, so prices run from a few games to a long-term dream.
const item = (kind, id, name, price) => ({ kind, id, name, price });
export const ITEMS = [
  item('hat', 'none', 'No hat', 0), item('hat', 'propeller', 'Whirly cap', 150), item('hat', 'flowers', 'Flower ring', 300), item('hat', 'wizard', 'Star wizard', 500), item('hat', 'phones', 'Headphones', 800), item('hat', 'crown', 'Royal crown', 1200), item('hat', 'space', 'Space helmet', 2000), item('hat', 'unicorn', 'Unicorn', 3500),
  item('fur', 'mango', 'Mango', 0), item('fur', 'berry', 'Berry', 200), item('fur', 'ocean', 'Ocean', 400), item('fur', 'snow', 'Snow', 700), item('fur', 'rainbow', 'Rainbow', 1500), item('fur', 'galaxy', 'Galaxy', 3000), item('fur', 'gold', 'Pure gold', 5000),
  item('pet', 'teal', 'Teal', 0), item('pet', 'ruby', 'Ruby', 900), item('pet', 'violet', 'Violet', 1800), item('pet', 'golden', 'Golden', 4000),
];
export function buy(save, id) {
  const it = ITEMS.find(i => i.id === id);
  if (!it) return 'missing';
  if (it.price && !save.owned.includes(id)) { if (save.coins < it.price) return 'poor'; save.coins -= it.price; save.owned.push(id); save[it.kind] = id; return 'bought'; }
  save[it.kind] = id; return 'worn';
}
