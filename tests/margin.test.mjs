import test from 'node:test';
import assert from 'node:assert/strict';
import { meanOf, shareOf } from './margin-of-error.mjs';
import { tell } from './play-winters.mjs';

test('a margin shrinks as more is played, and is none when nothing varies', () => {
  assert.equal(shareOf(40, 80), '40 of 80 (50% ±11.0)');
  assert.equal(shareOf(200, 400), '200 of 400 (50% ±4.9)');
  assert.deepEqual(meanOf([3, 3, 3]), { mean: 3, margin: 0 });
  const few = [1, 2, 3, 4];
  assert.ok(meanOf([...few, ...few, ...few, ...few]).margin < meanOf(few).margin);
});

test('habits are compared on the same winters, and a tie is called one', (t) => {
  const said = [];
  t.mock.method(console, 'log', (line) => said.push(line));
  const winter = (habit, seed, won) => ({ habit, seed, won, wins: Array.from({ length: 12 }, (_, i) => (i < won ? 1 : 0)), before: [], earned: Array(12).fill(30), lightest: 19, bills: [] });
  const seeds = [1, 2, 3, 4, 5, 6];
  tell([...seeds.map((seed) => winter('a', seed, 6 + (seed % 2))), ...seeds.map((seed) => winter('b', seed, 3 + (seed % 2))), ...seeds.map((seed) => winter('c', seed, 7 - (seed % 2)))]);
  assert.match(said.find((line) => line.startsWith('a ahead of b')), /3\.00 ±0\.00 .* clear$/);
  assert.match(said.find((line) => line.startsWith('a ahead of c')), /CANNOT BE TOLD APART$/);
});
