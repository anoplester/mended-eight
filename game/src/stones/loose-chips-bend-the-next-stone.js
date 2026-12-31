// A hard hit that chips a stone leaves three to five pieces of granite on the ice, thrown a little way on in the
// direction of the hit. They lie there for the rest of the match. A stone that runs over them is slowed and hooks
// further the way it is curling, for both sides alike. Brooms push them to the edge of the lane they sweep, where
// they lie in a bank and still catch the next stone that crosses it.
import { luckFromSeed } from '../luck/numbers-from-a-seed.js';

/** A piece works on a stone whose middle is nearer than this, most of all when it runs right over it. */
export const PIECE_REACHES = 0.185;
/** At its strongest, how many times the ice's own friction one piece adds. */
const PIECE_DRAGS = 3;
/** At its strongest, the extra sideways pull of one piece on a stone with a full turn, in m/s each second. */
const PIECE_PULLS = 0.18;
/** Under this speed the pull fades, so that a stone about to stop on pieces settles instead of spinning round. */
const PULL_FADES_UNDER = 0.3;

/** Half the width brooms keep clear, further than a piece reaches, and how far ahead of the stone they work. */
export const LANE_HALF_WIDTH = 0.235;
const BANK_IS_DEEP = 0.05;
const BROOMS_REACH_TO = 0.95;
const CLEAR_BY = 0.4;
/** Energy it takes to push one piece one metre aside. A full sweep of a whole draw takes about 0.3. */
const PUSHING_COSTS = 0.2;

const FEWEST_PIECES = 3;
const MOST_PIECES = 5;
const FLIES_FROM = 0.08;
const FLIES_TO = 0.85;
const SPREADS = 0.32;
const KEEPS_FROM_THE_EDGE = 0.12;

/** The pieces one hit breaks off, worked out from the hit alone. Each has its own `shape`, 0 to 1. */
export function piecesFrom({ x, y, speed, heading }, sheet) {
  const luck = luckFromSeed(Math.round(x * 1e4) * 7919 + Math.round(y * 1e4) * 104729 + Math.round(speed * 1e4));
  const count = FEWEST_PIECES + Math.floor(luck() * (MOST_PIECES - FEWEST_PIECES + 1));
  // Each has a stretch of ice of its own, along and across, so they never lie in a heap.
  const [skips, starts] = [count === 4 ? 3 : 2, Math.floor(luck() * count)];
  const within = (slot) => (slot + 0.2 + 0.6 * luck()) / count;
  return Array.from({ length: count }, (_, i) => {
    const on = FLIES_FROM + (FLIES_TO - FLIES_FROM) * within(i);
    const across = (2 * within((i * skips + starts) % count) - 1) * SPREADS;
    const limit = sheet.halfWidth - KEEPS_FROM_THE_EDGE;
    return {
      x: Math.min(sheet.backLine, x + heading.x * on - heading.y * across),
      y: Math.max(-limit, Math.min(limit, y + heading.y * on + heading.x * across)),
      shape: luck(),
    };
  });
}

/** Put these pieces on the ice, in order up the sheet. The list is never changed in place, so copies of the ice can share it. */
export function layPieces(ice, pieces) {
  ice.pieces = [...pieces].sort((a, b) => a.x - b.x);
  ice.firstPieceAt = ice.pieces.length > 0 ? ice.pieces[0].x - PIECE_REACHES : Infinity;
}

/** How firmly the pieces under a stone at (x, y) hold it: 1 for running right over one. It grows and fades smoothly. */
export function holdOfPieces({ pieces }, x, y) {
  let hold = 0;
  for (let i = 0; i < pieces.length; i += 1) {
    const piece = pieces[i];
    const dx = piece.x - x;
    if (dx > PIECE_REACHES) break;
    if (dx < -PIECE_REACHES) continue;
    const dy = piece.y - y;
    const near = 1 - (dx * dx + dy * dy) / (PIECE_REACHES * PIECE_REACHES);
    if (near > 0) hold += near * near;
  }
  return hold;
}

/** What to add to the ice's friction, as a share of it. */
export const dragFromPieces = (hold) => PIECE_DRAGS * hold;
/** What to add to the sideways pull. */
export const pullFromPieces = (hold, speed) => (PIECE_PULLS * hold * speed * speed) / (speed * speed + PULL_FADES_UNDER * PULL_FADES_UNDER);

/** Brooms ahead of a swept stone move what lies in its lane to the nearer edge. Answers the energy that took. */
export function pushPiecesAside(ice, stone) {
  if (stone.x + BROOMS_REACH_TO + PIECE_REACHES < ice.firstPieceAt) return 0;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed === 0) return 0;
  const [ux, uy] = [stone.vx / speed, stone.vy / speed];
  let moved = null;
  let metres = 0;
  ice.pieces.forEach((piece, i) => {
    const [dx, dy] = [piece.x - stone.x, piece.y - stone.y];
    const ahead = dx * ux + dy * uy;
    if (ahead < 0 || ahead > BROOMS_REACH_TO) return;
    const across = dy * ux - dx * uy;
    // Pushed further out the nearer the stone comes, so a piece is seen to slide aside.
    const clear = Math.min(1, (BROOMS_REACH_TO - ahead) / (BROOMS_REACH_TO - CLEAR_BY)) * (LANE_HALF_WIDTH + BANK_IS_DEEP * piece.shape);
    if (Math.abs(across) >= clear) return;
    const push = (across < 0 ? -clear : clear) - across;
    const limit = ice.sheet.halfWidth - KEEPS_FROM_THE_EDGE / 2;
    moved ??= [...ice.pieces];
    moved[i] = { ...piece, x: piece.x - uy * push, y: Math.max(-limit, Math.min(limit, piece.y + ux * push)) };
    metres += Math.abs(push);
  });
  if (moved !== null) layPieces(ice, moved);
  return metres * PUSHING_COSTS;
}

/**
 * Worked out in the head, as a skip would: what the pieces beside a path take from a stone that stops at `toX`, in metres of run and
 * metres to the side it curls. `acrossAt(x)` is the path. The real slide has the last word.
 */
export function costOfCrossing(pieces, acrossAt, toX, iceDrag) {
  let hold = 0;
  for (const piece of pieces) {
    if (piece.x > toX) break;
    const off = (piece.y - acrossAt(piece.x)) / PIECE_REACHES;
    if (off * off < 1) hold += (16 / 15) * PIECE_REACHES * (1 - off * off) ** 2.5;
  }
  return { run: PIECE_DRAGS * hold, aside: (PIECE_PULLS * hold) / (2 * iceDrag) };
}
