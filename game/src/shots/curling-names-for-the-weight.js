// GUARD, DRAW, TAP, TAKE-OUT, PEEL: what curlers call a weight, by what a fresh stone thrown at it really does on this
// ice. Each name starts at the speed where the stone starts to do it; tests/weights.test.mjs throws them to prove it.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { STONE_RADIUS } from '../stones/struck-stones-take-the-weight.js';
import { ICE_DRAG } from '../stones/heavy-stones-slide-and-curl.js';
import { WEIGHT_ZONES, pullForWeight, weightForSpeed } from './drag-sets-line-and-weight.js';

/** The speed that stops a stone this many metres past the button. */
const speedToStopAt = (x) => Math.sqrt(2 * ICE_DRAG * (x - SHEET.releaseLine));
const EDGE_OF_THE_HOUSE = SHEET.houseRadius + STONE_RADIUS;
/**
 * From here up a hit on a guard sends the thrown stone out too, even 10 cm off the middle. Measured, not worked
 * out: the middle of a narrow band, 2.89 to 2.92, in which it goes either way. */
const BOTH_LEAVE_FROM = 2.9;

export const NAMED_WEIGHTS = [
  /** Stops in front of the rings. */
  { name: 'GUARD', from: WEIGHT_ZONES[0].slowest },
  /** Stops in the rings. */
  { name: 'DRAW', from: speedToStopAt(-EDGE_OF_THE_HOUSE) },
  /** Would run through the rings alone; against a stone on the button it stays and moves that one back. */
  { name: 'TAP', from: speedToStopAt(EDGE_OF_THE_HOUSE) },
  /** Sends a stone in the rings off the ice, and stays itself on a full hit. */
  { name: 'TAKE-OUT', from: WEIGHT_ZONES[2].slowest },
  /** Sends a guard off the ice and leaves with it. */
  { name: 'PEEL', from: BOTH_LEAVE_FROM },
];

export const nameOfWeight = (speed) => (NAMED_WEIGHTS.findLast((each) => speed >= each.from) ?? NAMED_WEIGHTS[0]).name;

/** Where each name begins and ends along the pull: { name, fromPull, toPull }. */
export const NAMES_ALONG_THE_PULL = NAMED_WEIGHTS.map(({ name, from }, i) => {
  const at = (speed) => pullForWeight(weightForSpeed(speed));
  return { name, fromPull: at(from), toPull: i + 1 < NAMED_WEIGHTS.length ? at(NAMED_WEIGHTS[i + 1].from) : 1 };
});
