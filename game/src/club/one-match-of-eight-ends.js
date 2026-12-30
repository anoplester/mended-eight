// A single match of eight ends, outside any winter: sound stones, fresh legs and good ice for both sides, against
// one of the eight clubs. It knows nothing of the kept winter, so it cannot change it.
import { CLUBS } from '../rivals/eight-clubs-play-eight-ways.js';

export const ENDS_IN_A_LONG_MATCH = 8;

/** The same seed always brings the same club and the same first hammer. */
export function oneLongMatch(seed) {
  const club = CLUBS[seed % CLUBS.length];
  return { endsToPlay: ENDS_IN_A_LONG_MATCH, hammer: Math.floor(seed / CLUBS.length) % 2, rivalName: club.name, temper: club.temper, line: club.line };
}
