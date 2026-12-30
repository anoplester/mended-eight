// The single match of eight ends: how it starts, the way in and out, and one played whole.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oneLongMatch } from '../game/src/club/one-match-of-eight-ends.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { CLUBS } from '../game/src/rivals/eight-clubs-play-eight-ways.js';
import { isSignOut } from '../game/src/screen/eight-ends-sign-in-the-corner.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { autopilot, runOn } from './autopilot.mjs';

test('the single match has eight ends, brings any club, and starts with everything sound', () => {
  const seen = new Set();
  for (let seed = 0; seed < 16; seed += 1) {
    const setup = oneLongMatch(seed);
    const { match } = startPlaying({ ...setup, luck: luckFromSeed(seed) });
    assert.equal(match.endsToPlay, 8);
    assert.ok(match.sets.flat().every((stone) => stone.chips === 0) && match.legs.every((legs) => legs === 1) && match.chipBite === 1);
    seen.add(`${setup.rivalName} ${setup.hammer}`);
  }
  assert.equal(seen.size, 2 * CLUBS.length);
});

test('the way in and out of the single match is open only before a stone is thrown', () => {
  const game = startPlaying({ ...oneLongMatch(3), luck: luckFromSeed(3) });
  assert.ok(isSignOut(null) && isSignOut(game));
  assert.equal(isSignOut({ ...game, phase: 'aim' }), false);
  assert.equal(isSignOut({ ...game, match: { ...game.match, endNumber: 2 } }), false);
});

test('an eight-end match plays through, turn by turn, and counts every end', () => {
  const game = startPlaying({ ...oneLongMatch(6), luck: luckFromSeed(6) });
  const pilot = autopilot(6);
  while (game.phase !== 'result') {
    pilot.act(game);
    runOn(game);
  }
  const { match } = game;
  assert.ok(match.ends.length >= 8);
  assert.equal(game.grades.length, match.ends.length);
  assert.equal(match.ends.reduce((sum, end) => sum + end.points, 0), match.score[0] + match.score[1]);
  assert.match(game.decided, match.ends.length > 8 ? /^(End|Extra end)/ : /^End [1-8]:/);
});
