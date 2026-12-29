// The chance to win the match from the score, the ends left and who has the hammer. It is worked out from
// how often real simulated ends finished each way: tests/measure-ends.mjs plays them and prints this table.
import { ENDS_PER_MATCH } from '../rules/closest-stones-score-and-pass-the-hammer.js';

/** Out of the ends played skip against skip, how many gave the hammer side each score. Minus is a steal. */
export const ENDS_BY_HAMMER_SCORE = { '-5': 1, '-4': 1, '-3': 4, '-2': 4, '-1': 47, 0: 16, 1: 123, 2: 102, 3: 30, 4: 7 };

const outcomes = Object.entries(ENDS_BY_HAMMER_SCORE).map(([points, count]) => [Number(points), count]);
const played = outcomes.reduce((sum, [, count]) => sum + count, 0);
const extraEndWin =
  outcomes.reduce((sum, [points, count]) => sum + (points > 0 ? count : 0), 0) /
  outcomes.reduce((sum, [points, count]) => sum + (points !== 0 ? count : 0), 0);
const known = new Map();

/** For a side `lead` points ahead (minus is behind) with `endsLeft` whole ends to play. 0 to 1. */
export function chanceToWin(lead, endsLeft, hasHammer) {
  if (endsLeft <= 0) return lead > 0 ? 1 : lead < 0 ? 0 : hasHammer ? extraEndWin : 1 - extraEndWin;
  const key = `${lead} ${endsLeft} ${hasHammer}`;
  if (!known.has(key)) {
    const total = outcomes.reduce((sum, [points, count]) => {
      const mine = hasHammer ? points : -points;
      const hammerNext = points === 0 ? hasHammer : points > 0 ? !hasHammer : hasHammer;
      return sum + count * chanceToWin(lead + mine, endsLeft - 1, hammerNext);
    }, 0);
    known.set(key, total / played);
  }
  return known.get(key);
}

export const endsLeftAfter = (endNumber) => Math.max(0, ENDS_PER_MATCH - endNumber);

/** The chance to win once this end finishes with `points` for the hammer side (minus for the other). */
export function chanceAfterEnd({ score, endNumber, hammer }, team, points) {
  const forTeam = team === hammer ? points : -points;
  const hammerNext = points === 0 ? team === hammer : points > 0 ? team !== hammer : team === hammer;
  return chanceToWin(score[team] - score[1 - team] + forTeam, endsLeftAfter(endNumber), hammerNext);
}
