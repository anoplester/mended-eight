// Where the moving stone would end if the sweepers stopped now, or had never started, and what that would score or win.
// Each answer is a whole slide on a copy of the ice, stones struck and all, counted by the rules of the end.
import { STONES_PER_END } from '../match/five-of-eight-stones-each-end.js';
import { distanceToButton, isMatchOver, removedSafeGuard, scoreEnd, teamToThrow } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { copyIce, slideOneStep } from '../stones/heavy-stones-slide-and-curl.js';

const POINT_EVERY_STEPS = 12;
/** A stone knocked no further than this, in metres, is not worth a line on the ice. */
const MOVED_FAR = 0.5;

/**
 * Answers { points, stop, team, count, struck }: its path, where it lies in the end (null if off the ice), who would count
 * how many, and every other stone it would send more than half a metre: { team, number, points, stop } each. `decisive`
 * is the one of those that matters most to the score, or null.
 */
export function resultFromHere(match) {
  const trial = copyIce(match.ice);
  const stone = trial.stones.find((each) => each.isThrown);
  const points = [{ x: stone.x, y: stone.y }];
  const others = trial.stones.filter((each) => each !== stone && each.inPlay).map((each) => ({ each, points: [{ x: each.x, y: each.y }] }));
  const note = (track, { x, y }) => (track.at(-1).x !== x || track.at(-1).y !== y) && track.push({ x, y });
  for (let step = 1; slideOneStep(trial); step += 1) {
    if (step % POINT_EVERY_STEPS !== 0) continue;
    if (stone.inPlay) points.push({ x: stone.x, y: stone.y });
    for (const other of others) if (other.each.inPlay) note(other.points, other.each);
  }
  const isBack = removedSafeGuard(match.before, trial.stones, teamToThrow(match.hammer, match.nth), match.nth, match.sheet);
  const isLying = stone.inPlay && !isBack;
  if (isLying) points.push({ x: stone.x, y: stone.y });
  const end = scoreEnd(isBack ? match.before : trial.stones, match.sheet);
  const struck = isBack ? [] : others.map(({ each, points: track }) => {
    note(track, each);
    return { team: each.team, number: each.number, points: track, stop: each.inPlay ? { x: each.x, y: each.y } : null };
  }).filter(({ points: track }) => Math.hypot(track.at(-1).x - track[0].x, track.at(-1).y - track[0].y) > MOVED_FAR);
  return { struck, decisive: mattersMost(struck, trial.stones, match.sheet, end), points, stop: isLying ? { x: stone.x, y: stone.y } : null, team: end.team, count: end.points };
}

/** Put one struck stone back where it lay: the one whose going changes the count most, and of equals the one that lay closest. */
function mattersMost(struck, stones, sheet, end) {
  const forYou = ({ team, points }) => (team === null ? 0 : team === 0 ? points : -points);
  const ranked = struck.map((each) => {
    const [start] = each.points;
    const without = scoreEnd(stones.map((stone) => (stone.team === each.team && stone.number === each.number ? { ...stone, ...start, inPlay: true } : stone)), sheet);
    return { each, change: Math.abs(forYou(without) - forYou(end)), far: distanceToButton(start) };
  }).filter(({ change }) => change > 0);
  return ranked.sort((a, b) => b.change - a.change || a.far - b.far)[0]?.each ?? null;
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
