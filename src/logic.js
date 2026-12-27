// Pure learning logic: no graphics, so it can be tested with `node --test`.
// The youngest group was added last, so it is number 3; AGE_ORDER is the order on screen.
export const AGES = ['10-11', '12-13', '14+', '8-9'], AGE_ORDER = [3, 0, 1, 2], YOUNG = 3;
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, a) => a[Math.floor(r() * a.length)];
export function shuffle(a, r = Math.random) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const gcd = (a, b) => b ? gcd(b, a % b) : a, frac = (p, q) => { const g = gcd(p, q); return q === g ? String(p / g) : `${p / g}/${q / g}`; };
const T = '\u00d7', D = '\u00f7', M = '\u2212', neg = n => n < 0 ? M + -n : String(n);

/* ---------- math ---------- */
export const ROADS = Array(4).fill(['Power math', 'Parts and percents', 'Mystery numbers']);
/** Questions for ages 8 and 9: level 0 and 1. From level 2 on they get the first questions of the next group. */
function easy(road, level, k, r) {
  const a = int(r, 2, 9), b = int(r, 3, 9), c = int(r, 12, 48), n = int(r, 13, 39);
  if (road === 0) return level ? k < .5 ? { text: `${a} ${T} ${b} = ?`, answer: a * b, traps: [a * (b - 1), a * (b + 1), a * b + 1], help: [`${a} ${T} ${b - 1} = ${a * (b - 1)}`, `then add ${a}`] } : { text: `${c + n} ${M} ${n} = ?`, answer: c, traps: [c + 10, c - 10, c + 1], help: [`${c + n} ${M} ${n - n % 10} = ${c + n % 10}`, `then take away ${n % 10}`] }
    : k < .5 ? { text: `${c} + ${n} = ?`, answer: c + n, traps: [c + n - 10, c + n + 10, c + n + 1], help: [`${c} + ${n - n % 10} = ${c + n - n % 10}`, `then add ${n % 10}`] } : (() => { const t = pick(r, [2, 3, 4, 5, 10]); return { text: `${t} ${T} ${b} = ?`, answer: t * b, traps: [t * (b - 1), t * (b + 1), t * b + 1], help: [`${b} groups of ${t}`, `${t} ${T} ${b - 1} = ${t * (b - 1)}, then add ${t}`] }; })();
  if (road === 1) { const m = level ? pick(r, [3, 5, 8]) : pick(r, [2, 4, 10]); if (level && k < .4) { const p = pick(r, [[1, 4, 2], [2, 5, 1], [1, 3, 1], [3, 8, 2], [2, 6, 3], [1, 5, 3]]); return { text: `${p[0]}/${p[1]} + ${p[2]}/${p[1]} = ?`, answer: frac(p[0] + p[2], p[1]), traps: [`${p[0] + p[2]}/${p[1] * 2}`, frac(p[0] + p[2] + 1, p[1]), `1/${p[1] + 1}`], help: ['Add the tops', 'The bottom stays the same'] }; } return { text: `1/${m} of ${m * b} = ?`, answer: b, traps: [b + 1, b - 1, b + 2], help: [`Share ${m * b} in ${m} parts`, `${m * b} ${D} ${m} = ${b}`] }; }
  if (k < .5) return level ? { text: `${a} ${T} ? = ${a * b}`, answer: b, traps: [b + 1, b - 1, b + 2], help: [`${a * b} ${D} ${a} = ${b}`] } : { text: `${a} + ? = ${a + c}`, answer: c, traps: [c + 1, c - 1, c + 10], help: [`${a + c} ${M} ${a} = ${c}`] };
  const s = pick(r, level ? [6, 7, 8, 9] : [2, 3, 4, 5, 10]), f = int(r, 1, 9) + (level ? 5 : 0), l = [0, 1, 2, 3].map(i => f + i * s); return { text: l.join(', ') + ', ?', answer: f + 4 * s, traps: [f + 4 * s + 1, f + 4 * s - 1, f + 5 * s], help: [`It goes up by ${s}`, `${l[3]} + ${s} = ${f + 4 * s}`] };
}
/** age 0..2, road 0..2, level 0..3 (rises when it is easy, falls on mistakes); together they set the difficulty, 0..5.
 *  `traps` are the answers real mistakes lead to. `help` lines are shown after a mistake. */
