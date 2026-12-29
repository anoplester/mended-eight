// Puts a finished throw into a few plain words, from what really happened on the ice.
import { distanceToButton, isGuard, touchesHouse } from '../rules/closest-stones-score-and-pass-the-hammer.js';

const whose = (team, number) => (team === 0 ? `your ${number}` : `rival ${number}`);

/** `thrown` is the stone as it lies now, `before` the stones as they lay, `hits` every contact it made. */
export function sayWhatItDid({ thrown, before, after, hits, lostTo, wasPutBack, sheet }) {
  if (wasPutBack) return 'hit a safe guard: put back';
  const goneNow = before.filter((stone) => stone.inPlay && !after.find((each) => each.team === stone.team && each.number === stone.number)?.inPlay);
  const theirs = goneNow.filter((stone) => stone.team !== thrown.team);
  if (theirs.length > 0) return `took out ${theirs.map((stone) => whose(stone.team, stone.number)).join(' and ')}`;
  if (goneNow.length > 0) return `knocked out ${whose(goneNow[0].team, goneNow[0].number)}`;
  if (lostTo === 'hogged') return 'stopped short of the hog line';
  if (!thrown.inPlay) return hits > 0 ? 'hit and rolled out' : 'slid right through';
  if (hits > 0) return touchesHouse(thrown, sheet) ? `tapped in, ${distanceToButton(thrown).toFixed(1)} m from the button` : 'bumped a stone in front';
  if (isGuard(thrown, sheet)) return 'stopped as a guard';
  return touchesHouse(thrown, sheet) ? `drew to ${distanceToButton(thrown).toFixed(1)} m from the button` : 'stopped outside the house';
}

export const nameThrow = ({ team, number }) => (team === 0 ? `Your stone ${number}` : `Rival stone ${number}`);
