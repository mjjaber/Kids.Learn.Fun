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
    if (road === 0) { const n = int(r, 1, [5, 8, 10, 12][level]); q = { text: '', count: n, say: 'How many stars?', answer: n, help: { kind: 'count', a: n } }; }
    else if (road === 1) q = add([5, 7, 10, 12][level]);
    else if (r() < .5) q = steps(1, int(r, 1, [4, 7, 10, 16][level]));
    else { const top = [9, 12, 20, 30][level], o = shuffle(Array.from({ length: top }, (_, i) => i + 1), r).slice(0, 3); return { text: 'Biggest?', say: 'Which number is the biggest?', answer: Math.max(...o), count: 0, options: o, help: { kind: 'compare', list: o } }; }
  } else if (age === 1) {
    const top = [12, 16, 20, 20][level];
    if (road === 0) q = add(top);
    else if (road === 1) { const a = int(r, 3, top), b = int(r, 1, a - 1); q = { text: `${a} \u2212 ${b} = ?`, say: `${a} minus ${b}`, answer: a - b, help: { kind: 'sub', a, b } }; }
    else if (level > 1 && r() < .35) { const a = int(r, 2, 8), b = int(r, 2, 6), c = int(r, 1, 6); q = { text: `${a} + ${b} + ${c} = ?`, say: 'Add them all!', answer: a + b + c, help: { kind: 'add', a, b, c } }; }
    else if (r() < .55) { const a = int(r, 1, top - 2), b = int(r, 1, top - a); q = { text: `${a} + ? = ${a + b}`, say: `${a} plus what makes ${a + b}?`, answer: b, help: { kind: 'missing', a, b } }; }
    else { const by = pick(r, [[2, 10], [2, 5, 10], [3, 4, 5], [3, 4, 6]][level]); q = steps(by, by * int(r, 1, 4)); }
  } else {
    const t = [6, 8, 10, 12][level], a = int(r, 2, t), b = int(r, 2, Math.min(t + 1, 12));
    if (road === 0) q = { text: `${a} \u00d7 ${b} = ?`, say: `${a} times ${b}`, answer: a * b, help: { kind: 'times', a, b } };
    else if (road === 1) q = { text: `${a * b} \u00f7 ${a} = ?`, say: `${a * b} shared by ${a}`, answer: b, help: { kind: 'times', a, b } };
    else if (level && r() < .35) { const x = int(r, 2, 9), y = int(r, 2, 6), c = int(r, 1, 10); q = { text: `${x} \u00d7 ${y} + ${c} = ?`, say: 'Times first, then add!', answer: x * y + c, help: { kind: 'two', a: x, b: y, c } }; }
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
// Two words of the next size up keep it from getting too easy.
export const pickWords = (age, n = 5, r = Math.random) => { const more = age < 2 ? 2 : 0; return [...shuffle(WORDS[age], r).slice(0, n - more), ...shuffle(WORDS[age + 1] ?? [], r).slice(0, more)]; };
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
// Twelve hops counting in steps; each row has one right number.
export function makeHops(age, level, r = Math.random, n = 12) {
  const by = pick(r, [[[1], [1, 2], [2], [2, 10]], [[2, 10], [2, 5, 10], [3, 4, 5], [3, 4, 6]], [[3, 4, 5], [4, 6, 9], [6, 7, 8], [7, 8, 9]]][age][Math.min(level, 3)]), start = by === 1 ? int(r, 1, [3, 10, 20][age]) : by;
  const rows = Array.from({ length: n }, (_, i) => { const v = start + by * (i + 1), o = new Set([v]), near = by === 1 ? [-2, 1, 2, 3] : [1, -1, by, 2]; while (o.size < 3) { const q = v + pick(r, near); if (q > 0) o.add(q); } return shuffle([...o], r); });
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
// Prices run from a few games to a long-term dream.
/* ---------- Glow Land: five harder games ---------- */
const HOURS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], MINS = { 5: 'oh five', 10: 'ten', 20: 'twenty', 25: 'twenty-five', 35: 'thirty-five', 40: 'forty', 50: 'fifty', 55: 'fifty-five' };
export const clockText = (h, m) => { const s = m === 0 ? `${HOURS[h]} o'clock` : m === 15 ? `quarter past ${HOURS[h]}` : m === 30 ? `half past ${HOURS[h]}` : m === 45 ? `quarter to ${HOURS[h % 12 + 1]}` : `${HOURS[h]} ${MINS[m]}`; return s[0].toUpperCase() + s.slice(1); };
/** Clock Tower: whole hours, then quarters, then every five minutes. */
export function makeClock(age, round, last, r = Math.random) {
  let h; do h = 1 + (r() * 12 | 0); while (h === last);
  const m = age === 0 ? 0 : age === 1 ? [0, 30, 30, 15, 45][round] : [30, 45, 5, 5, 5][round] === 5 ? 5 * (1 + (r() * 11 | 0)) : [30, 45][round]; return { h, m, say: clockText(h, m) };
}
const FRAC = { '1/2': 'half', '1/3': 'one third', '2/3': 'two thirds', '1/4': 'one quarter', '3/4': 'three quarters', '1/5': 'one fifth', '2/5': 'two fifths', '3/5': 'three fifths', '1/6': 'one sixth', '5/6': 'five sixths', '3/8': 'three eighths', '5/8': 'five eighths' };
/** Pizza Party: count slices, then fractions, then fractions of a pizza cut smaller. */
export const PIZZAS = [
  [['n', 6], ['n', 6], ['n', 8], ['1/2', 4], ['1/2', 2], ['1/2', 6]],
  [['1/2', 2], ['1/4', 4], ['3/4', 4], ['1/3', 3], ['2/3', 3], ['1/2', 4], ['1/2', 6], ['1/2', 8]],
  [['3/4', 4], ['2/3', 3], ['3/8', 8], ['5/6', 6], ['2/5', 5], ['1/4', 8], ['3/4', 8], ['2/3', 6], ['1/3', 6], ['1/2', 10], ['3/5', 5]],
];
const PRANGE = [[[0, 1], [0, 2], [2, 3], [3, 5], [3, 6]], [[0, 1], [1, 3], [2, 5], [3, 5], [5, 8]], [[0, 2], [2, 5], [2, 5], [5, 9], [6, 11]]];
export function makePizza(age, round, r = Math.random) {
  const [a, b] = PRANGE[age][round], [f, n] = PIZZAS[age][a + (r() * (b - a) | 0)];
  if (f === 'n') { const need = 2 + (r() * (n - 3) | 0); return { n, need, text: String(need), say: `${need} slices, please!` }; }
  const [p, q] = f.split('/').map(Number), w = FRAC[f]; return { n, need: n * p / q, p, q, text: f, say: `${w[0].toUpperCase() + w.slice(1)} of the pizza, please!` };
}
export const SENTENCES = [
  ['I can run', 'We like cake', 'You can jump', 'The dog is big', 'I see a bird', 'My hat is red', 'The sun is hot', 'We play a game'],
  ['The frog can jump high', 'We play in the park', 'She has a blue ball', 'My dog can run fast', 'I want a big cookie', 'Birds fly in the sky', 'He rides a red bike', 'The bear is very sleepy'],
  ['The brave knight climbed a tall mountain', 'My sister baked some cookies for us', 'A tiny mouse ran under the table', 'We watched the stars shine last night', 'The rocket flew past a bright moon', 'He quickly packed his bag for school', 'Our teacher told a funny story today'],
];
export const EXTRA = [[], ['green', 'under', 'sing', 'happy'], ['loudly', 'purple', 'behind', 'never']];
/** Word Train: words in a muddle. Older players get one word that does not belong. */
export function makeTrain(age, text, r = Math.random) {
  const words = text.split(' '), pool = [...words, ...(age ? shuffle(EXTRA[age], r).slice(0, 1) : [])]; let mix; do mix = shuffle(pool, r); while (words.every((w, i) => mix[i] === w)); return { words, mix };
}
// Opposites: [word, opposite, what Mango acts out]
export const OPPOSITES = [
  [['big', 'small', 'size'], ['up', 'down', 'high'], ['fast', 'slow', 'speed'], ['hot', 'cold', 'heat'], ['happy', 'sad', 'mood'], ['day', 'night', 'sky'], ['front', 'back', 'turn'], ['near', 'far', 'dist']],
  [['large', 'little', 'size'], ['high', 'low', 'high'], ['quick', 'slow', 'speed'], ['hot', 'cold', 'heat'], ['smiling', 'crying', 'mood'], ['light', 'dark', 'sky'], ['front', 'back', 'turn'], ['near', 'far', 'dist'], ['wet', 'dry', 'rain'], ['loud', 'quiet', 'noise']],
  [['enormous', 'tiny', 'size'], ['above', 'below', 'high'], ['speedy', 'sluggish', 'speed'], ['boiling', 'freezing', 'heat'], ['cheerful', 'gloomy', 'mood'], ['sunrise', 'sunset', 'sky'], ['forward', 'backward', 'turn'], ['nearby', 'distant', 'dist'], ['soaked', 'dry', 'rain'], ['booming', 'silent', 'noise']],
];
export function makeFlip(age, pair, r = Math.random) {
  const list = OPPOSITES[age], side = r() < .5 ? 0 : 1, wrong = shuffle(list.filter(p => p !== pair), r).slice(0, age ? 2 : 1).map(p => p[r() < .5 ? 0 : 1]);
  return { show: pair[side], answer: pair[1 - side], act: pair[2], side, options: shuffle([pair[1 - side], ...wrong], r) };
}
/** Singing Mushrooms: one tune that grows. */
export const TUNES = [{ keys: 3, len: [1, 2, 3, 3, 4] }, { keys: 4, len: [2, 3, 4, 5, 6] }, { keys: 5, len: [3, 4, 5, 6, 7] }];
export function makeTune(age, r = Math.random) { const { keys, len } = TUNES[age], out = []; while (out.length < len.at(-1)) { const n = r() * keys | 0; if (n !== out.at(-1)) out.push(n); } return out; }

const item = (kind, id, name, price, from) => ({ kind, id, name, price, from }); // from: a prize, not for sale
export const ITEMS = [
  item('hat', 'none', 'No hat', 0), item('hat', 'propeller', 'Whirly cap', 300), item('hat', 'flowers', 'Flower ring', 600), item('hat', 'wizard', 'Star wizard', 1000), item('hat', 'phones', 'Headphones', 1600), item('hat', 'crown', 'Royal crown', 2400), item('hat', 'space', 'Space helmet', 4000), item('hat', 'unicorn', 'Unicorn', 7000),
  item('fur', 'mango', 'Mango', 0), item('fur', 'berry', 'Berry', 400), item('fur', 'ocean', 'Ocean', 800), item('fur', 'snow', 'Snow', 1400), item('fur', 'rainbow', 'Rainbow', 3000), item('fur', 'galaxy', 'Galaxy', 6000), item('fur', 'gold', 'Pure gold', 10000), item('fur', 'glow', 'Glow', 0, 'chest'),
  item('pet', 'nopet', 'No pet', 0), item('pet', 'teal', 'Teal', 1200), item('pet', 'ruby', 'Ruby', 2400), item('pet', 'violet', 'Violet', 4400), item('pet', 'golden', 'Golden', 8000),
];
/** The surprise box after every win: mostly coins, now and then a jackpot or something to wear. */
export function openBox(save, stars, r = Math.random) {
  const k = r(), left = ITEMS.filter(i => i.price && i.price <= 2000 && !save.owned.includes(i.id));
  if (k < .04 && left.length) { const it = pick(r, left); save.owned.push(it.id); return { kind: 'item', id: it.id, name: it.name }; }
  const coins = k < .12 ? 100 : k < .35 ? int(r, 30, 45) : int(r, 8, 14) + stars * 3; save.coins += coins; return { kind: coins === 100 ? 'jackpot' : 'coins', coins };
}
export function buy(save, id) {
  const it = ITEMS.find(i => i.id === id);
  if (!it) return 'missing';
  if (it.from && !save.owned.includes(id)) return 'locked';
  if (it.price && !save.owned.includes(id)) { if (save.coins < it.price) return 'poor'; save.coins -= it.price; save.owned.push(id); save[it.kind] = id; return 'bought'; }
  save[it.kind] = id; return 'worn';
}