export function makeQuestion(age, road, level, r = Math.random) {
  if (age === YOUNG && level > 1) { age = 0; level -= 2; }
  const d = Math.min(5, age + level), k = r(); let q;
  if (age === YOUNG) q = easy(road, level, k, r); else if (road === 0) {
    const a = int(r, 6, 12), b = int(r, 4, 9), c = int(r, 3, 12);
    if (d === 0) q = k < .55 ? { text: `${a} ${T} ${b} = ?`, answer: a * b, traps: [a * (b - 1), a * (b + 1), a * b + 2], help: [`${a} ${T} ${b - 1} = ${a * (b - 1)}`, `then add ${a}`] } : { text: `${a * b} ${D} ${a} = ?`, answer: b, traps: [b + 1, b - 1, b + 2], help: [`${a} ${T} ? = ${a * b}`] };
    else if (d === 1) q = k < .5 ? { text: `${c} + ${a} ${T} ${b} = ?`, answer: c + a * b, traps: [(c + a) * b, a * b, c + a * b + 10], help: ['Multiply first', `${a} ${T} ${b} = ${a * b}`, `${c} + ${a * b} = ${c + a * b}`] } : { text: `(${c} + ${b}) ${T} 5 = ?`, answer: (c + b) * 5, traps: [c + b * 5, c * 5 + b, (c + b) * 5 + 5], help: ['Brackets first', `${c} + ${b} = ${c + b}`, `${c + b} ${T} 5 = ${(c + b) * 5}`] };
    else if (d === 2) { const x = int(r, 13, 29); q = k < .6 ? { text: `${x} ${T} ${b} = ?`, answer: x * b, traps: [x * b - 10, x * b + 10, x * b + b], help: [`${x - x % 10} ${T} ${b} = ${(x - x % 10) * b}`, `${x % 10} ${T} ${b} = ${x % 10 * b}`, 'Add them'] } : { text: `${a}\u00b2 = ?`, answer: a * a, traps: [a * 2, a * a + a, a * a - a], help: [`${a}\u00b2 = ${a} ${T} ${a}`] }; }
    else if (d === 3) q = k < .5 ? { text: `${a}\u00b2 ${M} ${c} = ?`, answer: a * a - c, traps: [a * 2 - c, (a - c) ** 2, a * a - c + 10], help: [`${a}\u00b2 = ${a * a}`, `${a * a} ${M} ${c} = ${a * a - c}`] } : { text: `${a * b} ${D} ${b} ${T} 3 = ?`, answer: a * 3, traps: [a, a + 3, a * 3 - 3], help: ['Go left to right', `${a * b} ${D} ${b} = ${a}`, `${a} ${T} 3 = ${a * 3}`] };
    else if (d === 4) { const x = int(r, 2, 8), y = int(r, 2, 9); q = k < .5 ? { text: `${x}\u00b2 + ${y}\u00b2 = ?`, answer: x * x + y * y, traps: [(x + y) ** 2, 2 * x + 2 * y, x * x + y * y + x], help: [`${x}\u00b2 = ${x * x}`, `${y}\u00b2 = ${y * y}`, 'Add them'] } : { text: `${a * 10} ${M} ${a} ${T} ${b} = ?`, answer: a * 10 - a * b, traps: [(a * 10 - a) * b, a * 10 - a - b, a * (10 - b) + 10], help: ['Multiply first', `${a} ${T} ${b} = ${a * b}`, `${a * 10} ${M} ${a * b} = ${a * 10 - a * b}`] }; }
    else { const x = int(r, 2, 5), y = int(r, 11, 24), z = int(r, 11, 19); q = k < .5 ? { text: `${x}\u00b3 + ${c} = ?`, answer: x ** 3 + c, traps: [x * 3 + c, x * x + c, x ** 3 + c + x], help: [`${x}\u00b3 = ${x} ${T} ${x} ${T} ${x} = ${x ** 3}`, `then add ${c}`] } : { text: `${y} ${T} ${z} = ?`, answer: y * z, traps: [y * z - y, y * z + 10, y * z + z], help: [`${y} ${T} 10 = ${y * 10}`, `${y} ${T} ${z - 10} = ${y * (z - 10)}`, 'Add them'] }; }
  } else if (road === 1) {
    const u = int(r, 2, 9);
    if (d === 0) { const n = pick(r, [3, 4, 5]), p = int(r, 1, n - 1); q = { text: `${p}/${n} of ${n * u} = ?`, answer: p * u, traps: [u, p * u + p, n * u - p], help: [`1/${n} of ${n * u} = ${u}`, `${u} ${T} ${p} = ${p * u}`] }; }
    else if (d === 1) { const pc = pick(r, [10, 25, 50]), n = u * 20; q = { text: `${pc}% of ${n} = ?`, answer: pc * n / 100, traps: [n - pc, n / 5 === pc * n / 100 ? n / 8 | 0 : n / 5, pc * n / 100 + 5], help: [`${pc}% = ${frac(pc, 100)}`, `${n} ${D} ${100 / pc} = ${pc * n / 100}`] }; }
    else if (d === 2) { const [a, b, c, e] = pick(r, [[1, 2, 1, 4], [1, 2, 3, 8], [1, 4, 3, 8], [1, 3, 1, 6], [2, 3, 1, 6], [2, 5, 1, 10], [1, 2, 1, 8], [1, 5, 3, 10]]), m = e / b; q = { text: `${a}/${b} + ${c}/${e} = ?`, answer: frac(a * m + c, e), traps: [`${a + c}/${b + e}`, frac(a * m + c + 1, e), `${a + c}/${e}`], help: [`${a}/${b} = ${a * m}/${e}`, `${a * m}/${e} + ${c}/${e} = ${a * m + c}/${e}`] }; }
    else if (d === 3) { const pc = pick(r, [20, 30, 40, 60, 75]), n = pc === 75 ? u * 4 : u * 10; q = k < .55 ? { text: `${pc}% of ${n} = ?`, answer: pc * n / 100, traps: [n - pc * n / 100, pc * n / 100 + 4, n / 10 + pc / 10], help: pc === 75 ? [`25% = ${n / 4}`, `${n / 4} ${T} 3 = ${n * .75}`] : [`10% = ${n / 10}`, `${n / 10} ${T} ${pc / 10} = ${pc * n / 100}`] } : (() => { const [f, v] = pick(r, [['3/4', 75], ['2/5', 40], ['3/5', 60], ['7/10', 70], ['1/8', 12.5], ['9/20', 45]]), [x, y] = f.split('/').map(Number); return { text: `${f} = ?%`, answer: v, traps: [x * 10 + y, v + 10, v - 10], help: [`${f} = ${x} ${D} ${y}`, `= ${v / 100}`] }; })(); }
    else if (d === 4) q = k < .5 ? (() => { const [a, b, c, e] = pick(r, [[1, 2, 1, 3], [2, 3, 1, 4], [1, 4, 1, 3], [1, 2, 2, 5], [3, 4, 1, 3], [1, 5, 1, 2]]), n = a * e + c * b, m = b * e; return { text: `${a}/${b} + ${c}/${e} = ?`, answer: frac(n, m), traps: [`${a + c}/${b + e}`, frac(n + 1, m), frac(n - 1, m)], help: [`${a}/${b} = ${a * e}/${m}`, `${c}/${e} = ${c * b}/${m}`, 'Now add the tops'] }; })() : (() => { const n = u * 20; return { text: `15% of ${n} = ?`, answer: n * .15, traps: [n - 15, n * .2, n * .15 + 5], help: [`10% = ${n / 10}`, `5% = ${n / 20}`, 'Add them'] }; })();
    else q = k < .5 ? (() => { const [a, b, c, e] = pick(r, [[2, 3, 3, 4], [3, 5, 5, 6], [4, 7, 1, 2], [3, 8, 2, 3], [5, 6, 2, 5]]); return { text: `${a}/${b} ${T} ${c}/${e} = ?`, answer: frac(a * c, b * e), traps: [`${a + c}/${b + e}`, frac(a * c + 1, b * e), frac(a * e, b * c)], help: [`Tops: ${a} ${T} ${c} = ${a * c}`, `Bottoms: ${b} ${T} ${e} = ${b * e}`] }; })() : (() => { const n = u * 20, pc = pick(r, [10, 20, 25]); return { label: `$${n}, then ${pc}% off`, text: '$ ?', answer: n - n * pc / 100, traps: [n - pc, n * pc / 100, n + n * pc / 100], help: [`${pc}% of ${n} = ${n * pc / 100}`, `${n} ${M} ${n * pc / 100}`] }; })();
  } else {
    const x = int(r, 3, 12), a = int(r, 2, 6), b = int(r, 2, 15);
    const seq = (l, answer, traps, help) => ({ text: l.map(neg).join(', ') + ', ?', answer, traps, help });
    if (d === 0) q = k < .5 ? { label: 'Find x', text: `x + ${b} = ${x + b}`, answer: x, traps: [x + 1, x + b * 2, x - 1], help: [`x = ${x + b} ${M} ${b}`] } : { label: 'Find x', text: `${a}x = ${a * x}`, answer: x, traps: [a * x - a, x + 1, x - 1], help: [`${a}x means ${a} ${T} x`, `${a * x} ${D} ${a} = ${x}`] };
    else if (d === 1) { const s = int(r, 1, 5); q = k < .5 ? seq([s, s * 2, s * 4, s * 8], s * 16, [s * 10, s * 12, s * 14], ['It doubles each time']) : seq([b, b + 4, b + 9, b + 15], b + 22, [b + 21, b + 20, b + 23], ['+4, +5, +6 ...', 'next is +7']); }
    else if (d === 2) q = k < .5 ? { label: 'Find x', text: `${a}x + ${b} = ${a * x + b}`, answer: x, traps: [x + 1, x + b, a * x], help: [`${a}x = ${a * x + b} ${M} ${b} = ${a * x}`, `${a * x} ${D} ${a} = ${x}`] } : { text: `${x} ${M} ${x + b} = ?`, answer: -b, traps: [b, -b - 1, -b + 1], help: [`Go down ${x} to reach 0`, `then ${b} more`] };
    else if (d === 3) { const s = int(r, 1, 6); q = k < .5 ? seq([0, 1, 2, 3].map(i => (s + i) ** 2), (s + 4) ** 2, [(s + 4) ** 2 - 2, (s + 3) ** 2 * 2, (s + 4) ** 2 + 3], [`${s}\u00b2, ${s + 1}\u00b2, ${s + 2}\u00b2 ...`]) : { text: `${neg(-a)} ${T} ${x} = ?`, answer: -a * x, traps: [a * x, x - a, -a * x - a], help: ['One minus sign:', 'the answer is negative']}; }
    else if (d === 4) { const s = int(r, 1, 4), t = int(r, 2, 6), l = [s, t]; while (l.length < 6) l.push(l.at(-1) + l.at(-2)); q = k < .5 ? { label: 'Find x', text: `${a}x ${M} ${b} = ${neg(a * x - b)}`, answer: x, traps: [x + 1, x - 1, x + 2], help: [`${a}x = ${neg(a * x - b)} + ${b} = ${a * x}`, `${a * x} ${D} ${a} = ${x}`] } : seq(l.slice(0, 5), l[5], [l[4] * 2, l[5] + 1, l[5] - 2], ['Add the last two numbers']); }
    else q = k < .5 ? { label: 'Find x', text: `${a}(x + ${b}) = ${a * (x + b)}`, answer: x, traps: [x + b, x + 1, x - 1], help: [`x + ${b} = ${a * (x + b)} ${D} ${a} = ${x + b}`, `x = ${x + b} ${M} ${b}`] } : { text: `${neg(-x)} ${M} ${neg(-b)} = ?`, answer: b - x, traps: [-x - b, x + b, x - b], help: ['Minus a minus is a plus', `${neg(-x)} + ${b} = ${neg(b - x)}`] };
  }
  const show = v => typeof v === 'number' ? neg(v) : v, ans = show(q.answer), opts = new Set([ans]), num = typeof q.answer === 'number', min = num && q.answer >= 0 ? 0 : -999;
  for (const t of shuffle(q.traps, r)) if (opts.size < 3 && (typeof t === 'string' || Number.isInteger(t) && t >= min)) opts.add(show(typeof t === 'string' && t.includes('/') ? frac(...t.split('/').map(Number)) : t));
  for (let i = 1; opts.size < 3; i++) opts.add(num ? show(q.answer + i) : frac(+ans.split('/')[0] + i, +(ans.split('/')[1] ?? 1) + 1));
  return { count: 0, level: d, ...q, answer: ans, options: shuffle([...opts], r), help: { kind: 'lines', list: q.help } };
}

