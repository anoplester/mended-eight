// The final's picture must always be the same real match, down to the last stone, whatever was played before it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextMatch, payBills } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { distanceToButton } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';
import { sayWhatItMeans } from '../game/src/turns/what-each-path-means-for-the-end.js';
import { autopilot, runOn } from './autopilot.mjs';
import { playTo } from './moments.mjs';
import { payByNeed } from './pay-by-need.mjs';

const { match: which, seed, ...wanted } = {
  match: 12,
  seed: 14,
  moment: 'decider',
  stones: 6,
  inRings: 3,
  leastChips: 2,
  style: 'waits',
  keepsChipped: true,
  changesMind: [
    { end: 8, nth: 2, seed: 2002, style: 'guards' },
    { end: 8, nth: 4, seed: 4009, style: 'fills' },
    { end: 8, nth: 6, seed: 6002, style: 'guards' },
    { end: 8, nth: 8, seed: 8002, style: 'guards' },
  ],
};
/** What tests/find-a-moment-in-the-final.mjs told when it found this throw: the score, your points first, and where every stone lay. */
const AS_IT_WAS_FOUND = {
  score: [4, 6],
  lay: [
    'rival 1: -2.08, 0.09',
    'your 2: -1.79, -0.08',
    'rival 7: -3.05, 0.32',
    'your 3: 1.74, 0.65',
    'rival 5: 1.51, 0.31',
    'your 8: 0.73, 0.51',
    'rival 6: 1.24, -0.14',
    'your 1: 0.44, 0.75',
    'rival 4: -0.10, 0.27',
  ],
};

function startTheFinal(luckSeed) {
  const winter = JSON.parse(readFileSync(new URL('./winter-for-the-photographs.json', import.meta.url), 'utf8'))[which - 1];
  const page = { winter, choice: { regrind: [], flood: false, rest: false } };
  payByNeed(page);
  const paid = payBills(winter, page.choice);
  return startPlaying({ ...nextMatch(paid), luck: luckFromSeed(luckSeed + paid.played * 7919) });
}

test('the final comes to the same last stone the search found, though other ends were played first: swept it wins, unswept it does not', () => {
  // Another match first, so the skip has other throws in mind when this one starts.
  const other = startTheFinal(5);
  const pilot = autopilot(5, { style: 'guards' });
  while (other.match.ends.length < 1) {
    pilot.act(other);
    runOn(other);
  }
  const game = startTheFinal(seed);
  const found = playTo(game, { ...wanted, seed });
  assert.ok(found?.isTaken, 'the match never gets there');
  assert.equal(game.match.endsToPlay, 8);
  assert.deepEqual({ score: found.score, lay: found.lay }, AS_IT_WAS_FOUND);
  assert.equal(sayWhatItMeans(game.slide.ifSwept, game.match), 'YOU WIN 7-6');
  assert.match(sayWhatItMeans(game.slide.ifUnswept, game.match), /^YOU LOSE/);
  // Why it wins: the rival's stone 4 lies closest, and the line on the ice shows it knocked well away.
  const four = game.slide.ifSwept.struck.find(({ team, number }) => team === 1 && number === 4);
  assert.ok(distanceToButton(four.points[0]) < 0.3 && distanceToButton(four.stop) > 0.8, JSON.stringify(four));
});
