// The last stone of an end, with the hammer: take one point and give the hammer away, or blank the end and
// keep it. Both chances come from simulated throws by an ordinary hand, and the chance to win afterwards
// from the measured table of ends. The choice is only offered when both can really be done.
import { throwByHand, luckFromSeed } from '../luck/same-seed-same-luck.js';
import { STONES_PER_END, stonesLeftToPick, teamUp } from '../match/five-of-eight-stones-each-end.js';
import { scoreEnd } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { shotsWorthTrying } from '../rivals/shots-worth-trying.js';
import { tryShot } from '../rivals/rival-skip-draws-or-takes-out.js';
import { chanceAfterEnd } from './chance-to-win-from-score-ends-and-hammer.js';

const REALLY_POSSIBLE = 0.25;
const SHOTS_COMPARED = 8;
const HANDS_TO_COMPARE = 12;
const HANDS_TO_MEASURE = 80;

const OPTIONS = {
  one: { label: 'TAKE ONE POINT', points: 1, isDone: (points) => points >= 1 },
  blank: { label: 'BLANK, KEEP HAMMER', points: 0, isDone: (points) => points === 0 },
};

/**
 * Weigh both options for the side about to throw the last stone. A generator, like the skip's thinking.
 * Returns null when there is no real choice, or { one, blank }, each { label, shotWorks, winsAfter, winsCountingMisses }.
 */
export function* weighTakeOneOrBlank(match, luck) {
  const team = teamUp(match);
  if (match.nth !== STONES_PER_END || team !== match.hammer) return null;
  const { ice, sheet, nth } = match;
  const lying = ice.stones.filter((stone) => stone.inPlay);
  const rack = stonesLeftToPick(match, team).sort((a, b) => a.chips - b.chips);
  const picks = rack.at(-1).chips > rack[0].chips ? [rack[0], rack.at(-1)] : [rack[0]];
  const pointsAfter = (idea, shot) => {
    const end = scoreEnd(tryShot(ice, lying, team, nth, idea, shot).stones, sheet);
    return end.team === null ? 0 : end.team === team ? end.points : -end.points;
  };
  /** How often the shot does its job, and the chance to win over all its throws, the missed ones too. */
  function* chanceFor(idea, isDone, hands) {
    let done = 0;
    let wins = 0;
    for (let hand = 1; hand <= hands.count; hand += 1) {
      const points = pointsAfter(idea, throwByHand(idea, luckFromSeed(hands.seed + hand)));
      if (isDone(points)) done += 1;
      wins += chanceAfterEnd(match, team, points);
      if (hand % 8 === 0) yield;
    }
    return { works: done / hands.count, wins: wins / hands.count };
  }
  const newHands = (count) => ({ count, seed: Math.floor(luck() * 2 ** 30) });

  const ideas = shotsWorthTrying(lying, sheet, team, nth, picks, ice.chipBite, ice.pieces);
  for (const [i, idea] of ideas.entries()) {
    idea.points = pointsAfter(idea, { speed: idea.weight.speed, angle: idea.angle, turn: idea.turn });
    if (i % 8 === 7) yield;
  }

  const weighed = {};
  for (const [name, option] of Object.entries(OPTIONS)) {
    const fits = ideas.filter((idea) => option.isDone(idea.points));
    // Look at shots spread over the whole list, not eight versions of the same one.
    const some = fits.filter((_, i) => i % Math.ceil(fits.length / SHOTS_COMPARED) === 0);
    const compare = newHands(HANDS_TO_COMPARE);
    let chosen = null;
    for (const idea of some) {
      const { works: chance } = yield* chanceFor(idea, option.isDone, compare);
      if (chosen === null || chance > chosen.chance) chosen = { idea, chance };
    }
    if (chosen === null || chosen.chance < REALLY_POSSIBLE) return null;
    // New throws for the number shown, so it is not flattered by having been picked as the best.
    const { works: shotWorks, wins: winsCountingMisses } = yield* chanceFor(chosen.idea, option.isDone, newHands(HANDS_TO_MEASURE));
    const winsAfter = chanceAfterEnd(match, team, option.points);
    if (shotWorks < REALLY_POSSIBLE || winsAfter < 0.02 || winsAfter > 0.98) return null;
    weighed[name] = { label: option.label, shotWorks, winsAfter, winsCountingMisses };
  }
  return weighed;
}
