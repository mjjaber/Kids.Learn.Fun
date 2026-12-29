import test from 'node:test';
import assert from 'node:assert/strict';
import { makeQuestion, CLUES, makeHoles, makeFeed, makeHops, RULES, DECKS, makePairs, gem, makeTarget, touching, blastArea, buy, openBox, makeClock, makePizza, PIZZAS, worth, makeTrain, makeFlip, makeTune, SENTENCES, OPPOSITES, TUNES } from '../src/logic.js';
import { findPath, clearLine, isFree } from '../src/path.js';

const val = s => { s = String(s).replaceAll('\u2212', '-'); return s.includes('/') ? s.split('/')[0] / s.split('/')[1] : +s; };
const calc = t => eval(t.replaceAll('\u2212', '-').replaceAll('\u00d7', '*').replaceAll('\u00f7', '/').replace(/(\d+)\u00b2/g, '($1**2)').replace(/(\d+)\u00b3/g, '($1**3)').replace(/([\d.]+)% of/g, '($1/100) of').replace(/(\d+\/\d+) of/g, '($1) of').replace(/ of /g, '*').replace(/(\d)([x(])/g, '$1*$2').replace(/- -/g, '- 0 -').replace(/^(\S+) - 0 -(\d+)/, '$1 + $2'));
test('every math question has one right answer among three different options', () => {
  for (let age = 0; age < 4; age++) for (let road = 0; road < 3; road++) for (let lv = 0; lv < 4; lv++) for (let i = 0; i < 1500; i++) {
    const q = makeQuestion(age, road, lv), where = JSON.stringify(q), a = val(q.answer);
    assert.equal(new Set(q.options.map(val)).size, 3, where); assert.ok(q.options.includes(q.answer), where); assert.ok(q.options.every(o => Number.isFinite(val(o)) && o.length < 6), where); assert.ok(q.help.list.length, where);
    if (q.label === 'Find x') { const [l, r] = q.text.split('='); for (const o of q.options) assert.equal(calc(l.replace(/x/, `(${val(o)})`).replace(/(\d)\(/, '$1*(')) === val(r.trim()), o === q.answer, where); }
    else if (q.text.includes('? =')) { const [l, r] = q.text.split('='); for (const o of q.options) assert.equal(calc(l.replace('?', `(${val(o)})`)) === val(r.trim()), o === q.answer, where); }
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
  for (let age = 0; age < 4; age++) for (let round = 0; round < 6; round++) for (let i = 0; i < 500; i++) {
    const f = makeFeed(age, round); assert.equal(f.items.length, 6); assert.ok(f.items.every(v => v > 0), JSON.stringify(f)); let ok = false; for (let m = 1; m < 64; m++) ok ||= f.items.reduce((s, v, k) => s + (m >> k & 1 ? v : 0), 0) === f.target; assert.ok(ok, JSON.stringify(f));
    const h = makeHops(age, round % 4); assert.equal(h.rows.length, 12); assert.ok(h.list.every(v => Number.isInteger(v) && Math.abs(v) < 1000), h.name); h.rows.forEach((o, k) => { assert.equal(new Set(o).size, 3); assert.ok(o.includes(h.list[k + 1])); });
  }
});
test('Word Catch and Match Up have no word on both sides', () => {
  for (const q of RULES.flat()) { assert.ok(q.good.length > 4 && q.bad.length > 4); assert.equal(new Set([...q.good, ...q.bad]).size, q.good.length + q.bad.length, q.text); assert.ok(!q.good.includes(q.text)); }
  for (const d of DECKS.flat()) { assert.equal(d.length, 8); assert.equal(new Set(d.flat()).size, 16, JSON.stringify(d)); }
  for (let age = 0; age < 4; age++) assert.equal(makePairs(age).length, 2);
});
test('Gem Blast always has a chain that makes the target', () => {
  for (let age = 0; age < 4; age++) for (const cols of [5, 6]) for (let i = 0; i < 1500; i++) { const cells = Array.from({ length: 30 }, () => gem(age)), { target, path } = makeTarget(cells, cols, i % 14); assert.ok(path.length > 1 && new Set(path).size === path.length); assert.equal(path.reduce((s, k) => s + cells[k], 0), target); path.slice(1).forEach((k, j) => assert.ok(touching(path[j], k, cols))); const a = blastArea(path, cols, 30); assert.ok(path.every(k => a.includes(k)) && a.length >= path.length && (path.length > 3 || a.length === path.length)); }
});
test('Glow Land games always have an answer', () => {
  for (let age = 0; age < 4; age++) for (let i = 0; i < 3000; i++) {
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
  const s = { coins: 0, owned: [] }, got = { coins: 0, jackpot: 0, item: 0 }; for (let i = 0; i < 20000; i++) { const c = s.coins, b = openBox(s, 1 + i % 3); got[b.kind]++; if (b.id) assert.equal(s.coins, c); else assert.ok(s.coins - c >= 20 && s.coins - c <= 250); }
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
const L = await import('../src/logic2.js'), many = (n, f) => { for (let age = 0; age < 4; age++) for (let i = 0; i < n; i++) f(age, i); };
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
  many(120, age => { for (const f of L.makeForge(age)) { assert.ok(f.common.length >= 5, f.word); for (const w of f.all) { const l = [...f.letters]; assert.ok(w.length >= 4, w); for (const ch of w) { const k = l.indexOf(ch); assert.ok(k >= 0, w + ' from ' + f.word); l.splice(k, 1); } } } for (const s of L.makeStars(age)) { assert.equal(s.text.length, s.pts.length); assert.ok(s.pts.every(p => p.every(v => age % 3 ? Math.abs(v) <= 4 : v >= 0 && v <= 8))); } });
});

/* ---------- Coral Deep, Dino Jungle, friends, medals and pets ---------- */
const N = await import('../src/logic3.js'), P = await import('../src/rewards.js'), fresh = () => ({ coins: 0, owned: [], pet: 'nopet', fed: {}, egg: null, medals: {}, stickers: [], review: [], daily: null, days: 0 });
test('Pearl Market can always be paid exactly, and the text gives the amount', () => many(800, age => {
  const q = N.makeMarket(age), t = q.text.replaceAll('$', ''); assert.ok(q.need > 0 && Number.isInteger(q.need), JSON.stringify(q)); const d = t.match(/^([\d.]+), (\d+)% off$/); assert.ok(Math.abs((d ? d[1] * (100 - d[2]) / 100 : calc(t)) * 100 - q.need) < 1e-6, JSON.stringify(q));
  let left = q.need, n = 0; for (const c of [...q.coins].sort((a, b) => b - a)) { n += left / c | 0; left %= c; } assert.equal(left, 0, JSON.stringify(q)); assert.ok(n <= 14, n + JSON.stringify(q));
}));
test('Deep Dive: every depth is on the gauge and fits its text', () => many(1500, (age, i) => {
  const q = N.makeDive(age, i % 5), h = q.text.match(/^Halfway from (\d+) to (\d+)$/), x = q.text.match(/^(\d)x = (\d+), x = \?$/); assert.ok(q.a % 5 === 0 && q.a > 0 && q.a < q.max, JSON.stringify(q)); assert.ok(Math.abs((h ? (+h[1] + +h[2]) / 2 : x ? x[2] / x[1] : calc(q.text)) - q.a) < 1e-9, JSON.stringify(q));
}));
test('Robo Sub: every map has a program that fits', () => many(150, (age, i) => {
  const q = N.makeSub(age, i % 4), l = N.solveSub(q.at, q.face, q.goal, q.rocks); assert.ok(l.length === q.best && q.best <= q.max && q.max <= 10); let s = [q.at, q.face]; for (const c of l) { s = N.subStep(s, c, q.rocks); assert.ok(s); } assert.equal(s[0], q.goal);
}));
test('Fossil Dig: a careful player always finds the bones in time', () => many(300, age => {
  const q = N.makeDig(age); assert.equal(q.bones.length, 3); let left = [...q.bones], digs = q.digs; const seen = new Map(); while (left.length && digs) { const free = Array.from({ length: q.n ** 2 }, (_, i) => i).filter(i => !seen.has(i)), ok = free.filter(i => [...seen].every(([j, d]) => d === 'bone' || N.steps(i, j, q.n) >= d)), i = ok.sort((a, b) => [...seen].filter(([j, d]) => N.steps(b, j, q.n) === d).length - [...seen].filter(([j, d]) => N.steps(a, j, q.n) === d).length)[0]; digs--; if (left.includes(i)) { left = left.filter(b => b !== i); seen.set(i, 'bone'); } else seen.set(i, 0); if (left.length) for (const j of seen.keys()) if (seen.get(j) !== 'bone') seen.set(j, N.nearest(j, left, q.n)); } assert.equal(left.length, 0);
}));
test('Dino Stomp has one right order; Who Am I has one right answer', () => {
  many(500, age => { const q = N.makeStomp(age), num = s => { s = s.replace('\u2212', '-'); return s.endsWith('%') ? parseFloat(s) / 100 : val(s); }; assert.equal(q.right.length, 5); q.right.slice(1).forEach((s, i) => assert.ok(num(s) > num(q.right[i]), q.right.join())); assert.deepEqual([...q.tiles].sort(), [...q.right].sort()); });
  for (const l of N.WHO) for (const q of l) { assert.equal(q.clues.length, 4); assert.equal(new Set([q.name, ...q.others]).size, 4); for (const c of q.clues) assert.ok(!c.toLowerCase().includes(q.name.toLowerCase()), c); }
});
test('Puzzles from friends can be solved', () => many(300, age => {
  for (const q of [N.makeRiddle(age), N.makeRow(age), N.makeSpell(age), N.makeLamps(age)]) { if (q.kind === 'lamps') { assert.ok(!q.on.every(Boolean)); assert.ok(q.taps.reduce(N.flipLamp, q.on).every(Boolean)); } else if (q.kind === 'spell') { assert.deepEqual([...q.mix].sort(), [...q.word].sort()); assert.notEqual(q.mix.join(''), q.word); } else { assert.equal(q.options.filter(o => o === q.right).length, 1); assert.equal(new Set(q.options).size, 3); } }
}));
test('medals come one at a time and only for the right result', () => {
  const s = fresh(); assert.equal(P.medal(s, 'math', 1, 9), 0); assert.equal(P.medal(s, 'math', 2, 0), -1); assert.equal(P.medal(s, 'math', 3, 1), 1); assert.equal(P.medal(s, 'math', 3, 1), -1); assert.equal(P.medal(s, 'math', 3, 0), 2); assert.equal(P.medal(s, 'math', 3, 0), -1); assert.equal(s.coins, 950); s.medals.snow = 2; assert.equal(P.medal(s, 'snow', 3, 2), 2);
});
test('treasure is worth finding, pets grow, eggs never repeat', () => {
  for (let i = 0; i < 500; i++) { const a = P.chestCoins(false), b = P.chestCoins(true); assert.ok(a >= 50 && a <= 150 && b >= 500 && b <= 1000); }
  const s = fresh(); s.coins = 5000; assert.equal(P.feed(s, 'berry'), 'nopet'); s.pet = 'teal'; assert.equal(P.boost(s, 'chest'), 1.25); assert.equal(P.boost(s, 'win'), 1); let grew = 0; for (let i = 0; i < 60; i++) if (P.feed(s, 'berry') === 'grew') grew++; assert.equal(grew, 2); assert.equal(P.boost(s, 'chest'), 1.75); assert.equal(P.feed(s, 'berry'), 'full'); assert.equal(s.coins, 5000 - 45 * 30);
  const got = []; while (P.layEgg(s)) { assert.equal(P.layEgg(s), false); got.push(P.hatch(s)); } assert.equal(new Set(got).size, 6);
});
test('daily missions pay once, and a new day starts fresh without taking anything', () => {
  const s = fresh(); assert.ok(P.newDay(s, 'a')); assert.ok(!P.newDay(s, 'a')); assert.equal(new Set(s.daily.list.map(m => m.id)).size, 3); s.daily.list = ['math', 'chest', 'combo'].map(id => ({ id, n: 0, paid: false })); P.note(s, 'win', { k: 'words', stars: 3 }); P.note(s, 'win', { k: 'math', stars: 1 }); assert.equal(s.coins, 0); assert.equal(P.note(s, 'win', { k: 'feed', stars: 1 }).length, 1); assert.equal(s.coins, 200); P.note(s, 'combo', { mult: 3 }); for (let i = 0; i < 9; i++) P.note(s, 'chest'); assert.equal(s.coins, 1100); assert.ok(s.daily.all); P.newDay(s, 'b'); assert.equal(s.coins, 1100);
});
test('stickers count once, a full page pays, and hard questions come back', () => {
  const s = fresh(); for (const p of P.PAGES) for (const x of p.list) { assert.equal(P.nextSticker(s, p.id), x.id); assert.ok(P.addSticker(s, x.id)); assert.equal(P.addSticker(s, x.id), null); } assert.equal(s.coins, 4 * 1500);
  const q = makeQuestion(0, 1, 0); P.remember(s, 1, 0, q); P.remember(s, 1, 0, q); assert.equal(s.review.length, 1); assert.equal(P.recall(s, 0, 0), null); assert.equal(P.recall(s, 1, 0), null); assert.equal(P.recall(s, 1, 0), null); assert.equal(P.recall(s, 1, 0), q); assert.equal(s.review.length, 0);
});
test('every age group has a value in lists written inside the games', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), dir = new URL('../src/', import.meta.url); let n = 0;
  for (const f of readdirSync(dir)) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/\[([\d., ]+)\]\[(?:save\.)?age\]/g)) { n++; assert.equal(m[1].split(',').length, 4, `${f}: ${m[0]}`); }
  assert.ok(n > 4);
});
test('every game has a how-to-play card', async () => {
  const { HOW } = await import('../src/howto.js'), { readFileSync } = await import('node:fs'), games = readFileSync(new URL('../src/save.js', import.meta.url), 'utf8').match(/GAMES = \[([^\]]+)\]/)[1].match(/\w+/g);
  assert.ok(games.length >= 29); for (const g of games) assert.ok(HOW[g]?.steps.length >= 2, g);
});
test('players: the old save stays, every player has their own, erasing one leaves the others', async () => {
  const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
  const OLD = 'mango-sky-egg-v1', at = k => JSON.parse(mem.get(k)); mem.set(OLD, JSON.stringify({ v: 2, age: 3, intro: true, coins: 777, keys: ['math'], owned: ['crown'] }));
  let n = 0; const open = () => import(`../src/save.js?p=${n++}`); let S = await open();
  assert.equal(S.save.coins, 777); assert.deepEqual(S.players(), { on: '0', list: [{ id: '0', named: false, name: 'Player 1', face: 0 }] }); assert.deepEqual(S.peek('0'), { coins: 777, keys: 1, intro: true });
  S.editPlayer('0', { name: '  Big   Bear ', face: 2 }); S.store(); const old = mem.get(OLD), ref = S.save;
  const id = S.addPlayer('A very long name indeed', 4); assert.equal(S.save, ref); assert.equal(S.save.coins, 0); assert.equal(S.save.intro, false); assert.equal(S.save.age, null); assert.deepEqual(S.save.keys, []); assert.ok(!S.save.owned.includes('crown'));
  S.save.coins = 5; S.store(); assert.equal(mem.get(OLD), old); assert.ok(S.players().list[1].name.length <= S.NAME_MAX);
  S = await open(); assert.equal(S.save.coins, 5); S.usePlayer('0'); assert.equal(S.save.coins, 777); assert.equal(S.peek(id).coins, 5); assert.equal(S.players().list[0].name, 'Big Bear');
  // a second tab with another player open does not write into this one
  const T = await open(); T.usePlayer(id); S.save.coins = 778; S.store(); assert.equal(at(OLD).coins, 778); assert.equal(at(`${OLD}-${id}`).coins, 5);
  T.dropPlayer(id); T.store(); assert.ok(!mem.has(`${OLD}-${id}`)); assert.equal(at(OLD).coins, 778); assert.deepEqual(T.players().list.map(p => p.id), ['0']); assert.equal(T.players().on, '0');
  T.dropPlayer('0'); S = await open(); assert.equal(S.players().list.length, 1); assert.equal(S.save.coins, 0);
  mem.set('mango-players-v1', '{broken'); S = await open(); assert.equal(S.players().on, '0'); delete globalThis.localStorage;
});
