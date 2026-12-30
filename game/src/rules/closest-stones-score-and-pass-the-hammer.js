// The rules of an end: who scores, who throws last next time, which guards are safe, and when it is over.
import { STONE_RADIUS } from '../stones/struck-stones-take-the-weight.js';

export const STONES_PER_SIDE = 5;
/** A match says how many ends it has; this is how many if nobody does. */
export const ENDS_IN_A_SHORT_MATCH = 4;
/** No opposing guard may be knocked out of play before this stone of the end. In the house, all is fair. */
export const FIRST_STONE_THAT_MAY_REMOVE_A_GUARD = 4;

export const distanceToButton = (stone) => Math.hypot(stone.x, stone.y);
export const touchesHouse = (stone, sheet) => stone.inPlay && distanceToButton(stone) <= sheet.houseRadius + STONE_RADIUS;

/** The side lying closest scores one for each stone closer than the other side's best. A blank has team null. */
export function scoreEnd(stones, sheet) {
  const lying = stones.filter((stone) => touchesHouse(stone, sheet)).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (lying.length === 0) return { team: null, points: 0, counting: [] };
  const team = lying[0].team;
  const firstOther = lying.findIndex((stone) => stone.team !== team);
  const counting = firstOther === -1 ? lying : lying.slice(0, firstOther);
  return { team, points: counting.length, counting };
}

/** Scoring gives the hammer away. A blank end keeps it. */
export function nextHammer(hammer, result) {
  return result.team === null ? hammer : 1 - result.team;
}

/** The side throwing stone `nth` (1 to 10) of an end. The hammer throws second, so also last. */
export function teamToThrow(hammer, nth) {
  return nth % 2 === 0 ? hammer : 1 - hammer;
}

/** Between the hog line and the tee line, and not touching the house. */
export function isGuard(stone, sheet) {
  return stone.inPlay && stone.x < 0 && stone.x - STONE_RADIUS > sheet.farHogLine && !touchesHouse(stone, sheet);
}

/** Whether stone `nth`, thrown by `team`, knocked an opposing guard out of play while guards were still safe. */
export function removedSafeGuard(before, after, team, nth, sheet) {
  if (nth >= FIRST_STONE_THAT_MAY_REMOVE_A_GUARD) return false;
  return before.some((stone, i) => stone.team !== team && isGuard(stone, sheet) && !after[i].inPlay);
}

/** After `endsPlayed` of `endsToPlay`: over once the ends are done and the score is not level. Level means an extra end. */
export function isMatchOver(score, endsPlayed, endsToPlay) {
  return endsPlayed >= endsToPlay && score[0] !== score[1];
}
