// How the scripted player spends the purse: rest tired sweepers first, then the worst stones, then the ice.
import { mark } from '../game/src/screen/pick-which-bills-to-pay.js';

export function payByNeed(page) {
  const { winter } = page;
  if (winter.legs <= 0.4) mark(page, 'rest');
  for (const stone of [...winter.stones].sort((a, b) => b.chips - a.chips)) if (stone.chips >= 3 && (page.choice.rest || winter.legs > 0.4)) mark(page, stone.number);
  if (winter.iceWear >= 2) mark(page, 'flood');
}
