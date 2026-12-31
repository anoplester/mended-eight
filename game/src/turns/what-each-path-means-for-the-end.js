// Where the moving stone would end if the sweepers stopped now, or had never started, and what that would score or win.
// Each answer is a whole slide on a copy of the ice, stones struck and all, counted by the rules of the end.
import { STONES_PER_END } from '../match/five-of-eight-stones-each-end.js';
import { isMatchOver, removedSafeGuard, scoreEnd, teamToThrow } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { copyIce, slideOneStep } from '../stones/heavy-stones-slide-and-curl.js';

const POINT_EVERY_STEPS = 12;

/** Answers { points, stop, team, count }: its path, where it lies in the end (null if off the ice), and who would count how many. */
export function resultFromHere(match) {
  const trial = copyIce(match.ice);
  const stone = trial.stones.find((each) => each.isThrown);
  const points = [{ x: stone.x, y: stone.y }];
  for (let step = 1; slideOneStep(trial); step += 1) if (stone.inPlay && step % POINT_EVERY_STEPS === 0) points.push({ x: stone.x, y: stone.y });
  const isBack = removedSafeGuard(match.before, trial.stones, teamToThrow(match.hammer, match.nth), match.nth, match.sheet);
  const isLying = stone.inPlay && !isBack;
  if (isLying) points.push({ x: stone.x, y: stone.y });
  const end = scoreEnd(isBack ? match.before : trial.stones, match.sheet);
  return { points, stop: isLying ? { x: stone.x, y: stone.y } : null, team: end.team, count: end.points };
}

/** In plain words, from your side. Before the last stone nobody has scored yet: the closest stones only lie. */
export function sayResult({ team, count }, nth) {
  const isLast = nth === STONES_PER_END;
  if (team === null) return isLast ? 'BLANK END' : 'EMPTY HOUSE';
  return `${team === 0 ? 'YOU' : 'THEY'} ${isLast ? 'SCORE' : 'LIE'} ${count}`;
}

/**
 * With the last stone of the last end, or of an extra one, it is the match that counts: who wins and how the board will
 * stand, your points first. Level after it means an extra end. Before that, the same words as in any end.
 */
export function sayWhatItMeans(result, match) {
  if (match.nth < STONES_PER_END || match.endNumber < match.endsToPlay) return sayResult(result, match.nth);
  const [yours, theirs] = match.score.map((points, team) => points + (team === result.team ? result.count : 0));
  if (!isMatchOver([yours, theirs], match.endNumber, match.endsToPlay)) return `${yours}-${theirs}, EXTRA END`;
  return `YOU ${yours > theirs ? 'WIN' : 'LOSE'} ${yours}-${theirs}`;
}

/** Metres between the two places the stone would stop, just as the rings show them. Null if either is off the ice. */
export const metresApart = (swept, unswept) => (swept.stop && unswept.stop ? Math.hypot(swept.stop.x - unswept.stop.x, swept.stop.y - unswept.stop.y) : null);
