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
  seed: 32,
  moment: 'decider',
  stones: 5,
  mostStones: 7,
  inRings: 2,
  leastChips: 2,
  clearBy: 0.5,
  style: 'waits',
  keepsChipped: true,
  changesMind: [
    { end: 7, nth: 1, seed: 707, style: 'guards' },
    { end: 8, nth: 2, seed: 2001, style: 'waits' },
    { end: 8, nth: 4, seed: 4002, style: 'fills' },
    { end: 8, nth: 6, seed: 6003, style: 'guards' },
    { end: 8, nth: 8, seed: 8001, style: 'waits' },
  ],
};
/** What tests/find-a-moment-in-the-final.mjs told when it found this throw: the score, your points first, and where every stone lay. */
const AS_IT_WAS_FOUND = {
  score: [4, 6],
  lay: ['rival 3: -3.19, 0.33', 'your 3: -1.37, -0.49', 'your 6: 1.71, -0.44', 'your 7: 1.21, -0.66', 'rival 5: 0.84, 1.54', 'rival 6: -0.32, 0.34'],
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
  // Why it wins: the rival's stone 6 lies closest, and the line on the ice shows it knocked out behind all three of yours that count.
  const six = game.slide.ifSwept.decisive;
  assert.deepEqual([six.team, six.number], [1, 6]);
  const others = game.match.ice.stones.filter((stone) => stone.inPlay && stone.team === 0 && [3, 7].includes(stone.number)).map(distanceToButton);
  assert.ok(distanceToButton(six.points[0]) < Math.min(...others) && distanceToButton(six.stop) > Math.max(...others), JSON.stringify([six.points[0], six.stop, others]));
  assert.ok(game.match.ice.stones.filter((stone) => stone.inPlay).length === 7 && game.slide.stone.chips === 3);
});
