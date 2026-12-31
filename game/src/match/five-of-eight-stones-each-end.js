// One match from the first stone to the last: whose turn it is, which of its eight stones a side still has
// this end, and what each finished throw and end changes. It knows nothing of screens or skips.
import { createIce, createStone, releaseStone, settlePieces } from '../stones/heavy-stones-slide-and-curl.js';
import { ENDS_IN_A_SHORT_MATCH, STONES_PER_SIDE, isMatchOver, nextHammer, removedSafeGuard, scoreEnd, teamToThrow } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { layPieces } from '../stones/loose-chips-bend-the-next-stone.js';
import { FRESH_STONE_MASS } from '../stones/struck-stones-take-the-weight.js';
import { FRESH_ENERGY, restSweepers } from '../sweeping/sweeping-bends-the-line.js';

export const STONES_PER_END = 2 * STONES_PER_SIDE;
export const STONES_IN_A_SET = 8;
/** What a side's sweepers get back after each of their stones, and between ends. A full sweep costs about 0.3. */
export const REST_AFTER_A_STONE = 0.12;
export const REST_BETWEEN_ENDS = 0.35;

const freshSet = () => Array.from({ length: STONES_IN_A_SET }, () => 0);

/**
 * `endsToPlay` is how long this match is. `chips` and `masses` are each side's, by stone number. `legs` is how much strength each pair of sweepers
 * brings, and never gets past this match. `leavesPieces` is off only to measure what loose granite changes. Side 0 is the player, side 1 the rival.
 */
export function startMatch(sheet, { hammer = 1, chips = [freshSet(), freshSet()], masses = [[], []], legs = [FRESH_ENERGY, FRESH_ENERGY], chipBite = 1, endsToPlay = ENDS_IN_A_SHORT_MATCH, leavesPieces = true } = {}) {
  return {
    sheet,
    endsToPlay,
    leavesPieces,
    sets: chips.map((set, team) => set.map((each, i) => ({ number: i + 1, mass: masses[team][i] ?? FRESH_STONE_MASS, chips: each, chipsBefore: each, thrown: false }))),
    score: [0, 0],
    hammer,
    endNumber: 1,
    nth: 1,
    ice: createIce(sheet, [], FRESH_ENERGY, chipBite),
    chipBite,
    legs,
    sweeperEnergy: [...legs],
    before: null,
    piecesBefore: [],
    throws: [],
    ends: [],
    isOver: false,
  };
}

export const teamUp = (match) => teamToThrow(match.hammer, match.nth);
export const stonesLeftToPick = (match, team) => match.sets[team].filter((stone) => !stone.thrown);
export const stonesThrownThisEnd = (match, team) => match.sets[team].filter((stone) => stone.thrown).length;

/** Send stone `number` of the side whose turn it is. Answers the stone now moving on match.ice. */
export function throwStone(match, number, shot) {
  const team = teamUp(match);
  const mine = match.sets[team].find((stone) => stone.number === number);
  if (match.isOver || match.before !== null || !mine || mine.thrown) throw new Error(`stone ${number} cannot be thrown now`);
  mine.thrown = true;
  match.before = match.ice.stones.map((stone) => ({ ...stone }));
  match.piecesBefore = match.ice.pieces;
  match.ice.events = [];
  match.ice.sweeperEnergy = match.sweeperEnergy[team];
  return releaseStone(match.ice, createStone({ number, team, chips: mine.chips, mass: mine.mass }), shot);
}

/** Once everything has stopped: put back safe guards, keep the chips, count the end after its last stone. */
export function finishThrow(match) {
  const team = teamUp(match);
  const { ice, before, nth } = match;
  const thrown = ice.stones.find((stone) => stone.isThrown);
  const wasPutBack = removedSafeGuard(before, ice.stones, team, nth, match.sheet);
  if (wasPutBack) ice.stones = [...before, Object.assign(thrown, { inPlay: false })];
  for (const stone of ice.stones) match.sets[stone.team][stone.number - 1].chips = stone.chips;

  match.sweeperEnergy[team] = Math.min(match.legs[team], restSweepers(ice.sweeperEnergy, REST_AFTER_A_STONE));
  // A throw that is taken back takes its granite with it, and undoes what its brooms pushed.
  if (wasPutBack) layPieces(ice, match.piecesBefore);
  if (wasPutBack || !match.leavesPieces) ice.newPieces = [];
  settlePieces(ice);
  match.before = null;
  match.nth += 1;
  const done = { team, nth, number: thrown.number, wasPutBack, end: null };
  match.throws.push(done);
  if (nth === STONES_PER_END) done.end = finishEnd(match);
  return done;
}

function finishEnd(match) {
  const result = scoreEnd(match.ice.stones, match.sheet);
  if (result.team !== null) match.score[result.team] += result.points;
  const end = { ...result, endNumber: match.endNumber, hammer: match.hammer, score: [...match.score], throws: match.throws };
  match.ends.push(end);
  match.isOver = isMatchOver(match.score, match.endNumber, match.endsToPlay);
  return end;
}

/** Take the stones off for the next end; loose granite stays. The scoring side has given up the hammer; a blank end keeps it. */
export function startNextEnd(match) {
  const last = match.ends.at(-1);
  if (match.isOver || last?.endNumber !== match.endNumber) throw new Error('this end is not finished');
  match.hammer = nextHammer(match.hammer, last);
  match.endNumber += 1;
  match.nth = 1;
  match.throws = [];
  const { pieces } = match.ice;
  match.ice = createIce(match.sheet, [], FRESH_ENERGY, match.chipBite);
  layPieces(match.ice, pieces);
  match.sweeperEnergy = match.sweeperEnergy.map((energy, team) => Math.min(match.legs[team], restSweepers(energy, REST_BETWEEN_ENDS)));
  for (const set of match.sets) for (const stone of set) stone.thrown = false;
}
