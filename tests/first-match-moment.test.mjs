// A second last stone, in the very first match of a winter: it too must come out the same every time, stopped by loose granite when
// nobody sweeps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextMatch, startWinter } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { sayWhatItMeans } from '../game/src/turns/what-each-path-means-for-the-end.js';
import { playTo } from './moments.mjs';

test('with five pieces on the ice the first match of winter 20001 comes to the same last stone, stopped by them when nobody sweeps', () => {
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
