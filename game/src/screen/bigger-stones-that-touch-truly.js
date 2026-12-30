// Stones are drawn larger than they are, so their numbers and chips can be read. Drawn at their true places
// they would overlap, so close ones are set a little apart: stones that touch on the ice touch on screen, a gap
// stays a gap, and a stone with nothing near it stands exactly where it lies.
import { STONE_RADIUS } from '../stones/struck-stones-take-the-weight.js';

export const DRAWN_LARGER = 1.42;
export const DRAWN_RADIUS = STONE_RADIUS * DRAWN_LARGER;
const TOUCH = 2 * STONE_RADIUS;
const EXTRA = 2 * DRAWN_RADIUS - TOUCH;
/** Metres of clear ice between two stones from which neither needs to move. */
const NO_LONGER_NEAR = 3 * EXTRA;
const ROUNDS = 60;

/** How far apart two stones are drawn whose true gap is `gap`: more for a wider gap, always. */
const drawnApart = (gap) => TOUCH + gap + EXTRA * Math.max(0, 1 - Math.max(0, gap) / NO_LONGER_NEAR);

/** Where to draw each stone in play, in metres: a list of { stone, x, y }. */
export function placeStones(stones) {
  const placed = stones.filter((stone) => stone.inPlay).map((stone) => ({ stone, x: stone.x, y: stone.y }));
  const pairs = [];
  for (let i = 0; i < placed.length; i += 1) {
    for (let j = i + 1; j < placed.length; j += 1) {
      const gap = Math.hypot(placed[j].x - placed[i].x, placed[j].y - placed[i].y) - TOUCH;
      if (gap < NO_LONGER_NEAR) pairs.push({ a: placed[i], b: placed[j], apart: drawnApart(gap), gap });
    }
  }
  // The closest pairs are set last in each round, so a true contact wins where a cluster cannot please every pair.
  pairs.sort((one, two) => two.gap - one.gap);
  for (let round = 0; round < ROUNDS && pairs.length > 0; round += 1) {
    for (const { a, b, apart } of pairs) {
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const now = Math.hypot(dx, dy) || 1e-6;
      const move = (apart - now) / 2 / now;
      a.x -= dx * move;
      a.y -= dy * move;
      b.x += dx * move;
      b.y += dy * move;
    }
  }
  return placed;
}
