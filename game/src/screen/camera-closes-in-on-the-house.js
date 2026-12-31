// The camera over the ice. It stands as close to the house as it can with every stone in play still in view,
// steps back while you aim, so the whole line shows, and follows a stone in from the hog line.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { HOUSE } from './where-things-go-on-screen.js';

/** From here the sheet fills the window from side to side. */
export const FAR_VIEW = { scale: HOUSE.height / (2 * SHEET.halfWidth), toX: 2.1 };
const CLOSEST = 152;
const ROOM_ROUND_A_STONE = DRAWN_RADIUS + 0.02;
/** Ice kept in view behind a stone on its way in, for the trail and the sweepers. */
const ROOM_BEHIND = 0.9;
/** Beside the result board the house stands further to the right. */
const BESIDE_THE_BOARD = { scale: FAR_VIEW.scale, toX: 1.86 };
/** The card of a finished end stands over the edge of the ice, so the camera makes room for it, in metres. */
const ROOM_FOR_THE_CARD = 0.28;
const MOVES_IN = 0.35;

/** Where the camera wants to be for what the match shows now: { scale, toX }. */
export function viewFor({ phase, match, slide }) {
  if (phase === 'result') return BESIDE_THE_BOARD;
  // A stone right behind the house must not be cut off by the edge of the ice.
  const toX = Math.max(FAR_VIEW.toX, ...match.ice.stones.filter((stone) => stone.inPlay).map((stone) => stone.x + ROOM_ROUND_A_STONE)) + (phase === 'end' ? ROOM_FOR_THE_CARD : 0);
  if (phase === 'aim') return { scale: FAR_VIEW.scale, toX };
  let scale = CLOSEST;
  for (const stone of match.ice.stones) {
    if (!stone.inPlay) continue;
    const isComing = phase === 'slide' && stone === slide.stone && slide.touch === null;
    scale = Math.min(scale, HOUSE.height / 2 / (Math.abs(stone.y) + ROOM_ROUND_A_STONE), HOUSE.width / (toX - stone.x + (isComing ? ROOM_BEHIND : ROOM_ROUND_A_STONE)));
  }
  return { scale: Math.max(FAR_VIEW.scale, scale), toX };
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
