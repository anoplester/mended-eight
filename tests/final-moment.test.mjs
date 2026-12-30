// The final's picture must always be the same real match, down to the last stone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextMatch, payBills } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { playTo } from './moments.mjs';
import { payByNeed } from './pay-by-need.mjs';

const { match: which, seed, ...wanted } = {
  match: 12,
  seed: 43,
  moment: 'cover',
  stones: 6,
  apart: 0.1,
  needsOtherHardness: true,
  closeScore: 2,
  fromEnd: 5,
  style: 'waits',
  keepsChipped: true,
  changesMind: [
    { end: 6, nth: 2, seed: 2002, style: 'full' },
    { end: 6, nth: 4, seed: 4009, style: 'guards' },
    { end: 6, nth: 6, seed: 6007, style: 'waits' },
    { end: 6, nth: 8, seed: 8007, style: 'waits' },
  ],
};

test('the final plays on, hand after hand, to a level end 6 with a real choice and a stone that needs its sweepers', () => {
  const winter = JSON.parse(readFileSync(new URL('./winter-for-the-photographs.json', import.meta.url), 'utf8'))[which - 1];
  const page = { winter, choice: { regrind: [], flood: false, rest: false } };
  payByNeed(page);
  const paid = payBills(winter, page.choice);
  const game = startPlaying({ ...nextMatch(paid), luck: luckFromSeed(seed + paid.played * 7919) });
  const found = playTo(game, { ...wanted, seed });
  assert.equal(game.match.endsToPlay, 8);
  assert.ok(found, 'the match never gets there');
  assert.deepEqual([found.end, found.score, found.inPlay, found.yours], [6, [3, 3], 6, 3]);
  assert.ok(found.one - found.blank > 0.1, `${found.one} against ${found.blank}`);
  assert.ok(found.swept < found.others && found.unswept > found.others);
});
