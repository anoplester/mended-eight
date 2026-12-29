// Reads a half-played end: how likely each final score is from how the stones lie now. The weights come
// from simulated ends (tests/measure-ends.mjs prints them), one row for each number of stones thrown.
import { distanceToButton, isGuard, scoreEnd, touchesHouse } from '../rules/closest-stones-score-and-pass-the-hammer.js';

export const MOST_POINTS = 5;

/** Weights after 1 to 9 stones, for what `signsOnTheIce` sees; then how far ends stray from the reading. */
export const READING = [
  [0.745, 0.112, -0.175, 0, -1.059, 0, 1.708],
  [0.889, 0.112, -0.145, -0.212, -1.052, -0.21, 1.704],
  [1.147, 0.109, 0.115, -0.14, -0.433, 0.046, 1.703],
  [0.838, 0.032, 0.315, -0.14, -0.369, -0.217, 1.696],
  [1.103, -0.099, 0.627, -0.171, -0.341, 0.162, 1.673],
  [0.746, 0.009, 0.557, -0.128, -0.331, 0.012, 1.656],
  [1.242, -0.002, 0.521, -0.124, -0.293, 0.217, 1.647],
  [0.554, 0.196, 0.457, -0.025, -0.227, 0.147, 1.568],
  [1.485, 0.444, 0.398, -0.101, -0.364, 0.065, 1.377],
];

/** What a skip notices, for the hammer side: a constant, points now, closeness, guards of each side, cover. */
export function signsOnTheIce(stones, hammer, sheet) {
  const now = scoreEnd(stones, sheet);
  const points = now.team === null ? 0 : now.team === hammer ? now.points : -now.points;
  let closeness = 0;
  let hammerGuards = 0;
  let otherGuards = 0;
  for (const stone of stones) {
    if (touchesHouse(stone, sheet)) closeness += (stone.team === hammer ? 1 : -1) * Math.exp(-(distanceToButton(stone) ** 2) / 1.3);
    else if (isGuard(stone, sheet) && Math.abs(stone.y) < 1.1) {
      if (stone.team === hammer) hammerGuards += 1;
      else otherGuards += 1;
    }
  }
  const best = now.counting[0];
  const covered = best !== undefined && stones.some((stone) => isInFrontOf(stone, best)) ? Math.sign(points) : 0;
  return [1, points, closeness, hammerGuards, otherGuards, covered];
}

export function isInFrontOf(stone, target) {
  return stone.inPlay && stone.x < target.x - 0.35 && Math.abs(stone.y - target.y) < 0.33;
}

/** How often an end was blanked after 1 to 9 stones, with 0, 1, 2, or 3 and more stones in the house. */
export const BLANKS = [
  [0.072, 0.016, 0.05, 0.05],
  [0.056, 0.012, 0.02, 0.05],
  [0.085, 0.027, 0.013, 0.011],
  [0.11, 0.025, 0.013, 0.013],
  [0.012, 0.063, 0.01, 0.012],
  [0.137, 0.056, 0.019, 0.008],
  [0.081, 0.059, 0.057, 0.004],
  [0.13, 0.163, 0.045, 0.003],
  [0.33, 0.258, 0.047, 0],
];

export const stonesInHouse = (stones, sheet) => stones.reduce((count, stone) => count + (touchesHouse(stone, sheet) ? 1 : 0), 0);

const below = (z) => 1 / (1 + Math.exp(-1.7 * z));

/**
 * What an end is worth after `thrown` stones: `worth[points + MOST_POINTS]` for each final score of the
 * hammer side, weighed by how likely it is. After the last stone the score is simply counted.
 */
export function worthOfIce(stones, thrown, hammer, sheet, worth) {
  if (thrown >= 2 * MOST_POINTS) {
    const now = scoreEnd(stones, sheet);
    return worth[(now.team === null ? 0 : now.team === hammer ? now.points : -now.points) + MOST_POINTS];
  }
  const row = READING[thrown - 1];
  const signs = signsOnTheIce(stones, hammer, sheet);
  const expected = signs.reduce((sum, sign, i) => sum + sign * row[i], 0);
  const spread = row[6];
  const blank = BLANKS[thrown - 1][Math.min(3, stonesInHouse(stones, sheet))];
  let scored = 0;
  let share = 0;
  let before = 0;
  for (let points = -MOST_POINTS; points <= MOST_POINTS; points += 1) {
    const upTo = points === MOST_POINTS ? 1 : below((points + 0.5 - expected) / spread);
    if (points !== 0) {
      scored += (upTo - before) * worth[points + MOST_POINTS];
      share += upTo - before;
    }
    before = upTo;
  }
  return blank * worth[MOST_POINTS] + (1 - blank) * (scored / share);
}