/* ---------- Bubble Bay: solve the clue, then fill in the missing letters ---------- */
export const CLUES = [
  [['VOLCANO', 'A mountain that can erupt'], ['LIBRARY', 'A place full of books to borrow'], ['TREASURE', 'Pirates bury it'], ['ISLAND', 'Land with water all around'], ['SKELETON', 'All the bones in a body'], ['DESERT', 'Very dry, sandy land'], ['CALENDAR', 'It shows days and months'], ['OCTOPUS', 'A sea animal with eight arms'], ['THUNDER', 'The loud part of a storm'], ['ASTRONAUT', 'Someone who works in space'], ['WHISPER', 'To speak very quietly'], ['BALANCE', 'You need it to ride a bike']],
  [['AVALANCHE', 'Snow crashing down a mountain'], ['TELESCOPE', 'It makes the stars look closer'], ['PARACHUTE', 'It slows your fall from a plane'], ['HURRICANE', 'A huge spinning storm'], ['MYSTERY', 'A puzzle for a detective'], ['EQUATOR', 'The line around the middle of Earth'], ['CAMOUFLAGE', 'Colors that help an animal hide'], ['ORCHESTRA', 'Many musicians playing together'], ['LABYRINTH', 'Another word for a maze'], ['VICTORY', 'The opposite of defeat'], ['MIGRATION', 'Birds flying south for winter'], ['SILHOUETTE', 'A dark outline of a shape']],
  [['HYPOTHESIS', 'An idea a scientist tests'], ['CATASTROPHE', 'A sudden, terrible disaster'], ['DEMOCRACY', 'Rule by the people, with votes'], ['PARALLEL', 'Lines that never meet'], ['ARCHITECT', 'A person who designs buildings'], ['METAPHOR', '"Time is a thief" is one'], ['PHENOMENON', 'An amazing event in nature'], ['NOCTURNAL', 'Awake at night'], ['SOVEREIGN', 'Another word for a king or queen'], ['RESILIENT', 'Able to recover quickly'], ['BENEVOLENT', 'Kind and generous'], ['CHRONOLOGY', 'Events in the order they happened']],
  [['DRAGON', 'A monster that breathes fire'], ['PIRATE', 'A sailor who hunts for gold'], ['JUNGLE', 'A hot, wet forest'], ['KNIGHT', 'A soldier in shining armor'], ['MONKEY', 'It swings in the trees'], ['WINTER', 'The coldest season'], ['CASTLE', 'A king and queen live here'], ['ROCKET', 'It flies to space'], ['SPIDER', 'It has eight legs and a web'], ['GARDEN', 'Flowers and vegetables grow here'], ['PENCIL', 'You write and draw with it'], ['BRIDGE', 'You use it to cross a river']],
];
export const pickClues = (age, n = 5, r = Math.random) => shuffle(CLUES[age], r).slice(0, n);
/** Which letters are missing (most vowels go first: they are what people misspell), and the bubbles to choose from. */
export function makeHoles(word, r = Math.random) {
  const all = [...word].map((c, i) => i), vowel = i => 'AEIOUY'.includes(word[i]), n = Math.min(5, Math.ceil(word.length * .55));
  const holes = [...shuffle(all.filter(vowel), r).slice(0, 3)]; for (const i of shuffle(all.filter(i => !vowel(i)), r)) if (holes.length < n) holes.push(i); holes.sort((a, b) => a - b);
  const letters = holes.map(i => word[i]), traps = [...shuffle('AEIOU'.split('').filter(c => !letters.includes(c)), r).slice(0, 2), ...shuffle('SCKTRLNPH'.split('').filter(c => !letters.includes(c)), r)].slice(0, 3);
  return { holes, bubbles: shuffle([...letters, ...traps], r) };
}

