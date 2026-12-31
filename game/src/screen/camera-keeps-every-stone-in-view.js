// The camera over the ice. It always shows the sheet from side to side, from before the hog line to behind the house,
// so a stone's whole path can be seen, and moves along only to keep a stone behind the house or a sign clear.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { HOUSE } from './where-things-go-on-screen.js';

/** The sheet fills the window from side to side. */
const SCALE = HOUSE.height / (2 * SHEET.halfWidth);
/** Metres shown behind the button. */
const BEHIND = 2.1;
/** While a wide sign stands before the hog line, less ice shows behind the house. */
const BEHIND_WITH_A_SIGN = 1.88;
const ROOM_ROUND_A_STONE = DRAWN_RADIUS + 0.02;
const MOVES_IN = 0.35;

/** Where the camera wants to be for what the match shows now: { scale, toX }. */
export function viewFor({ phase, match }) {
  // A stone right behind the house must not be cut off by the edge of the ice.
  const furthest = match.ice.stones.filter((stone) => stone.inPlay).map((stone) => stone.x + ROOM_ROUND_A_STONE);
  return { scale: SCALE, toX: Math.max(phase === 'end' ? BEHIND_WITH_A_SIGN : BEHIND, ...furthest) };
}

let shown = null;
let clock = 0;

/** Move a little towards that view. A new match starts there at once. */
export function moveCamera(game) {
  const view = viewFor(game);
  const passed = game.clock - clock;
  const share = shown !== game || passed < 0 ? 1 : 1 - Math.exp(-passed / MOVES_IN);
  shown = game;
  clock = game.clock;
  HOUSE.scale += (view.scale - HOUSE.scale) * share;
  HOUSE.toX += (view.toX - HOUSE.toX) * share;
}
