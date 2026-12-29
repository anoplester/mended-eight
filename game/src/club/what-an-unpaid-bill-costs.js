// What the next match will feel like if a bill is left: worked out by sliding real stones, never guessed.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { FRESH_ENERGY } from '../sweeping/sweeping-bends-the-line.js';
import { ICE_DRAG, createIce, createStone, releaseStone, slideUntilRest } from '../stones/heavy-stones-slide-and-curl.js';
import { chipBite } from './twelve-matches-with-the-same-eight-stones.js';

const OPEN_SHEET = { ...SHEET, backLine: 99, halfWidth: 99, farHogLine: -99 };
const DRAW_TO_THE_BUTTON = Math.sqrt(2 * ICE_DRAG * -SHEET.releaseLine);

function drawOnce({ chips = 0, bite = 1, energy = FRESH_ENERGY, sweeps = false }) {
  const ice = createIce(OPEN_SHEET, [], energy, bite);
  const stone = releaseStone(ice, createStone({ chips }), { speed: DRAW_TO_THE_BUTTON, angle: 0, turn: 1 });
  slideUntilRest(ice, () => sweeps);
  return { ran: stone.x, curled: Math.abs(stone.y) };
}

/** Metres a full sweep adds for sweepers with this much strength. */
export const fullSweepAdds = (legs) => drawOnce({ energy: legs, sweeps: true }).ran - drawOnce({}).ran;

/** How a stone with these chips differs from a fresh one on ice this worn: { short, curl } in metres. */
export function chipsCost(chips, iceWear) {
  const [fresh, worn] = [drawOnce({}), drawOnce({ chips, bite: chipBite(iceWear) })];
  return { short: fresh.ran - worn.ran, curl: worn.curled - fresh.curled };
}
