// How the neighbours on the roof feel, from what they can see: they are on your side, they gasp when granite
// flies, and after a throw they cheer or groan by how far it moved your chance to win.
import { YOU } from './you-and-the-rival-take-turns.js';

const WORTH_A_CHEER = 0.035;
const GASPS_FOR = 1.1;

/** 'calm', 'gasp', 'cheer' or 'groan'. */
export function howTheRoofFeels({ phase, match, hardHit, winChance = [] }) {
  if (phase === 'result') return match.score[YOU] > match.score[1 - YOU] ? 'cheer' : 'groan';
  if (hardHit && hardHit.age < GASPS_FOR) return 'gasp';
  if (phase === 'end') {
    const { team } = match.ends.at(-1);
    return team === null ? 'calm' : team === YOU ? 'cheer' : 'groan';
  }
  if (phase !== 'look' || winChance.length < 2) return 'calm';
  const moved = winChance.at(-1) - winChance.at(-2);
  return moved > WORTH_A_CHEER ? 'cheer' : moved < -WORTH_A_CHEER ? 'groan' : 'calm';
}
