import test from 'node:test';
import assert from 'node:assert/strict';
import { makeQuestion, makeLetters, WORDS, makeFeed, makeHops, makeCatch, TOYS, outline, buy, openBox, pickWords, makeClock, makePizza, makeTrain, makeFlip, makeTune, SENTENCES, OPPOSITES, TUNES } from '../src/logic.js';
import { findPath, clearLine, isFree } from '../src/path.js';

test('every math question has one right answer among three different options', () => {
  for (let age = 0; age < 3; age++) for (let road = 0; road < 3; road++) for (let lv = 0; lv < 4; lv++) for (let i = 0; i < 1500; i++) {
    const q = makeQuestion(age, road, lv), where = JSON.stringify(q);
    assert.equal(new Set(q.options).size, 3, where); assert.ok(q.options.includes(q.answer), where); assert.ok(q.options.every(o => o >= 0 && Number.isInteger(o)), where);
    if (q.count) assert.equal(q.count, q.answer);
    else if (q.text.includes('=')) { const [l, r] = q.text.replace('?', q.answer).replace('\u2212', '-').replace('\u00d7', '*').replace('\u00f7', '/').split('='); assert.equal(eval(l), eval(r), where); }
    else if (q.text.includes(',')) { const n = q.text.replace('?', q.answer).split(',').map(Number); n.slice(1).forEach((v, k) => assert.equal(v - n[k], n[1] - n[0], where)); }
    else assert.equal(q.answer, Math.max(...q.options), where);
  }
});
test('letter bubbles can always spell the word', () => {
  WORDS.flat().forEach(w => { const l = makeLetters(w, w.length + 2); assert.equal(l.length, w.length + 2); for (const c of w) { const i = l.indexOf(c); assert.ok(i >= 0); l.splice(i, 1); } });
});
test('toy pieces fit on the board and do not cover each other', () => {
  const inPoly = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [d, e] = pts[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
  TOYS.flat().forEach(t => {
    const polys = t.p.map(([k, w, h, x, y, , turn = 0, flip]) => outline(k, w, h).map(([a, b]) => { if (flip) a = -a; for (let i = 0; i < turn; i++) [a, b] = [-b, a]; return [a + x, b + y]; }));
    polys.flat().forEach(([x, y]) => assert.ok(Math.abs(x) <= 2.75 && Math.abs(y) <= 2.75, `${t.name} leaves the board at ${x},${y}`));
    const area = t.p.map(() => 0), over = {}; for (let x = -2.75; x < 2.75; x += .05) for (let y = -2.75; y < 2.75; y += .05) { const hit = polys.map((p, i) => inPoly(p, x + .013, y + .017) ? i : -1).filter(i => i >= 0); hit.forEach(i => area[i]++); if (hit.length > 1) over[hit.slice(0, 2)] = (over[hit.slice(0, 2)] || 0) + 1; }
    for (const [k, n] of Object.entries(over)) { const [a, b] = k.split(',').map(Number); assert.ok(n / Math.min(area[a], area[b]) < .06, `${t.name}: pieces ${k} overlap ${(100 * n / Math.min(area[a], area[b])).toFixed(0)}%`); }
  });
});
test('Mango can walk around the magic door, and to any spot, without touching a solid', () => {
  const inside = (x, z) => Math.hypot(x, z) < 16, solids = [{ x: 0, z: -1.5, r: 1.9 }, { x: -9.3, z: 6.2, r: 3 }, { x: 0, z: -3.6, r: .5 }, { x: 2.3, z: -.8, r: .5 }, { x: -2.3, z: -.8, r: .5 }];
  let blocked = 0; const pt = () => ({ x: Math.random() * 30 - 15, z: Math.random() * 30 - 15 }), check = (a, b) => { const p = findPath(a, b, solids, inside); assert.ok(p.length); let at = a; for (const q of p) { assert.ok(clearLine(at, q, solids, inside, .5)); at = q; } if (p.length > 1) blocked++; return at; };
  const e = check({ x: 0, z: 7 }, { x: 0, z: -8.8 }); assert.ok(Math.hypot(e.x, e.z + 8.8) < .01); assert.equal(blocked, 1);
  for (let i = 0; i < 400; i++) { const a = pt(), b = pt(); if (!isFree(a.x, a.z, solids, inside, .62)) continue; const e = check(a, b); if (isFree(b.x, b.z, solids, inside, .62)) assert.ok(Math.hypot(e.x - b.x, e.z - b.z) < .01); }
});
test('the small games can always be won', () => {
  for (let age = 0; age < 3; age++) for (let round = 0; round < 6; round++) for (let i = 0; i < 500; i++) {
    const f = makeFeed(age, round); assert.equal(f.items.length, 6); assert.ok(f.items.every(v => v > 0), JSON.stringify(f)); let ok = false; for (let m = 1; m < 64; m++) ok ||= f.items.reduce((s, v, k) => s + (m >> k & 1 ? v : 0), 0) === f.target; assert.ok(ok, JSON.stringify(f)); assert.ok(age || f.items.every(v => v <= 3), JSON.stringify(f));
    const h = makeHops(age, round % 4); assert.equal(h.rows.length, 12); h.rows.forEach((o, k) => { assert.equal(new Set(o).size, 3); assert.ok(o.includes(h.start + h.by * (k + 1))); });
    makeCatch(age).forEach(q => { assert.ok(q.good.length >= 2 && q.bad.length > 3); });
  }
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
test('a spelling game has five different words', () => { for (let age = 0; age < 3; age++) for (let i = 0; i < 200; i++) assert.equal(new Set(pickWords(age)).size, 5); });
test('prizes can only be worn once they are won', () => {
  const s = { coins: 9999, owned: [], fur: 'mango' }; assert.equal(buy(s, 'glow'), 'locked'); assert.equal(s.fur, 'mango'); assert.equal(s.coins, 9999); s.owned.push('glow'); assert.equal(buy(s, 'glow'), 'worn');
});
test('Glow Land games always have an answer', () => {
  for (let age = 0; age < 3; age++) for (let i = 0; i < 3000; i++) {
    const r = i % 5, c = makeClock(age, r, 4); assert.ok(c.h >= 1 && c.h <= 12 && c.h !== 4 && c.m % 5 === 0 && c.m < 60); assert.ok(!c.say.includes('undefined'), JSON.stringify(c)); assert.ok(age || c.m === 0); assert.ok(age !== 1 || c.m % 15 === 0);
    const p = makePizza(age, r); assert.ok(Number.isInteger(p.need) && p.need > 0 && p.need < p.n, JSON.stringify(p)); assert.ok(!p.say.includes('undefined')); if (p.q) assert.ok(Math.abs(p.need / p.n - p.p / p.q) < 1e-9);
    const t = makeTrain(age, SENTENCES[age][i % SENTENCES[age].length]), left = [...t.mix]; for (const w of t.words) { const k = left.indexOf(w); assert.ok(k >= 0); left.splice(k, 1); } assert.ok(left.length === (age ? 1 : 0) && !t.words.includes(left[0])); assert.equal(new Set(t.words.map(w => w.toLowerCase())).size, t.words.length);
    const f = makeFlip(age, OPPOSITES[age][i % OPPOSITES[age].length]); assert.ok(f.options.includes(f.answer) && !f.options.includes(f.show)); assert.equal(new Set(f.options).size, age ? 3 : 2);
    const m = makeTune(age); assert.equal(m.length, TUNES[age].len[4]); assert.ok(m.every((n, j) => n >= 0 && n < TUNES[age].keys && n !== m[j - 1]));
  }
});
test('every spoken line has a recording', async () => {
  const { voiceLines } = await import('../tools/voice-lines.mjs'), { readFileSync } = await import('node:fs'), lines = voiceLines();
  const missing = Object.entries(lines).flatMap(([pack, l]) => { const have = JSON.parse(readFileSync(new URL(`../voice/${pack}.json`, import.meta.url))); return l.filter(t => !have[t]); });
  assert.deepEqual(missing, []);
});
