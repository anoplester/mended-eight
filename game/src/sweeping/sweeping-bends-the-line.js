// Sweeping in front of a moving stone: it runs further and holds a straighter line. Sweepers tire while
// they work, and tired sweepers do less of both.

const FULL_SWEEP_CUTS_DRAG = 0.1;
const FULL_SWEEP_CUTS_CURL = 0.4;
/** What sweepers with nothing left still manage, as a share of a fresh pair's work. */
const EXHAUSTED_STRENGTH = 0.3;
/** Seconds of steady sweeping that take a fresh pair to exhausted. */
const SECONDS_TO_EXHAUST = 90;

export const FRESH_ENERGY = 1;

/** How much work the sweepers do now, 0 to 1, from the energy they have left. */
export function sweepStrength(isSweeping, energy) {
  return isSweeping ? EXHAUSTED_STRENGTH + (1 - EXHAUSTED_STRENGTH) * energy : 0;
}

export function dragWhenSwept(strength) {
  return 1 - FULL_SWEEP_CUTS_DRAG * strength;
}

export function curlWhenSwept(strength) {
  return 1 - FULL_SWEEP_CUTS_CURL * strength;
}

/** The energy left after sweeping for `seconds`. */
export function tireSweepers(energy, seconds) {
  return Math.max(0, energy - seconds / SECONDS_TO_EXHAUST);
}

/** The energy after a breather worth `amount` (0 to 1). */
export function restSweepers(energy, amount) {
  return Math.min(FRESH_ENERGY, energy + amount);
}
