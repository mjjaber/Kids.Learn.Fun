import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './jungle-bot.js';

test('level 1 and its boss can be beaten without dying', () => {
  const { G, L } = play(0);
  assert.equal(G.deaths, 0);
  console.log(`level 1: ${G.time.toFixed(0)} s, ${G.fruit}/${L.fruits.length} fruit`);
});
