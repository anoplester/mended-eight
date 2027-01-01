// One short line beside a chipped stone while it slides: how many chips it has and what they do to this very throw. It goes
// along with the stone, on clear ice only.
import { sayChips } from '../turns/what-chips-do-to-this-throw.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { clearSpot, nameOnIce } from './broom-trail-beside-the-unswept-path.js';
import { HOUSE, inHouse } from './where-things-go-on-screen.js';

const ON_ICE = 25;
const INK = '#a3271c';
/** Where the label stood beside the stone last time, so it does not hop about. */
const stoodAt = new WeakMap();

/** `hidden` is a list of [x, y, radius] it may not cover, `lane` the ice still to be crossed. */
export function drawChipsBesideTheStone(pen, slide, hidden, lane) {
  const words = sayChips(slide.chipEffect);
  if (words === null || slide.stone.x < HOUSE.fromX) return;
  const [x, y] = inHouse(slide.stone.x, slide.stone.y);
  const ring = DRAWN_RADIUS * HOUSE.scale;
  const before = stoodAt.get(slide);
  // Beside means beside: above or below the stone, or a little behind it.
  const places = [-1, 1].flatMap((side) => [0, 12, 24, 40, 60].flatMap((far) => [0, 30, 60, 90, 120, 150, 180, 210, 240].map((back) => [-back, side * (ring + 26 + far)])));
  const spot = clearSpot(pen, words, ON_ICE, [...(before ? [before] : []), ...places].map(([dx, dy], i) => [x + dx, y + dy, before && i === 0 ? -1 : 2 * Math.abs(dy) - dx]), hidden, lane);
  if (spot === null) return;
  stoodAt.set(slide, [spot[0] - x, spot[1] - y]);
  nameOnIce(pen, words, spot[0], spot[1] + ON_ICE * 0.36, INK, 'center', ON_ICE);
}
