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
// age 0..2, level 0..3 (rises on streaks, falls on mistakes)
export function makeQuestion(age, level, r = Math.random) {
  let text, say, answer, count = 0;
  if (age === 0) {
    if (level < 2) { answer = int(r, 1, level ? 9 : 5); count = answer; text = ''; say = 'How many stars?'; }
    else { const a = int(r, 1, level === 2 ? 4 : 5), b = int(r, 1, level === 2 ? 3 : 5); answer = a + b; text = `${a} + ${b}`; say = `${a} plus ${b}`; }
  } else if (age === 1) {
    const top = [10, 14, 18, 20][level];
    if (r() < .55) { const a = int(r, 2, top - 2), b = int(r, 1, top - a); answer = a + b; text = `${a} + ${b}`; say = `${a} plus ${b}`; }
    else { const a = int(r, 4, top), b = int(r, 1, a - 1); answer = a - b; text = `${a} − ${b}`; say = `${a} minus ${b}`; }
  } else {
    const k = r();
    if (k < .55) { const a = int(r, 2, [5, 7, 9, 12][level]), b = int(r, 2, [5, 8, 10, 12][level]); answer = a * b; text = `${a} × ${b}`; say = `${a} times ${b}`; }
    else if (k < .75) { const b = int(r, 2, [4, 6, 9, 12][level]), q = int(r, 2, 10); answer = q; text = `${b * q} ÷ ${b}`; say = `${b * q} divided by ${b}`; }
    else { const a = int(r, 11, [30, 50, 70, 90][level]), b = int(r, 5, [20, 30, 50, 90][level]); answer = a + b; text = `${a} + ${b}`; say = `${a} plus ${b}`; }
  }
  // Wrong options are near misses, the way real mistakes look.
  const opts = new Set([answer]);
  const near = answer > 20 ? [-10, 10, -2, 2, -1, 1] : [-1, 1, -2, 2, 3];
  while (opts.size < 3) { const v = answer + pick(r, near); if (v >= (age === 0 ? 1 : 0)) opts.add(v); }
  return { text, say, answer, count, options: shuffle([...opts], r) };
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

/* ---------- light puzzle ---------- */
// Board cells: null | {t:'m',o:0|1} mirror ('/' or '\') | {t:'g'} crystal | {t:'r'} rock
export function trace(b) {
  let { x, y } = b.lamp, dx = 1, dy = 0;
  const pts = [[x, y]], hit = new Set(), seen = new Set();
  for (;;) {
    x += dx; y += dy;
    if (x < 0 || y < 0 || x >= b.w || y >= b.h) { pts.push([x - dx * .45, y - dy * .45]); break; }
    const k = [x, y, dx, dy].join(); if (seen.has(k)) { pts.push([x, y]); break; } seen.add(k);
    const c = b.cells[y][x];
    if (!c) continue;
    if (c.t === 'r') { pts.push([x - dx * .4, y - dy * .4]); break; }
    if (c.t === 'g') hit.add(x + ',' + y);
    if (c.t === 'm') { pts.push([x, y]); [dx, dy] = c.o ? [dy, dx] : [-dy, -dx]; }
  }
  const goals = []; b.cells.forEach((row, yy) => row.forEach((c, xx) => c?.t === 'g' && goals.push(xx + ',' + yy)));
  return { pts, hit, solved: goals.every(g => hit.has(g)) };
}
export function makeBoard(age, round, r = Math.random) {
  const [w, h] = [[4, 4], [5, 5], [5, 6]][age], mirrors = 1 + age + round, goalsN = Math.min(1 + Math.floor((age + round) / 2), 3);
  for (let tries = 0; tries < 20000; tries++) {
    const cells = Array.from({ length: h }, () => Array(w).fill(null)), used = new Set();
    const b = { w, h, cells, lamp: { x: -1, y: int(r, 0, h - 1) } };
    let x = -1, y = b.lamp.y, dx = 1, dy = 0, ok = true; const straight = [];
    for (let m = 0; m <= mirrors && ok; m++) {
      const len = m === 0 ? int(r, 1, w) : int(r, 1, 4), leg = [];
      for (let s = 0; s < len; s++) {
        x += dx; y += dy;
        if (x < 0 || y < 0 || x >= w || y >= h || used.has(x + ',' + y)) { ok = false; break; }
        used.add(x + ',' + y); leg.push([x, y]);
      }
      if (!ok) break;
      if (m === mirrors) { cells[y][x] = { t: 'g' }; leg.pop(); straight.push(...leg); break; }
      leg.pop(); straight.push(...leg);
      const o = r() < .5 ? 0 : 1; cells[y][x] = { t: 'm', o };
      [dx, dy] = o ? [dy, dx] : [-dy, -dx];
    }
    if (!ok) continue;
    const extra = goalsN - 1; if (straight.length < extra) continue;
    shuffle(straight, r).slice(0, extra).forEach(([gx, gy]) => { cells[gy][gx] = { t: 'g' }; });
    const free = []; for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (!used.has(xx + ',' + yy)) free.push([xx, yy]);
    shuffle(free, r).slice(0, age + round).forEach(([fx, fy], i) => { cells[fy][fx] = i % 2 ? { t: 'm', o: r() < .5 ? 0 : 1 } : { t: 'r' }; });
    if (!trace(b).solved) continue;
    const path = cells.flat().filter(c => c?.t === 'm');
    for (let s = 0; s < 12; s++) { path.forEach(c => { if (r() < .6) c.o ^= 1; }); if (!trace(b).solved) return b; }
  }
  throw new Error('no board');
}

/* ---------- shop ---------- */
export const ITEMS = [
  { id: 'none', kind: 'hat', name: 'No hat', price: 0 },
  { id: 'propeller', kind: 'hat', name: 'Whirly cap', price: 20 },
  { id: 'wizard', kind: 'hat', name: 'Star wizard', price: 45 },
  { id: 'crown', kind: 'hat', name: 'Royal crown', price: 70 },
  { id: 'space', kind: 'hat', name: 'Space helmet', price: 100 },
  { id: 'mango', kind: 'fur', name: 'Mango', price: 0 },
  { id: 'berry', kind: 'fur', name: 'Berry', price: 20 },
  { id: 'ocean', kind: 'fur', name: 'Ocean', price: 35 },
  { id: 'snow', kind: 'fur', name: 'Snow', price: 50 },
  { id: 'rainbow', kind: 'fur', name: 'Rainbow', price: 120 },
];
export function buy(save, id) {
  const it = ITEMS.find(i => i.id === id);
  if (!it) return 'missing';
  if (!save.owned.includes(id)) { if (save.coins < it.price) return 'poor'; save.coins -= it.price; save.owned.push(id); save[it.kind] = id; return 'bought'; }
  save[it.kind] = id; return 'worn';
}
