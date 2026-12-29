// From a drag to a throw. How far you pull calls the weight, through three zones: guard, draw and take-out.
// Where you point sets the line. If the hand is still moving when it lets go, the stone leaves a little
// heavier or lighter than called, but never in another zone.
import { HARD_HIT_SPEED } from '../stones/hard-hits-chip-the-stone.js';
import { ICE_DRAG, copyIce, createStone, releaseStone, slideOneStep } from '../stones/heavy-stones-slide-and-curl.js';

const speedToRun = (metres) => Math.sqrt(2 * ICE_DRAG * metres);

/** Pull is 0 to 1. Speeds are m/s at the near hog line, for a fresh stone's stopping place. */
export const WEIGHT_ZONES = [
  { name: 'GUARD', fromPull: 0.08, toPull: 0.35, slowest: speedToRun(22.4), fastest: speedToRun(26.2) },
  { name: 'DRAW', fromPull: 0.35, toPull: 0.72, slowest: speedToRun(26.2), fastest: speedToRun(31.6) },
  { name: 'TAKE-OUT', fromPull: 0.72, toPull: 1, slowest: 2.45, fastest: 3.2 },
];

/** Thrown from here up, a fresh stone still reaches the tee fast enough to chip on a full hit. */
export const CHIPPING_STARTS_AT = Math.sqrt(HARD_HIT_SPEED ** 2 + 2 * ICE_DRAG * 28.35);

/** The most a careless release changes the speed, and the much smaller part that is the ice's own. */
export const MOST_RELEASE_SLIP = 0.018;
export const MOST_ICE_LUCK = 0.0025;
/** Pull per second, at the moment of letting go, that counts as fully careless. Under the first, it is clean. */
const STEADY_HAND = 0.03;
export const CARELESS_HAND = 0.6;

/** The weight a pull calls: its zone and speed. Null while the pull is too short to throw. */
export function weightFromPull(pull) {
  const zone = WEIGHT_ZONES.find((each) => pull >= each.fromPull && pull < each.toPull) ?? (pull >= 1 ? WEIGHT_ZONES[2] : null);
  if (zone === null) return null;
  const along = Math.min(1, (pull - zone.fromPull) / (zone.toPull - zone.fromPull));
  return { zone, speed: zone.slowest + along * (zone.fastest - zone.slowest) };
}

/** The angle that points from the release line to `y` on the far tee line. */
export function angleToTee(sheet, y) {
  return Math.atan2(y, -sheet.releaseLine);
}

/** Share of the speed gained or lost by a hand still pulling back (+) or easing off (-) as it lets go. */
export function slipFromRelease(pullPerSecond) {
  const careless = (Math.abs(pullPerSecond) - STEADY_HAND) / (CARELESS_HAND - STEADY_HAND);
  return Math.sign(pullPerSecond) * MOST_RELEASE_SLIP * Math.max(0, Math.min(1, careless));
}

/**
 * The speed really thrown. `luck` is -1 to 1. Tired arms (`shaky` above 1) make a careless release slip further and
 * leave a steady one alone. It stays inside the zone that was called.
 */
export function thrownSpeed(weight, pullPerSecond, luck = 0, shaky = 1) {
  const speed = weight.speed * (1 + shaky * slipFromRelease(pullPerSecond) + MOST_ICE_LUCK * luck);
  return Math.max(weight.zone.slowest, Math.min(weight.zone.fastest, speed));
}

/**
 * Where a stone with these chips would go, unswept: points every `every` steps until it stops, leaves or
 * hits. Runs the real simulation on a copy.
 */
export function previewPath(ice, { chips = 0, mass, speed, angle, turn }, every = 12) {
  const trial = copyIce(ice);
  const stone = releaseStone(trial, createStone({ chips, mass }), { speed, angle, turn });
  const points = [{ x: stone.x, y: stone.y }];
  for (let step = 1; slideOneStep(trial) && stone.inPlay && !stone.hasTouched; step += 1) {
    if (step % every === 0) points.push({ x: stone.x, y: stone.y });
  }
  points.push({ x: stone.x, y: stone.y });
  return points;
}

/** The nearest weight that can be called to `speed`, with its zone. */
export function weightForSpeed(speed) {
  const zone = WEIGHT_ZONES.findLast((each) => speed >= each.slowest) ?? WEIGHT_ZONES[0];
  return { zone, speed: Math.max(zone.slowest, Math.min(zone.fastest, speed)) };
}

/** The pull that calls `weight`. */
export function pullForWeight({ zone, speed }) {
  return zone.fromPull + ((speed - zone.slowest) / (zone.fastest - zone.slowest)) * (zone.toPull - zone.fromPull) * 0.9999;
}
