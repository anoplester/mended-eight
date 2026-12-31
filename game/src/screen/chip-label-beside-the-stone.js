// One short line beside a chipped stone: how many chips it has and what they do to this very throw. While you aim it
// stands over the stone in the rack; while the stone slides it goes along with it, on clear ice only.
import { sayChips } from '../turns/what-chips-do-to-this-throw.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { clearSpot, nameOnIce } from './broom-trail-beside-the-unswept-path.js';
import { rackSpot } from './rack-plan-and-hammer-cards.js';
import { COLORS, HOUSE, PLANK, inHouse, write } from './where-things-go-on-screen.js';

const ON_ICE = 25;
const ON_THE_PLANK = 21;
const INK = '#a3271c';
/** Where the label stood beside the stone last time, so it does not hop about. */
const stoodAt = new WeakMap();

/** Answers whether it was shown. */
export function drawChipsOverTheRack(pen, effect, held) {
  const words = sayChips(effect);
  if (words === null) return false;
  pen.font = `800 ${ON_THE_PLANK}px "Segoe UI", system-ui, sans-serif`;
  const half = pen.measureText(words).width / 2;
  write(pen, words, Math.max(12 + half, Math.min(536 - half, rackSpot(held).x)), PLANK.y + 21, { size: ON_THE_PLANK, weight: 800, align: 'center', color: '#ffb09c' });
  return true;
}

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
