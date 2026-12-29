// Reads a half-played end: how likely each final score is from how the stones lie now. The weights come
// from simulated ends (tests/measure-ends.mjs prints them), one row for each number of stones thrown.
import { distanceToButton, isGuard, scoreEnd, touchesHouse } from '../rules/closest-stones-score-and-pass-the-hammer.js';

export const MOST_POINTS = 5;

/** Weights after 1 to 9 stones, for what `signsOnTheIce` sees; then how far ends stray from the reading. */
export const READING = [
  [1.156, 0.678, 0.931, 0, -0.21, 0, 1.554],
  [0.962, 0.484, -0.344, 0.217, -0.274, -0.158, 1.55],
  [0.976, 0.324, -0.138, 0.219, -0.1, -0.047, 1.559],
  [0.756, 0.2, 0.028, 0.052, -0.082, 0.091, 1.556],
  [0.766, 0.207, 0.004, 0.06, 0.01, -0.016, 1.554],
  [0.757, 0.362, -0.045, 0.112, -0.232, -0.139, 1.526],
  [1.028, 0.333, 0.006, 0.084, -0.173, -0.113, 1.519],
  [0.395, 0.447, 0.111, 0.044, -0.03, -0.052, 1.437],
  [1.544, 0.239, 0.62, -0.136, -0.118, 0.304, 1.273],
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
  let total = 0;
  let before = 0;
  for (let points = -MOST_POINTS; points <= MOST_POINTS; points += 1) {
    const upTo = points === MOST_POINTS ? 1 : below((points + 0.5 - expected) / spread);
    total += (upTo - before) * worth[points + MOST_POINTS];
    before = upTo;
  }
  return total;
}
