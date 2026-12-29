// Repeatable luck, and the hand that throws. The rival's hand is no steadier than a person's.
import { roughnessFrom } from '../stones/chipped-stones-curl-more.js';
import { CARELESS_HAND, thrownSpeed } from '../shots/drag-sets-line-and-weight.js';

/** Numbers from 0 to 1 that come out the same every time for the same seed. */
export function luckFromSeed(seed) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** Mostly near 0, now and then past 1 or -1. */
export function bellLuck(luck) {
  return Math.sqrt(-2 * Math.log(1 - luck())) * Math.cos(2 * Math.PI * luck());
}

/** How far a thrown line strays from the called one, in radians: about 6 cm at the tee. */
const LINE_STRAYS = 0.002;
/** The aim line fades, so the last of the curl is judged by eye: harder with every chip. */
const HARDER_TO_JUDGE_PER_CHIP = 0.6;
const HAND_WANDERS = 0.45 * CARELESS_HAND;

/** The throw an ordinary hand makes of a call: the same release rule as a person's drag, plus a little line. `shaky` above 1 is a hand out of practice. */
export function throwByHand({ weight, angle, turn, chips = 0, roughness = roughnessFrom(chips) }, luck, shaky = 1) {
  return {
    speed: thrownSpeed(weight, shaky * HAND_WANDERS * bellLuck(luck), 2 * luck() - 1),
    angle: angle + shaky * LINE_STRAYS * (1 + HARDER_TO_JUDGE_PER_CHIP * roughness) * bellLuck(luck),
    turn,
  };
}
