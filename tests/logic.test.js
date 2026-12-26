import test from 'node:test';
import assert from 'node:assert/strict';
import { makeQuestion, makeLetters, makeBoard, trace, WORDS, buy } from '../src/logic.js';

test('every math question has one right answer among three different options', () => {
  for (let age = 0; age < 3; age++) for (let lv = 0; lv < 4; lv++) for (let i = 0; i < 2000; i++) {
    const q = makeQuestion(age, lv);
    assert.equal(new Set(q.options).size, 3); assert.ok(q.options.includes(q.answer)); assert.ok(q.options.every(o => o >= 0));
    if (q.text) assert.equal(eval(q.text.replace('−', '-').replace('×', '*').replace('÷', '/')), q.answer);
    else assert.equal(q.count, q.answer);
  }
});
test('letter bubbles can always spell the word', () => {
  WORDS.flat().forEach(w => { const l = makeLetters(w, w.length + 2); assert.equal(l.length, w.length + 2); for (const c of w) { const i = l.indexOf(c); assert.ok(i >= 0); l.splice(i, 1); } });
});
test('light boards start unsolved and can be solved by turning mirrors', () => {
  for (let age = 0; age < 3; age++) for (let round = 0; round < 3; round++) for (let i = 0; i < 150; i++) {
    const b = makeBoard(age, round), ms = b.cells.flat().filter(c => c?.t === 'm');
    assert.equal(trace(b).solved, false);
    let ok = false;
    for (let mask = 0; mask < 1 << ms.length && !ok; mask++) { ms.forEach((c, k) => { c.o = mask >> k & 1; }); ok = trace(b).solved; }
    assert.ok(ok);
  }
});
test('shop never lets coins go below zero or charges twice', () => {
  const s = { coins: 25, owned: ['none'], hat: 'none' };
  assert.equal(buy(s, 'crown'), 'poor'); assert.equal(s.coins, 25);
  assert.equal(buy(s, 'propeller'), 'bought'); assert.equal(s.coins, 5);
  assert.equal(buy(s, 'propeller'), 'worn'); assert.equal(s.coins, 5);
});
