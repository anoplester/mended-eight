// What should be heard at this moment, worked out from the match alone: how loud the stones rumble, whether
// brooms scrub, which knocks are new and what the crowd does. It makes no sound itself, so it can be tested.
import { FRESH_ENERGY, sweepStrength } from '../sweeping/sweeping-bends-the-line.js';
import { howTheRoofFeels } from '../turns/the-roof-cheers-a-good-shot.js';

/** A heavy take-out leaves the hand at about this, in m/s: the loudest rumble. */
const FULL_RUMBLE = 3;
const HARDEST_KNOCK = 2.5;
/** Brush strokes a second for a fresh pair; the same beat the sweepers are drawn with. */
const STROKES_A_SECOND = 6.8;

export const SILENCE = { rumble: 0, scrub: 0, strokes: 0, knocks: [], crowd: null };

/** 0 to 1 from the closing speed of a hit: a tap is soft, a hard hit is full. */
export const knockLoudness = (speed) => Math.min(1, Math.max(0, speed) / HARDEST_KNOCK) ** 0.8;

/** Remembers what was already heard, so each knock and each cheer sounds once. */
export function startListening() {
  let slideHeard = null;
  let knocksHeard = 0;
  let feltBefore = 'calm';
  return (game) => {
    if (game === null) {
      feltBefore = 'calm';
      return SILENCE;
    }
    const { phase, slide, match } = game;
    if (slide !== slideHeard) {
      slideHeard = slide;
      knocksHeard = 0;
    }
    const isMoving = phase === 'slide';
    const fastest = isMoving ? Math.max(0, ...match.ice.stones.filter((stone) => stone.inPlay).map((stone) => Math.hypot(stone.vx, stone.vy))) : 0;
    const strength = isMoving && slide.isSwept ? sweepStrength(true, match.ice.sweeperEnergy / FRESH_ENERGY) : 0;
    const knocks = (slide?.knocks ?? []).slice(knocksHeard).map(knockLoudness);
    knocksHeard += knocks.length;
    const feels = howTheRoofFeels(game);
    const crowd = feels !== feltBefore && feels !== 'calm' ? feels : null;
    feltBefore = feels;
    return { rumble: Math.min(1, fastest / FULL_RUMBLE), scrub: strength, strokes: STROKES_A_SECOND * (0.35 + 0.65 * strength), knocks, crowd };
  };
}
