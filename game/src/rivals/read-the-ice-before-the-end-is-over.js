// Reads a half-played end: how likely each final score is from how the stones lie now. The weights come
// from simulated ends (tests/measure-ends.mjs prints them), one row for each number of stones thrown.
import { distanceToButton, isGuard, scoreEnd, touchesHouse } from '../rules/closest-stones-score-and-pass-the-hammer.js';

export const MOST_POINTS = 5;

/** Weights after 1 to 9 stones, for what `signsOnTheIce` sees; then how far ends stray from the reading. */
export const READING = [
  [1.037, 0.216, 0.162, 0, -0.073, 0, 1.476],
  [0.887, 0.139, 0.114, 0.612, 0.207, 0.038, 1.466],
  [1.039, 0.24, -0.155, 0.464, -0.122, -0.068, 1.466],
  [0.994, 0.19, 0.085, -0.186, 0.271, -0.107, 1.452],
  [0.897, 0.258, -0.405, 0.138, -0.011, 0.105, 1.462],
  [0.869, 0.185, -0.017, 0.009, 0.112, -0.171, 1.467],
  [1.15, 0.08, 0.092, -0.066, -0.035, 0.265, 1.456],
  [0.574, 0.202, 0.32, -0.048, 0.089, 0.132, 1.394],
  [1.42, 0.059, 0.599, -0.11, 0.058, 0.473, 1.28],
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
  [0.037, 0.032, 0.05, 0.05],
  [0.047, 0.04, 0.016, 0.05],
  [0.048, 0.043, 0.015, 0.014],
  [0.078, 0.039, 0.017, 0.005],
  [0.062, 0.045, 0.024, 0.003],
  [0.078, 0.038, 0.024, 0.012],
  [0.096, 0.03, 0.035, 0.019],
  [0.122, 0.124, 0.024, 0.005],
  [0.3, 0.141, 0.048, 0.001],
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
