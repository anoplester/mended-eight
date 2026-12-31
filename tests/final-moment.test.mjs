// The first picture must always be the same real match, down to the last stone, whatever was played before it; and the loose
// granite must be what decides it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oneLongMatch } from '../game/src/club/one-match-of-eight-ends.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { sayWhatItMeans } from '../game/src/turns/what-each-path-means-for-the-end.js';
import { autopilot, runOn } from './autopilot.mjs';
import { TURNS_AT_MOST, playTo, turnsInItsLastMetre } from './moments.mjs';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';

const wanted = {
  seed: 34,
  moment: 'decider',
  through: 'bank',
  stones: 5,
  mostStones: 7,
  inRings: 2,
  clearBy: 0.42,
  style: 'waits',
  keepsFresh: true,
  changesMind: [
    { end: 7, nth: 2, seed: 707, style: 'guards' },
    { end: 8, nth: 2, seed: 2003, style: 'guards' },
    { end: 8, nth: 4, seed: 4002, style: 'fills' },
    { end: 8, nth: 6, seed: 6005, style: 'waits' },
    { end: 8, nth: 8, seed: 8009, style: 'waits' },
  ],
};
/** What tests/find-a-moment-in-the-final.mjs told when it found this position: the score, your points first, and where every stone lay. */
const AS_IT_WAS_FOUND = {
  score: [5, 5],
  lay: ['your 2: -2.91, -0.76', 'rival 3: 1.04, 1.72', 'your 4: -3.74, -0.63', 'your 1: 1.24, 0.46', 'rival 5: 0.53, -0.44'],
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
  assert.equal(sayWhatItMeans(game.slide.ifSwept, game.match), 'YOU WIN 6-5');
  assert.equal(sayWhatItMeans(game.slide.ifUnswept, game.match), 'YOU LOSE 5-6');
  // The stone has no chip of its own, and on clean ice the same throw would win with no brooms at all: the pieces are the cause.
  assert.equal(game.slide.stone.chips, 0);
  assert.equal(found.winsOnCleanIce, true);
  assert.ok(found.pushed >= 2);
  assert.ok(found.inPlay >= 5 && found.inPlay <= 7 && found.pieces <= 12);
  // It wins by itself, on a way anyone believes, and the page says why the other one does not.
  const { ifSwept, ifUnswept } = game.slide;
  assert.equal(ifSwept.struck.length, 0);
  assert.ok(turnsInItsLastMetre(ifSwept.points) < TURNS_AT_MOST);
  assert.ok(Math.hypot(ifSwept.stop.x, ifSwept.stop.y) <= SHEET.ringRadii[1]);
  assert.ok(ifUnswept.stop.x < ifSwept.stop.x - 1);
  assert.equal(game.slide.whyUnswept, 'chips stop it 1.2 m short');
  assert.equal(game.match.ice.pieces.length, game.match.piecesBefore.length, 'pushed aside, none lost');
});
