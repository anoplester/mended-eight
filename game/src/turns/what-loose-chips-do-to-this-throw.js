// What the loose granite in its way does to a throw: the same stone is slid on from where it is over the same ice twice, once
// with the pieces and once without them, and the two are compared.
import { copyIce, createStone, releaseStone, slideOneStep } from '../stones/heavy-stones-slide-and-curl.js';
import { holdOfPieces, layPieces } from '../stones/loose-chips-bend-the-next-stone.js';

/** Metres below which nobody could see the difference. */
const WORTH_SAYING = 0.1;
/** Held less than this, a stone only brushes past. */
const REALLY_HELD = 0.08;
const POINT_EVERY_STEPS = 12;

/** On until the stone stops, leaves or first touches another. */
function slideOn(ice) {
  const stone = ice.stones.find((each) => each.isThrown);
  const points = [{ x: stone.x, y: stone.y }];
  const held = [];
  for (let step = 1; slideOneStep(ice) && stone.inPlay && !stone.hasTouched; step += 1) {
    if (step % POINT_EVERY_STEPS === 0) points.push({ x: stone.x, y: stone.y });
    if (ice.pieces.length > 0 && holdOfPieces(ice, stone.x, stone.y) > REALLY_HELD) held.push({ x: stone.x, y: stone.y });
  }
  points.push({ x: stone.x, y: stone.y });
  return { points, held, end: points.at(-1), stop: stone.inPlay && !stone.hasTouched ? points.at(-1) : null };
}

function acrossAt(points, x) {
  const i = points.findIndex((point) => point.x >= x);
  if (i <= 0) return points.at(i).y;
  const [a, b] = [points[i - 1], points[i]];
  return a.y + ((b.y - a.y) * (x - a.x)) / Math.max(1e-9, b.x - a.x);
}

/**
 * For the stone now moving on `ice`, if nobody sweeps. Null when it meets no pieces or nobody could see the difference. Otherwise
 * `short` is how much sooner its slide ends and `aside` how far off its line that is, in metres; `from` and `until` where along
 * the ice it is held, `at` the middle of that; `path` its way there and `clean` its way on clean ice, each { points, stop }.
 */
export function whatPiecesDoFromHere(ice) {
  if (ice.pieces.length === 0) return null;
  const path = slideOn(copyIce(ice));
  if (path.held.length === 0) return null;
  const bare = copyIce(ice);
  layPieces(bare, []);
  const clean = slideOn(bare);
  const short = clean.end.x - path.end.x;
  const x = Math.min(clean.end.x, path.end.x);
  const aside = Math.abs(acrossAt(path.points, x) - acrossAt(clean.points, x));
  if (Math.max(short, aside) < WORTH_SAYING) return null;
  return { short, aside, from: path.held[0].x, until: path.held.at(-1).x, at: path.held[Math.floor(path.held.length / 2)], path, clean };
}

/** The same for a throw still being aimed: `shot` is { chips, mass, speed, angle, turn }. */
export function whatPiecesDoTo(ice, { chips, mass, speed, angle, turn }) {
  if (ice.pieces.length === 0) return null;
  const trial = copyIce(ice);
  releaseStone(trial, createStone({ chips, mass }), { speed, angle, turn });
  return whatPiecesDoFromHere(trial);
}

/** One short line with whichever is the greater. */
export function sayPieces(effect) {
  if (effect === null) return null;
  const { short, aside } = effect;
  return short >= aside ? `CHIPS: ${short.toFixed(1)} m short` : `CHIPS: ${aside.toFixed(1)} m wide`;
}

/** Of all that lies between the two stops, the pieces must make at least this share to be called the cause. */
const MOST_OF_IT = 0.5;

/**
 * Why the unswept stone stops where it does, or null when the pieces are not what keeps it from the swept one's place. `effect` is what the
 * pieces do to the throw left alone, from its release (a real slide with them and one without), `swept` what those still in its way do
 * to the swept stone (null when it crosses none), and `apart` the metres between the two stops.
 */
export function sayWhyUnswept(effect, swept, apart) {
  // A stone that would touch another on either way has no plain number to tell.
  if (effect === null || swept !== null || effect.path.stop === null || effect.clean.stop === null) return null;
  const { short, aside } = effect;
  if (Math.max(short, aside) < MOST_OF_IT * apart) return null;
  return short >= aside ? `chips stop it ${short.toFixed(1)} m short` : `chips pull it ${aside.toFixed(1)} m wide`;
}
