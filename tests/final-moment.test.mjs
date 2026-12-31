// The first picture must always be the same real match, down to the last stone, whatever was played before it; and the loose
// granite must be what decides it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oneLongMatch } from '../game/src/club/one-match-of-eight-ends.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { sayWhatItMeans } from '../game/src/turns/what-each-path-means-for-the-end.js';
import { autopilot, runOn } from './autopilot.mjs';
import { playTo } from './moments.mjs';

const wanted = {
  seed: 2,
  moment: 'decider',
  through: 'bank',
  shownLater: 0.3,
  stones: 5,
  mostStones: 7,
  inRings: 2,
  clearBy: 0.42,
  style: 'full',
  keepsFresh: true,
  changesMind: [
    { end: 7, nth: 2, seed: 703, style: 'guards' },
    { end: 8, nth: 2, seed: 2004, style: 'full' },
    { end: 8, nth: 4, seed: 4001, style: 'waits' },
    { end: 8, nth: 6, seed: 6001, style: 'waits' },
    { end: 8, nth: 8, seed: 8001, style: 'waits' },
  ],
};
/** What tests/find-a-moment-in-the-final.mjs told when it found this throw: the score, your points first, and where every stone lay. */
const AS_IT_WAS_FOUND = {
  score: [8, 8],
  lay: ['your 2: -2.75, -1.10', 'rival 3: 0.49, 0.06', 'your 3: 1.53, -1.61', 'your 4: -4.03, 0.00', 'rival 5: -0.06, 0.27'],
};

/** As the page plays it at ?seed=<seed> once E is pressed. */
const startTheLongMatch = (seed) => startPlaying({ ...oneLongMatch(seed), luck: luckFromSeed(seed) });

test('the match comes to the same last stone the search found, though other ends were played first: pushed through the pieces it wins, left alone it loses on them', () => {
  // Another match first, so the skip has other throws in mind when this one starts.
  const other = startTheLongMatch(5);
  const pilot = autopilot(5, { style: 'guards' });
  while (other.match.ends.length < 1) {
    pilot.act(other);
    runOn(other);
  }
  const game = startTheLongMatch(wanted.seed);
  const found = playTo(game, wanted);
  assert.ok(found?.isTaken, 'the match never gets there');
  assert.equal(game.match.endNumber, 8);
  assert.deepEqual({ score: found.score, lay: found.lay }, AS_IT_WAS_FOUND);
  assert.equal(sayWhatItMeans(game.slide.ifSwept, game.match), 'YOU WIN 9-8');
  assert.equal(sayWhatItMeans(game.slide.ifUnswept, game.match), 'YOU LOSE 8-10');
  // The stone has no chip of its own, and on clean ice the same throw would win with no brooms at all: the pieces are the cause.
  assert.equal(game.slide.stone.chips, 0);
  assert.equal(found.winsOnCleanIce, true);
  assert.ok(found.pushed >= 2);
  assert.equal(game.match.ice.pieces.length, game.match.piecesBefore.length, 'pushed aside, none lost');
});
