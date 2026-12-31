// What the chips on a stone do to the throw it is on: the same throw is run again with a fresh stone, through the
// same physics on the same ice, and the two are compared.
import { copyIce, createStone, releaseStone, slideOneStep } from '../stones/heavy-stones-slide-and-curl.js';

/** Metres below which nobody could see the difference. */
const WORTH_SAYING = 0.1;

/** Along the ice until the stone stops, leaves or first touches another. */
function run(ice, { chips, mass, speed, angle, turn }) {
  const trial = copyIce(ice);
  const stone = releaseStone(trial, createStone({ chips, mass }), { speed, angle, turn });
  const points = [{ x: stone.x, y: stone.y }];
  while (slideOneStep(trial) && stone.inPlay && !stone.hasTouched) points.push({ x: stone.x, y: stone.y });
  points.push({ x: stone.x, y: stone.y });
  return { points, end: points.at(-1), stops: stone.inPlay && !stone.hasTouched };
}

/** The same ice with nothing on it and no edges, so that the fresh stone can show where it was bound for. */
const openIce = (ice) => ({ ...copyIce(ice), stones: [], sheet: { ...ice.sheet, backLine: 99, halfWidth: 99, farHogLine: -99 } });

function acrossAt(points, x) {
  const i = points.findIndex((point) => point.x >= x);
  if (i <= 0) return points.at(i).y;
  const [a, b] = [points[i - 1], points[i]];
  return a.y + ((b.y - a.y) * (x - a.x)) / Math.max(1e-9, b.x - a.x);
}

/**
 * `ice` as it is before the stone is let go. Answers metres. If the chipped stone stops by itself: how much further it
 * curled than the fresh one, each where it stops, and how much shorter it stops. If it hits something or leaves first:
 * how far to the side it is there, and `stopsShorter` is null. Null for a stone without chips.
 */
export function whatChipsDoHere(ice, shot) {
  if (!(shot.chips > 0)) return null;
  const [chipped, fresh] = [run(ice, shot), run(openIce(ice), { ...shot, chips: 0 })];
  const { x, y } = chipped.end;
  const freshAcross = chipped.stops || fresh.end.x < x ? fresh.end.y : acrossAt(fresh.points, x);
  return { chips: shot.chips, curlsMore: shot.turn * (y - freshAcross), stopsShorter: chipped.stops ? fresh.end.x - x : null };
}

/** One short line: the curl, which is what decides the line to play, or the length when the curl cannot be seen. Null when neither can. */
export function sayChips(effect) {
  if (effect === null) return null;
  const { chips, curlsMore, stopsShorter } = effect;
  const say = (metres, verb, more, less) => (Math.abs(metres ?? 0) < WORTH_SAYING ? null : `${verb} ${Math.abs(metres).toFixed(1)} m ${metres > 0 ? more : less}`);
  const what = say(curlsMore, 'curls', 'more', 'less') ?? say(stopsShorter, 'stops', 'shorter', 'longer');
  return what && `${chips} ${chips === 1 ? 'CHIP' : 'CHIPS'}: ${what}`;
}