/* ---------- small games ---------- */
// Numbers to add up to a target. Some set of them always fits exactly.
export function makeFeed(age, round, r = Math.random) {
  const [lo, hi, big, up] = [[20, 40, 16, 5], [45, 80, 32, 9], [90, 150, 65, 14], [10, 20, 9, 2]][age], target = int(r, lo + round * up, hi + round * up), parts = []; let left = target;
  const n = Math.min(5, Math.max(3, Math.ceil(target / big) + 1)), least = Math.ceil(big / 6);
  for (let i = n; i > 1; i--) { const v = int(r, Math.max(least, left - big * (i - 1)), Math.min(big, left - least * (i - 1))); parts.push(v); left -= v; } parts.push(left);
  while (parts.length < 6) parts.push(int(r, least, big));
  return { target, items: shuffle(parts, r) };
}
/** Lily Hop: twelve hops along a number pattern; each row has one right number. */
export function makeHops(age, level, r = Math.random, n = 12) {
  const d = Math.min(5, age + level), run = (start, step) => { const l = [start]; for (let i = 0; i < n; i++) l.push(step(l[i], i)); return l; }, primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
  const by = b => ({ name: `Count by ${b}`, list: run(b, x => x + b) }), back = (s, b) => ({ name: `Count back by ${b}`, list: run(s, x => x - b) }), odd = (name, list) => ({ name, list });
  const q = pick(r, age === YOUNG ? [[by(2), by(5), by(10), by(3)], [by(4), by(3), back(60, 5)], [by(4), by(6), back(40, 3)], [by(6), by(7), by(8)]][Math.min(3, level)] : [[by(6), by(7), by(8), by(9)], [by(12), by(15), back(100, 7), odd('Find the pattern', run(1, (x, i) => x + i + 1))], [back(150, 12), by(25), odd('Square numbers', run(1, (x, i) => (i + 2) ** 2)), odd('Find the pattern', run(3, (x, i) => x + (i % 2 ? 2 : 7)))], [by(17), odd('Prime numbers', primes.slice(0, n + 1)), back(40, 9)], [odd('Prime numbers', primes.slice(4, n + 5)), odd('Find the pattern', run(2, (x, i) => x + 2 * i + 3)), back(55, 13)], [odd('Prime numbers', primes.slice(4, n + 5)), by(19), odd('Add the last two', (() => { const l = [1, 2]; while (l.length <= n) l.push(l.at(-1) + l.at(-2)); return l; })())]][d]);
  q.rows = q.list.slice(1).map((v, i) => { const o = new Set([v]), step = v - q.list[i]; for (const w of shuffle([v + 1, v - 1, v + 2, v + 10, v - 2, v + (Math.abs(step) > 3 ? Math.sign(step) * 3 : 4)], r)) if (o.size < 3 && !(q.name === 'Prime numbers' && primes.includes(w))) o.add(w); return shuffle([...o], r); });
  return q;
}
/** Word Catch: a rule, words that fit it, and words that do not. */
const R = (label, text, good, bad) => ({ label, text, good: good.split(' '), bad: bad.split(' ') });
const SPELL = (good, bad) => R('Catch the', 'correct spelling', good, bad);
export const RULES = [
  [R('Catch the', 'verbs', 'listen explain arrive believe carry forget choose', 'table purple quickly river gentle pencil happiness'), R('Catch the', 'adjectives', 'brave gentle huge noisy clever ancient sleepy', 'river listen quickly planet arrive music teacher'), R('Words like', 'angry', 'furious mad cross irate annoyed fuming', 'calm proud tired curious brave silly bored'), SPELL('friend because tomorrow beautiful different believe', 'freind becuase tommorow beutiful diffrent beleive')],
  [R('Catch the', 'adverbs', 'quickly silently often never bravely suddenly always', 'friendly lonely silver decide garden ugly family'), R('Words like', 'brave', 'fearless bold daring heroic valiant courageous', 'timid clumsy jealous polite ancient hollow'), SPELL('separate necessary definitely weird calendar receive', 'seperate neccessary definately wierd calender recieve'), R('Opposite of', 'increase', 'decrease shrink reduce lessen dwindle', 'expand grow rise multiply swell')],
  [R('Things you can\u2019t touch', 'ideas', 'freedom justice courage honesty wisdom patience', 'hammer bottle mountain window bridge lemon'), R('Words like', 'persuade', 'convince coax sway urge entice', 'prevent describe abandon observe repair'), SPELL('rhythm embarrass accommodate conscience occurred guarantee', 'rythm embarass accomodate concience occured garantee'), R('Catch the', 'conjunctions', 'because although unless whereas and', 'quickly beautiful himself mountain bravely')],
  [R('Catch the', 'action words', 'run jump climb swim throw dance whisper', 'table green pencil happy river cloud'), R('Words like', 'big', 'huge giant large enormous massive', 'tiny quiet fast sleepy thin'), SPELL('school friend because water people really', 'skool frend becuz watter peeple realy'), R('Catch the', 'animals', 'tiger rabbit eagle dolphin lizard camel', 'window bread guitar castle jacket spoon')],
];
export const makeCatch = (age, r = Math.random) => shuffle(RULES[age], r).slice(0, 3);
/** Match Up: two cards that mean the same thing. */
const DK = s => s.split(', ').map(p => p.split('=')), CAP1 = DK('France=Paris, Japan=Tokyo, Egypt=Cairo, Italy=Rome, Spain=Madrid, Canada=Ottawa, Peru=Lima, Kenya=Nairobi'), PCT = DK('1/2=50%, 1/4=25%, 3/4=75%, 1/5=20%, 1/10=10%, 2/5=40%, 4/5=80%, 3/10=30%'), CHEM = DK('H2O=water, O2=oxygen, NaCl=salt, Fe=iron, Au=gold, He=helium, Ag=silver, Cu=copper');
export const DECKS = [
  [CAP1, PCT, DK('quick=fast, silent=quiet, huge=giant, smart=clever, glad=happy, odd=strange, reply=answer, begin=start'), DK('7 \u00d7 8=56, 6 \u00d7 9=54, 7 \u00d7 7=49, 8 \u00d7 9=72, 12 \u00d7 4=48, 6 \u00d7 7=42, 9 \u00d7 9=81, 8 \u00d7 8=64')],
  [CHEM, PCT, DK('7\u00b2=49, 8\u00b2=64, 9\u00b2=81, 11\u00b2=121, 12\u00b2=144, 15\u00b2=225, 5\u00b2=25, 6\u00b2=36'), DK('fragile=delicate, conceal=hide, vacant=empty, genuine=real, swift=fast, weary=tired, vanish=disappear, timid=shy')],
  [CHEM, DK('Australia=Canberra, Turkey=Ankara, Norway=Oslo, Vietnam=Hanoi, Greece=Athens, Portugal=Lisbon, Morocco=Rabat, Poland=Warsaw'), DK('3/8=0.375, 1/8=0.125, 5/8=0.625, 3/5=0.6, 1/20=0.05, 7/20=0.35, 9/10=0.9, 7/8=0.875'), DK('abundant=plentiful, commence=begin, peculiar=odd, candid=honest, reluctant=unwilling, immense=huge, concise=brief, tranquil=calm')],
  [DK('big=large, happy=glad, fast=quick, small=tiny, shout=yell, begin=start, sick=ill, end=finish'), DK('3 \u00d7 4=12, 5 \u00d7 5=25, 2 \u00d7 9=18, 6 \u00d7 5=30, 4 \u00d7 4=16, 3 \u00d7 7=21, 10 \u00d7 4=40, 2 \u00d7 7=14'), DK('hot=cold, up=down, day=night, wet=dry, open=closed, loud=quiet, young=old, full=empty'), DK('cat=kitten, dog=puppy, cow=calf, frog=tadpole, sheep=lamb, bear=cub, duck=duckling, horse=foal')],
];
export const makePairs = (age, r = Math.random) => shuffle(DECKS[age], r).slice(0, 2).map(d => shuffle(d, r).slice(0, [5, 6, 6, 4][age]));

