import test from 'node:test';
import assert from 'node:assert/strict';
import { makeQuestion, CLUES, makeHoles, makeFeed, makeHops, RULES, DECKS, makePairs, gem, makeTarget, touching, blastArea, buy, openBox, makeClock, makePizza, PIZZAS, worth, makeTrain, makeFlip, makeTune, SENTENCES, OPPOSITES, TUNES } from '../src/logic.js';
import { findPath, clearLine, isFree } from '../src/path.js';

const val = s => { s = String(s).replaceAll('\u2212', '-'); return s.includes('/') ? s.split('/')[0] / s.split('/')[1] : +s; };
const calc = t => eval(t.replaceAll('\u2212', '-').replaceAll('\u00d7', '*').replaceAll('\u00f7', '/').replace(/(\d+)\u00b2/g, '($1**2)').replace(/(\d+)\u00b3/g, '($1**3)').replace(/([\d.]+)% of/g, '($1/100) of').replace(/(\d+\/\d+) of/g, '($1) of').replace(/ of /g, '*').replace(/(\d)([x(])/g, '$1*$2').replace(/- -/g, '- 0 -').replace(/^(\S+) - 0 -(\d+)/, '$1 + $2'));
test('every math question has one right answer among three different options', () => {
  for (let age = 0; age < 3; age++) for (let road = 0; road < 3; road++) for (let lv = 0; lv < 4; lv++) for (let i = 0; i < 1500; i++) {
    const q = makeQuestion(age, road, lv), where = JSON.stringify(q), a = val(q.answer);
    assert.equal(new Set(q.options.map(val)).size, 3, where); assert.ok(q.options.includes(q.answer), where); assert.ok(q.options.every(o => Number.isFinite(val(o)) && o.length < 6), where); assert.ok(q.help.list.length, where);
    if (q.label === 'Find x') { const [l, r] = q.text.split('='); for (const o of q.options) assert.equal(calc(l.replace(/x/, `(${val(o)})`).replace(/(\d)\(/, '$1*(')) === val(r.trim()), o === q.answer, where); }
    else if (q.text === '$ ?') { const [, n, p] = q.label.match(/\$(\d+), then (\d+)%/); assert.equal(a, n - n * p / 100, where); }
    else if (q.text.endsWith('?%')) assert.ok(Math.abs(calc(q.text.split('=')[0]) * 100 - a) < 1e-9, where);
    else if (q.text.includes('=')) assert.ok(Math.abs(calc(q.text.split('=')[0]) - a) < 1e-9, where + calc(q.text.split('=')[0]));
    else assert.equal(q.text.split(',').length, 6 - (q.text.split(',').length === 5 ? 1 : 0), where);
  }
});
test('spelling: the bubbles always hold every missing letter', () => {
  for (const [w, clue] of CLUES.flat()) for (let i = 0; i < 60; i++) { const { holes, bubbles } = makeHoles(w), left = [...bubbles]; assert.ok(holes.length >= 3 && holes.length < w.length && holes.every((h, k) => !k || h > holes[k - 1]), w); for (const h of holes) { const k = left.indexOf(w[h]); assert.ok(k >= 0); left.splice(k, 1); } assert.equal(left.length, 2); assert.ok(!clue.toUpperCase().includes(w)); }
});
test('Hungry Monster and Lily Hop can always be won', () => {
  for (let age = 0; age < 3; age++) for (let round = 0; round < 6; round++) for (let i = 0; i < 500; i++) {
    const f = makeFeed(age, round); assert.equal(f.items.length, 6); assert.ok(f.items.every(v => v > 0), JSON.stringify(f)); let ok = false; for (let m = 1; m < 64; m++) ok ||= f.items.reduce((s, v, k) => s + (m >> k & 1 ? v : 0), 0) === f.target; assert.ok(ok, JSON.stringify(f));
    const h = makeHops(age, round % 4); assert.equal(h.rows.length, 12); assert.ok(h.list.every(v => Number.isInteger(v) && Math.abs(v) < 1000), h.name); h.rows.forEach((o, k) => { assert.equal(new Set(o).size, 3); assert.ok(o.includes(h.list[k + 1])); });
  }
});
test('Word Catch and Match Up have no word on both sides', () => {
  for (const q of RULES.flat()) { assert.ok(q.good.length > 4 && q.bad.length > 4); assert.equal(new Set([...q.good, ...q.bad]).size, q.good.length + q.bad.length, q.text); assert.ok(!q.good.includes(q.text)); }
  for (const d of DECKS.flat()) { assert.equal(d.length, 8); assert.equal(new Set(d.flat()).size, 16, JSON.stringify(d)); }
  for (let age = 0; age < 3; age++) assert.equal(makePairs(age).length, 2);
});
test('Gem Blast always has a chain that makes the target', () => {
  for (let age = 0; age < 3; age++) for (const cols of [5, 6]) for (let i = 0; i < 1500; i++) { const cells = Array.from({ length: 30 }, () => gem(age)), { target, path } = makeTarget(cells, cols, i % 14); assert.ok(path.length > 1 && new Set(path).size === path.length); assert.equal(path.reduce((s, k) => s + cells[k], 0), target); path.slice(1).forEach((k, j) => assert.ok(touching(path[j], k, cols))); const a = blastArea(path, cols, 30); assert.ok(path.every(k => a.includes(k)) && a.length >= path.length && (path.length > 3 || a.length === path.length)); }
});
test('Glow Land games always have an answer', () => {
  for (let age = 0; age < 3; age++) for (let i = 0; i < 3000; i++) {
    const r = i % 5, c = makeClock(age, r), mins = x => x.h % 12 * 60 + x.m; assert.equal((mins(c.from) + c.by + 1440) % 720, mins(c), JSON.stringify(c)); assert.ok(c.h !== c.from.h && c.m !== c.from.m && !c.say.includes('undefined'));
    const p = makePizza(age, r); assert.ok(p.need > 0 && p.need < p.n, JSON.stringify(p));
    const t = makeTrain(age, SENTENCES[age][i % 7]), left = [...t.mix]; for (const w of t.words) { const k = left.indexOf(w); assert.ok(k >= 0); left.splice(k, 1); } assert.ok(left.length === 2 && !left.some(w => t.words.includes(w)), t.text); assert.equal(new Set(t.words.map(w => w.toLowerCase())).size, t.words.length, t.text); assert.ok(t.words.length < 9);
    const f = makeFlip(age, OPPOSITES[age][i % 10]); assert.ok(f.options.includes(f.answer) && !f.options.includes(f.show)); assert.equal(new Set(f.options).size, 4);
    const m = makeTune(age); assert.equal(m.length, TUNES[age].len[4]); assert.ok(m.every((n, j) => n >= 0 && n < TUNES[age].keys && n !== m[j - 1]));
  }
  for (const [t, n] of PIZZAS.flat()) assert.ok(Math.abs(worth(t) * n - Math.round(worth(t) * n)) < 1e-9, t); assert.ok(Math.abs(worth('1/4 + 1/6') - 5 / 12) < 1e-9 && worth('1 \u2212 1/4') === .75 && worth('40%') === .4);
});
test('Mango can walk around the magic door, and to any spot, without touching a solid', () => {
  const inside = (x, z) => Math.hypot(x, z) < 16, solids = [{ x: 0, z: -1.5, r: 1.9 }, { x: -9.3, z: 6.2, r: 3 }, { x: 0, z: -3.6, r: .5 }, { x: 2.3, z: -.8, r: .5 }, { x: -2.3, z: -.8, r: .5 }];
  let blocked = 0; const pt = () => ({ x: Math.random() * 30 - 15, z: Math.random() * 30 - 15 }), check = (a, b) => { const p = findPath(a, b, solids, inside); assert.ok(p.length); let at = a; for (const q of p) { assert.ok(clearLine(at, q, solids, inside, .5)); at = q; } if (p.length > 1) blocked++; return at; };
  const e = check({ x: 0, z: 7 }, { x: 0, z: -8.8 }); assert.ok(Math.hypot(e.x, e.z + 8.8) < .01); assert.equal(blocked, 1);
  for (let i = 0; i < 400; i++) { const a = pt(), b = pt(); if (!isFree(a.x, a.z, solids, inside, .62)) continue; const e = check(a, b); if (isFree(b.x, b.z, solids, inside, .62)) assert.ok(Math.hypot(e.x - b.x, e.z - b.z) < .01); }
});
test('shop never lets coins go below zero or charges twice', () => {
  const s = { coins: 305, owned: ['none'], hat: 'none' };
  assert.equal(buy(s, 'crown'), 'poor'); assert.equal(s.coins, 305);
  assert.equal(buy(s, 'propeller'), 'bought'); assert.equal(s.coins, 5);
  assert.equal(buy(s, 'propeller'), 'worn'); assert.equal(s.coins, 5);
});
test('the surprise box always gives something, and never the same thing twice', () => {
  const s = { coins: 0, owned: [] }, got = { coins: 0, jackpot: 0, item: 0 }; for (let i = 0; i < 20000; i++) { const c = s.coins, b = openBox(s, 1 + i % 3); got[b.kind]++; if (b.id) assert.equal(s.coins, c); else assert.ok(s.coins - c >= 11 && s.coins - c <= 100); }
  assert.equal(new Set(s.owned).size, s.owned.length); assert.ok(s.owned.length > 3 && !s.owned.includes('glow')); assert.ok(got.jackpot > 1000);
});
test('prizes can only be worn once they are won', () => {
  const s = { coins: 9999, owned: [], fur: 'mango' }; assert.equal(buy(s, 'glow'), 'locked'); assert.equal(s.fur, 'mango'); assert.equal(s.coins, 9999); s.owned.push('glow'); assert.equal(buy(s, 'glow'), 'worn');
});
test('every spoken line has a recording', async () => {
  const { voiceLines } = await import('../tools/voice-lines.mjs'), { readFileSync } = await import('node:fs'), lines = voiceLines();
  const missing = Object.entries(lines).flatMap(([pack, l]) => { const have = JSON.parse(readFileSync(new URL(`../voice/${pack}.json`, import.meta.url))); return l.filter(t => !have[t]); });
  assert.deepEqual(missing, []);
});

/* ---------- the three newer islands ---------- */
const L = await import('../src/logic2.js'), many = (n, f) => { for (let age = 0; age < 3; age++) for (let i = 0; i < n; i++) f(age, i); };
test('Snow Slalom, Snowball Fight and True or False: one right side for everything', () => {
  many(300, age => {
    const g = L.makeSlalom(age); assert.equal(g.length, 12); for (const q of g) { assert.equal(new Set(q.opts).size, 3, JSON.stringify(q)); assert.equal(q.opts.filter(o => o === q.right).length, 1); }
    const h = L.makeHunt(age); assert.equal(h.length, 3); for (const q of h) { assert.ok(q.good.length >= 4 && q.bad.length >= 4, q.text); assert.equal(new Set([...q.good, ...q.bad]).size, q.good.length + q.bad.length, q.text); }
    for (const f of L.makeTruth(age)) { assert.equal(typeof f.ok, 'boolean'); const m = f.text.match(/^([\d\s.()+\u2212\u00d7\u00f7\u00b2\u00b3]+)=\s*(\u2212?[\d.]+)$/); if (m) assert.equal(Math.abs(calc(m[1]) - val(m[2])) < 1e-9, f.ok, f.text); }
  });
});
test('Ice Slide: every rink can be solved in the promised slides, from anywhere Mango stops', () => {
  for (let n = 0; n < 4; n++) for (let i = 0; i < 400; i++) { const q = L.makeSlide(n); let at = q.start; for (let m = 0; m < q.moves; m++) { const s = L.solveSlide(at, q.rocks, q.goal); assert.equal(s.moves, q.moves - m); at = L.slide(at, s.dir, q.rocks, q.goal).at(-1); } assert.equal(at, q.goal); let p = q.start; for (let k = 0; k < 40 && p !== q.goal; k++) { p = L.slide(p, Math.random() * 4 | 0, q.rocks, q.goal).at(-1) ?? p; if (p !== q.goal) assert.ok(L.solveSlide(p, q.rocks, q.goal)); } }
});
test('Code Breaker counts gold and white pegs the right way', () => {
  assert.deepEqual(L.checkCode([0, 1, 2, 3], [0, 1, 2, 3]), { gold: 4, white: 0 }); assert.deepEqual(L.checkCode([0, 1, 2, 3], [3, 2, 1, 0]), { gold: 0, white: 4 }); assert.deepEqual(L.checkCode([0, 1, 2, 3], [0, 0, 1, 4]), { gold: 1, white: 1 }); assert.deepEqual(L.checkCode([0, 1, 2], [4, 4, 4]), { gold: 0, white: 0 });
  many(200, age => { const c = L.makeCode(age); assert.equal(c.length, L.CODE[age].size); assert.equal(new Set(c).size, c.length); });
});
test('Angle Cannon, Meteor Storm and Planet Math: only one answer is right', () => {
  many(1500, age => {
    const q = L.makeAngle(age), t = q.text.replaceAll('\u00b0', ''); assert.equal(new Set(q.all).size, 4); assert.ok(q.all.includes(q.a) && q.all.every(a => a >= 0 && a <= 180), JSON.stringify(q)); const s = [...q.all].sort((a, b) => a - b); assert.ok(s.every((a, i) => !i || a - s[i - 1] >= 18), JSON.stringify(q)); if (/^[\d\s+\u2212\u00d7\u00f7]+$/.test(t)) assert.equal(calc(t), q.a, q.text);
    for (const target of L.TARGETS[age]) for (const right of [true, false]) assert.equal(Math.abs(calc(L.makeMeteor(age, target, right)) - target) < 1e-9, right);
    const p = L.makePlanets(age); assert.equal(new Set(p.options).size, 4); assert.ok(p.options.includes(p.answer)); const sum = (r, v) => calc(r.map(x => x in v ? v[x] : String(x)).join(' ')); if (Math.random() > .02) return; const found = new Set(), R = p.rows.map(r => [r.slice(0, -1), r.at(-1)]), has = (r, c) => r.includes(c); for (let A = 0; A <= 30; A++) for (let B = 0; B <= 30; B++) { if (R.some(([r, n]) => !has(r, 'C') && sum(r, { A, B }) !== n)) continue; for (let C = 0; C <= 30; C++) if (R.every(([r, n]) => sum(r, { A, B, C }) === n)) found.add(sum(p.ask, { A, B, C })); } assert.deepEqual([...found], [p.answer], JSON.stringify(p));
  });
});
test('Lava Pipes: the finished picture carries lava to every tile, and it never starts finished', () => {
  for (const [c, r] of [[4, 4], [4, 5], [5, 5]]) for (let i = 0; i < 300; i++) { const q = L.makePipes(c, r); assert.equal(L.flow(q.goal, c, r, q.src).length, c * r); assert.ok(L.flow(q.cells, c, r, q.src).length < c * r); q.cells.forEach((m, k) => assert.ok([0, 1, 2, 3].some(n => L.turn(m, n) === q.goal[k]))); }
});
test('Word Forge and Constellations: every word fits the letters, every shape fits the grid', () => {
  many(120, age => { for (const f of L.makeForge(age)) { assert.ok(f.common.length >= 5, f.word); for (const w of f.all) { const l = [...f.letters]; assert.ok(w.length >= 4, w); for (const ch of w) { const k = l.indexOf(ch); assert.ok(k >= 0, w + ' from ' + f.word); l.splice(k, 1); } } } for (const s of L.makeStars(age)) { assert.equal(s.text.length, s.pts.length); assert.ok(s.pts.every(p => p.every(v => age ? Math.abs(v) <= 4 : v >= 0 && v <= 8))); } });
});
