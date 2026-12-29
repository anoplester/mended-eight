// A hard hit knocks a chip out of the stone that was thrown. The stone it strikes needs an even harder
// hit to chip. A controlled take-out costs nothing. Chips stay on a stone from end to end and match to match.

/** Closing speed, in m/s, from which a hit is hard enough to chip the thrown stone. */
export const HARD_HIT_SPEED = 1.5;
/** Closing speed, in m/s, from which the stone that was struck chips too. */
export const STRUCK_STONE_CHIPS_SPEED = 1.7;
/** A stone never carries more chips than this, so it can always still be thrown. */
export const MOST_CHIPS = 6;

/** Chip `stone` if this hit was hard enough for it. Answers whether a new chip came off. */
export function chipStoneOnHardHit(stone, closingSpeed) {
  const needed = stone.isThrown ? HARD_HIT_SPEED : STRUCK_STONE_CHIPS_SPEED;
  if (closingSpeed < needed || stone.chips >= MOST_CHIPS) return false;
  stone.chips += 1;
  return true;
}