/* ---------- Gem Blast: chain gems that add up to the target ---------- */
export const gem = (age, r = Math.random) => age === YOUNG ? int(r, 1, 6) : age === 0 ? int(r, 1, 9) : age === 1 ? int(r, 2, 14) : r() < .22 ? -int(r, 1, 9) : int(r, 2, 15);
export const touching = (a, b, cols) => a !== b && Math.abs(a % cols - b % cols) < 2 && Math.abs((a / cols | 0) - (b / cols | 0)) < 2;
/** A target that some chain on the board makes, and that chain (for a hint). Later targets need longer chains. */
export function makeTarget(cells, cols, round, r = Math.random) {
  for (let t = 0; ; t++) { const len = 2 + int(r, round > 1 ? 1 : 0, round > 8 ? 3 : round > 3 ? 2 : 1), path = [int(r, 0, cells.length - 1)]; while (path.length < len) { const o = cells.map((_, i) => i).filter(i => !path.includes(i) && touching(path.at(-1), i, cols)); path.push(pick(r, o)); } const sum = path.reduce((s, i) => s + cells[i], 0); if (sum > 3 || t > 200) return { target: sum, path }; }
}
/** What explodes: the chain; from 4 gems also everything around the last one; from 5 its whole row and column. */
export const blastArea = (chain, cols, total) => { const last = chain.at(-1), n = chain.length; return Array.from({ length: total }, (_, i) => i).filter(i => chain.includes(i) || n >= 4 && touching(i, last, cols) || n >= 5 && (i % cols === last % cols || (i / cols | 0) === (last / cols | 0))); };

