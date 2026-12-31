// The search for a picture and the page that takes it must play the same match, whatever was thought about before.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';

test('a skip aims the same whichever of two nearly equal throws it thought of first', async () => {
  // Two copies of the skip's ideas, each with a memory of its own, asked in opposite orders.
  const [one, other] = await Promise.all(['one', 'other'].map((copy) => import(`../game/src/rivals/shots-worth-trying.js?${copy}`)));
  const asks = [2.0996, 2.1004, 2.0999].map((speed) => [SHEET, 3, speed, 1, 0.1, 0.4, 1]);
  const first = asks.map((ask) => one.angleOver(...ask));
  const last = [...asks].reverse().map((ask) => other.angleOver(...ask)).reverse();
  assert.deepEqual(first, last);
});
