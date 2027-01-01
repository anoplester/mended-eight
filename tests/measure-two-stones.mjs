// How often it matters which of two stones you throw: real aims in real matches of a winter in full swing, each with the two
// chances the page would show.  node tests/measure-two-stones.mjs <first seed> <matches> [seconds at most]
import { readFileSync } from 'node:fs';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { twoStonesOneAim, weighTheTwo } from '../game/src/turns/two-stones-one-aim.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { nextMatch, payBills } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { payByNeed } from './pay-by-need.mjs';
import { autopilot, runOn } from './autopilot.mjs';

const [first, matches, most = 50] = process.argv.slice(2).map(Number);
const winter = JSON.parse(readFileSync(new URL('./winter-for-the-photographs.json', import.meta.url)));
const began = performance.now();
const isTime = () => (performance.now() - began) / 1000 < most;
for (let seed = first; seed < first + matches && isTime(); seed += 1) {
  // Each of these is a saved winter at its bills, with the chips it really had by then.
  const at = winter[2 + (seed % 9)];
  const page = { winter: at, choice: { regrind: [], flood: false, rest: false } };
  payByNeed(page);
  const game = startPlaying({ ...nextMatch(payBills(at, page.choice)), luck: luckFromSeed(seed) });
  const pilot = autopilot(seed);
  while (game.phase !== 'result' && isTime()) {
    if (game.phase === 'aim') {
      pilot.aim(game);
      for (let i = 0; i < 2; i += 1) weighTheTwo(game, 1e9);
      const { question, held, beside, better } = twoStonesOneAim(game);
      const told = ({ number, chance }) => ({ number, chance, chips: game.match.sets[0][number - 1].chips });
      console.log(JSON.stringify({ seed, end: game.match.endNumber, nth: game.match.nth, question: question.words, held: told(held), beside: beside && told(beside), better }));
      pilot.release(game);
    } else pilot.act(game);
    runOn(game);
  }
}