/* ---------- Glow Land: five harder games ---------- */
const HOURS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], MINS = { 5: 'oh five', 10: 'ten', 20: 'twenty', 25: 'twenty-five', 35: 'thirty-five', 40: 'forty', 50: 'fifty', 55: 'fifty-five' };
export const clockText = (h, m) => { const s = m === 0 ? `${HOURS[h]} o'clock` : m === 15 ? `quarter past ${HOURS[h]}` : m === 30 ? `half past ${HOURS[h]}` : m === 45 ? `quarter to ${HOURS[h % 12 + 1]}` : `${HOURS[h]} ${MINS[m]}`; return s[0].toUpperCase() + s.slice(1); };
/** Clock Tower: what time is it after (or before) so many minutes? */
export function makeClock(age, round, r = Math.random) {
  for (;;) {
    const t0 = int(r, 0, 143) * 5, [a, b] = [[3, 12], [7, 24], [14, 40], [1, 6]][age], by = int(r, a, b) * 5 * (round > 1 && r() < .5 ? -1 : 1), t = ((t0 + by) % 720 + 720) % 720, at = x => ({ h: (x / 60 | 0) || 12, m: x % 60 }), from = at(t0), to = at(t);
    if (from.h === to.h || from.m === to.m) continue; const n = Math.abs(by), gap = n < 60 ? `${n} min` : `${n / 60 | 0} h${n % 60 ? ` ${n % 60} min` : ''}`;
    return { ...to, from, by, text: `${from.h}:${String(from.m).padStart(2, '0')} ${by < 0 ? M : '+'} ${gap}`, say: clockText(to.h, to.m) };
  }
}
/** Pizza Party: [how much, slices in the pizza]. */
export const PIZZAS = [
  [['1/2', 8], ['3/4', 8], ['2/3', 6], ['1/4', 12], ['50%', 10], ['5/6', 12], ['2/5', 10], ['2/3', 12], ['75%', 8]],
  [['75%', 12], ['2/3', 12], ['1/4 + 1/2', 8], ['40%', 10], ['1 \u2212 3/8', 8], ['0.5', 12], ['1/3 + 1/6', 12], ['1 \u2212 1/4', 12], ['1/5 + 1/2', 10]],
  [['0.75', 12], ['30%', 10], ['1/2 + 1/3', 12], ['3/8 + 1/4', 8], ['1 \u2212 5/12', 12], ['1/4 + 1/6', 12], ['3/4 \u2212 1/3', 12], ['2/5 + 1/2', 10], ['2/3 \u2212 1/4', 12]],
  [['1/2', 8], ['1/4', 8], ['1/2', 6], ['3/4', 8], ['1/3', 6], ['1/2', 10], ['2/3', 6], ['1/4', 12], ['1/5', 10]],
];
export const worth = s => s.split(' ').reduce(([v, op], w) => w === '+' || w === M ? [v, w] : [v + (op === M ? -1 : 1) * (w.endsWith('%') ? parseFloat(w) / 100 : w.includes('/') ? w.split('/')[0] / w.split('/')[1] : +w), op], [0, '+'])[0];
export function makePizza(age, round, r = Math.random) { const [text, n] = PIZZAS[age][round * 2 - (round ? int(r, 0, 1) : 0)]; return { n, text, need: Math.round(worth(text) * n) }; }
/** Word Train: each sentence has two words that do not belong. */
export const SENTENCES = [
  [['Their dog chased its tail around the yard', 'there it\u2019s'], ['The brave explorer crossed a frozen river', 'freeze crossing'], ['My sister plays the piano better than me', 'then plaid'], ['We were too tired to finish our game', 'where are'], ['A rainbow appeared after the heavy storm', 'appear heavily'], ['Nobody knew what was inside the box', 'new were'], ['You\u2019re going to need a bigger boat', 'your gone']],
  [['Although it was late, nobody wanted to leave', 'later wanting'], ['Scientists discovered a new planet last year', 'knew discovering'], ['She has never seen such a strange creature', 'saw have'], ['Neither of the twins likes spicy food', 'like either'], ['The weather is worse than it was yesterday', 'whether then'], ['He should have checked the map first', 'of checking'], ['They\u2019re waiting for us outside the stadium', 'there wait']],
  [['If I were braver, that would be easy', 'was been'], ['The committee accepted all of her proposals', 'excepted proposal'], ['Whoever broke this window must pay for it', 'whomever broken'], ['Losing the final match did not affect them', 'loosing effect'], ['Despite the danger, they continued their journey', 'although there'], ['Fewer people visit the museum in winter', 'less visits'], ['The principal praised us for our honesty', 'principle praising']],
  [['The cat is asleep on my sofa', 'sleeping an'], ['We played football in the park', 'play inn'], ['My brother has a new bike', 'have knew'], ['Can you see the big rainbow', 'sea bigger'], ['She ate two slices of cake', 'eight eat'], ['The frog jumped into a pond', 'jumping are'], ['It is too cold to swim', 'two colder']],
];
export function makeTrain(age, [text, extra], r = Math.random) { const words = text.split(' '); return { text, words, mix: shuffle([...words, ...extra.split(' ')], r) }; }
// Opposites: [word, opposite, what Mango acts out]
export const OPPOSITES = [
  [['enormous', 'tiny', 'size'], ['above', 'below', 'high'], ['rapid', 'sluggish', 'speed'], ['boiling', 'freezing', 'heat'], ['cheerful', 'gloomy', 'mood'], ['sunrise', 'sunset', 'sky'], ['forward', 'backward', 'turn'], ['nearby', 'distant', 'dist'], ['soaked', 'dry', 'rain'], ['booming', 'silent', 'noise']],
  [['gigantic', 'miniature', 'size'], ['ascend', 'descend', 'high'], ['swift', 'sluggish', 'speed'], ['scorching', 'frigid', 'heat'], ['delighted', 'miserable', 'mood'], ['dawn', 'dusk', 'sky'], ['advance', 'retreat', 'turn'], ['nearby', 'remote', 'dist'], ['drenched', 'parched', 'rain'], ['deafening', 'silent', 'noise']],
  [['colossal', 'minuscule', 'size'], ['soar', 'plummet', 'high'], ['hasty', 'leisurely', 'speed'], ['sweltering', 'frigid', 'heat'], ['jubilant', 'dejected', 'mood'], ['luminous', 'dim', 'sky'], ['advance', 'retreat', 'turn'], ['adjacent', 'remote', 'dist'], ['humid', 'arid', 'rain'], ['deafening', 'hushed', 'noise']],
  [['huge', 'tiny', 'size'], ['above', 'below', 'high'], ['fast', 'slow', 'speed'], ['hot', 'cold', 'heat'], ['happy', 'sad', 'mood'], ['day', 'night', 'sky'], ['forward', 'backward', 'turn'], ['near', 'far', 'dist'], ['wet', 'dry', 'rain'], ['loud', 'quiet', 'noise']],
];
export function makeFlip(age, pair, r = Math.random) {
  const list = OPPOSITES[age], side = r() < .5 ? 0 : 1, wrong = shuffle(list.filter(p => p !== pair), r).slice(0, 3).map(p => p[r() < .5 ? 0 : 1]);
  return { show: pair[side], answer: pair[1 - side], act: pair[2], side, options: shuffle([pair[1 - side], ...wrong], r) };
}
/** Singing Mushrooms: one tune that grows. */
export const TUNES = [{ keys: 4, len: [3, 4, 5, 6, 7] }, { keys: 5, len: [4, 5, 6, 7, 8] }, { keys: 5, len: [5, 6, 7, 8, 10] }, { keys: 4, len: [2, 3, 4, 5, 6] }];
export function makeTune(age, r = Math.random) { const { keys, len } = TUNES[age], out = []; while (out.length < len.at(-1)) { const n = r() * keys | 0; if (n !== out.at(-1)) out.push(n); } return out; }

