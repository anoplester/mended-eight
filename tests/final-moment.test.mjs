// The first picture must always be the same real match, down to the last stone, whatever was played before it; and the loose
// granite must be what decides it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextMatch, payBills, startWinter } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { oneLongMatch } from '../game/src/club/one-match-of-eight-ends.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { sayWhatItMeans } from '../game/src/turns/what-each-path-means-for-the-end.js';
import { autopilot, runOn } from './autopilot.mjs';
import { payByNeed } from './pay-by-need.mjs';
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
  assert.equal(game.slide.whyUnswept, 'chips: 1.2 m short');
  assert.equal(game.match.ice.pieces.length, game.match.piecesBefore.length, 'pushed aside, none lost');
});

test('look trial: without loose pieces the final of good-12 comes to the very same last stone, and leaves nothing on the ice', () => {
  const winter = JSON.parse(readFileSync(new URL('./winter-for-the-photographs.json', import.meta.url), 'utf8'))[11];
  const page = { winter, choice: { regrind: [], flood: false, rest: false } };
  payByNeed(page);
  const paid = { ...payBills(winter, page.choice), seed: 32 };
  const game = startPlaying({ ...nextMatch(paid), leavesPieces: false, luck: luckFromSeed(32 + paid.played * 7919) });
  const changesMind = [
    { end: 7, nth: 1, seed: 707, style: 'guards' },
    { end: 8, nth: 2, seed: 2001, style: 'waits' },
    { end: 8, nth: 4, seed: 4002, style: 'fills' },
    { end: 8, nth: 6, seed: 6003, style: 'guards' },
    { end: 8, nth: 8, seed: 8001, style: 'waits' },
  ];
  const found = playTo(game, { seed: 32, moment: 'decider', stones: 5, mostStones: 7, inRings: 2, leastChips: 2, clearBy: 0.5, style: 'waits', keepsChipped: true, changesMind });
  assert.deepEqual(found.score, [4, 6]);
  assert.deepEqual(found.lay, ['rival 3: -3.19, 0.33', 'your 3: -1.37, -0.49', 'your 6: 1.71, -0.44', 'your 7: 1.21, -0.66', 'rival 5: 0.84, 1.54', 'rival 6: -0.32, 0.34']);
  assert.equal(sayWhatItMeans(game.slide.ifSwept, game.match), 'YOU WIN 7-6');
  assert.equal(sayWhatItMeans(game.slide.ifUnswept, game.match), 'YOU LOSE 4-7');
  assert.equal(game.match.ice.pieces.length, 0);
});

test('look trial: with five pieces on the ice the first match of winter 20001 comes to the same last stone, stopped by them when nobody sweeps', () => {
  const game = startPlaying({ ...nextMatch(startWinter(20001)), luck: luckFromSeed(20001) });
  const changesMind = [
    { end: 3, nth: 1, seed: 707, style: 'guards' },
    { end: 4, nth: 2, seed: 2007, style: 'guards' },
    { end: 4, nth: 4, seed: 4005, style: 'waits' },
    { end: 4, nth: 6, seed: 6008, style: 'full' },
    { end: 4, nth: 8, seed: 8007, style: 'guards' },
  ];
  const found = playTo(game, { seed: 20001, moment: 'decider', through: 'bank', style: 'full', keepsFresh: true, stones: 4, mostStones: 9, inRings: 1, clearBy: 0.36, mostPieces: 5, shownLater: 1.4, changesMind });
  assert.ok(found?.isTaken, 'the match never gets there');
  assert.deepEqual([found.score, found.pieces, found.why], [[2, 2], 5, 'chips: 1.5 m short']);
  assert.equal(sayWhatItMeans(game.slide.ifSwept, game.match), 'YOU WIN 3-2');
  assert.equal(sayWhatItMeans(game.slide.ifUnswept, game.match), 'YOU LOSE 2-4');
  assert.equal(found.winsOnCleanIce, true);
});
