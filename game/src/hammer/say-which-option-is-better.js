// Puts the two last-stone options into plain words: how hard each shot is, and whether the numbers really favour one.

const SHOTS = [[0.75, 'safe shot'], [0.5, 'fair shot'], [0, 'risky shot']];
/** Closer than this in chance to win, simulated throws cannot tell the two apart. */
const TOO_CLOSE = 0.02;

export const howHard = (shotWorks) => SHOTS.find(([least]) => shotWorks >= least)[1];

/** 'one', 'blank', or null when it is too close to call. Counted in whole points, as they are shown. */
export function betterOption({ one, blank }) {
  const by = Math.round(100 * one.winsCountingMisses) - Math.round(100 * blank.winsCountingMisses);
  return Math.abs(by) <= 100 * TOO_CLOSE ? null : by > 0 ? 'one' : 'blank';
}