const item = (kind, id, name, price, from) => ({ kind, id, name, price, from }); // from: a prize, not for sale
export const ITEMS = [
  item('hat', 'none', 'No hat', 0), item('hat', 'propeller', 'Whirly cap', 300), item('hat', 'flowers', 'Flower ring', 600), item('hat', 'wizard', 'Star wizard', 1000), item('hat', 'phones', 'Headphones', 1600), item('hat', 'crown', 'Royal crown', 2400), item('hat', 'space', 'Space helmet', 4000), item('hat', 'unicorn', 'Unicorn', 7000),
  item('fur', 'mango', 'Mango', 0), item('fur', 'berry', 'Berry', 400), item('fur', 'ocean', 'Ocean', 800), item('fur', 'snow', 'Snow', 1400), item('fur', 'rainbow', 'Rainbow', 3000), item('fur', 'galaxy', 'Galaxy', 6000), item('fur', 'gold', 'Pure gold', 10000), item('fur', 'glow', 'Glow', 0, 'chest'), item('fur', 'magma', 'Magma', 15000), item('fur', 'neon', 'Neon', 30000), item('hat', 'halo', 'Angel halo', 9000), item('hat', 'storm', 'Storm crown', 25000), item('hat', 'pirate', 'Pirate hat', 0, 'quest'), item('hat', 'dino', 'Dino hood', 0, 'quest'), item('hat', 'champ', 'Champion', 0, 'party'), item('pet', 'star', 'Star dragon', 0, 'party'),
  item('pet', 'nopet', 'No pet', 0), item('pet', 'teal', 'Teal', 1200), item('pet', 'ruby', 'Ruby', 2400), item('pet', 'violet', 'Violet', 4400), item('pet', 'golden', 'Golden', 8000),
  ...[['mint', 'Mint'], ['ice', 'Icy'], ['candy', 'Candy'], ['lava', 'Blaze'], ['shadow', 'Shadow'], ['rainbow', 'Rainbow']].map(([id, n]) => item('pet', id, n, 0, 'egg')),
  item('wings', 'nowings', 'No wings', 0), item('wings', 'bee', 'Bee', 1800), item('wings', 'butterfly', 'Butterfly', 4500), item('wings', 'angel', 'Angel', 9000), item('wings', 'dragon', 'Dragon', 18000), item('wings', 'stars', 'Star wings', 0, 'quest'),
  item('trail', 'notrail', 'No trail', 0), item('trail', 'bubbles', 'Bubbles', 1200), item('trail', 'hearts', 'Hearts', 2500), item('trail', 'fire', 'Fire', 6000), item('trail', 'rainbowt', 'Rainbow', 10000), item('trail', 'lightning', 'Lightning', 20000), item('trail', 'snowt', 'Snow', 0, 'quest'), item('trail', 'magic', 'Magic', 0, 'quest'),
  item('ride', 'noride', 'On foot', 0), item('ride', 'cloud', 'Cloud', 8000), item('ride', 'ufo', 'Flying saucer', 22000), item('ride', 'bigdragon', 'Dragon', 50000), item('ride', 'board', 'Hover board', 0, 'quest'),
];
/** 0 common, 1 rare, 2 epic, 3 legendary. */
export const RARITY = ['Common', 'Rare', 'Epic', 'Legendary'], rarity = i => i.from ? i.id === 'rainbow' || i.from === 'party' ? 3 : 2 : i.price >= 15000 ? 3 : i.price >= 5000 ? 2 : i.price >= 2000 ? 1 : 0;
/** The surprise box after every win: mostly coins, now and then a jackpot or something to wear. */
export function openBox(save, stars, r = Math.random, luck = 1) {
  const k = r(), left = ITEMS.filter(i => i.price && i.price <= 2500 && !save.owned.includes(i.id));
  if (k < .04 * luck && left.length) { const it = pick(r, left); save.owned.push(it.id); return { kind: 'item', id: it.id, name: it.name }; }
  const jack = k < .12 * luck, coins = Math.round((jack ? 250 : k < .35 ? int(r, 50, 80) : int(r, 15, 25) + stars * 5) * (jack ? 1 : luck)); save.coins += coins; return { kind: jack ? 'jackpot' : 'coins', coins };
}
export function buy(save, id) {
  const it = ITEMS.find(i => i.id === id);
  if (!it) return 'missing';
  if (it.from && !save.owned.includes(id)) return 'locked';
  if (it.price && !save.owned.includes(id)) { if (save.coins < it.price) return 'poor'; save.coins -= it.price; save.owned.push(id); save[it.kind] = id; return 'bought'; }
  save[it.kind] = id; return 'worn';
}
