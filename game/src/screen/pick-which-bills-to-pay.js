// Mouse, touch and keys on the page between matches: stones to regrind, bills to pay, on to the next match.
import { FLOOD_THE_ICE, REGRIND_ONE_STONE, REST_THE_SWEEPERS, priceOf } from '../club/purse-never-pays-for-everything.js';
import { isWinterOver } from '../club/twelve-matches-with-the-same-eight-stones.js';
import { PICTURE } from './where-things-go-on-screen.js';
import { billButton, newWinterButton, playButton, stoneSpot } from './three-bills-and-one-small-purse.js';

const isIn = (box, x, y) => x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;

/** The number of the stone lying there on the bills page, or null. */
export function stoneAt(x, y) {
  for (let number = 1; number <= 8; number += 1) {
    const spot = stoneSpot(number);
    if (Math.hypot(spot.x - x, spot.y - y) <= spot.radius + 3) return number;
  }
  return null;
}

/** Mark or unmark something to pay for, if the purse still reaches. `what` is a stone number, 'flood' or 'rest'. */
export function mark(page, what) {
  const { winter, choice } = page;
  if (isWinterOver(winter)) return;
  const left = winter.purse - priceOf(choice);
  if (typeof what === 'number') {
    const before = choice.regrind;
    if (choice.regrind.includes(what)) choice.regrind = choice.regrind.filter((number) => number !== what);
    else if (winter.stones[what - 1].chips > 0 && left >= REGRIND_ONE_STONE) choice.regrind = [...choice.regrind, what].sort((a, b) => a - b);
    // The line on the ice moves from here on.
    if (choice.regrind !== before) page.changedAt = { ...page.changedAt, [what]: page.clock };
    return;
  }
  const isNeeded = what === 'flood' ? winter.iceWear > 0 : winter.legs < 1;
  if (choice[what]) choice[what] = false;
  else if (isNeeded && left >= (what === 'flood' ? FLOOD_THE_ICE : REST_THE_SWEEPERS)) choice[what] = true;
}

/** `getPage` answers the page now shown, or null during a match. `goOn` starts the next match, `restart` a new winter. */
export function listenForBills(canvas, getPage, { goOn, restart }) {
  const askThenRestart = (page) => (page.asksAgain ? restart() : (page.asksAgain = true));
  const onward = (page) => (isWinterOver(page.winter) ? restart() : goOn());

  const at = (event) => {
    const box = canvas.getBoundingClientRect();
    return [((event.clientX - box.left) * PICTURE.width) / box.width, ((event.clientY - box.top) * PICTURE.height) / box.height];
  };
  canvas.addEventListener('pointermove', (event) => {
    const page = getPage();
    if (page !== null) page.pointedAt = event.pointerType === 'mouse' ? stoneAt(...at(event)) : null;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const page = getPage();
    if (page === null) return;
    const [x, y] = at(event);
    event.stopImmediatePropagation();
    if (isIn(newWinterButton, x, y)) return askThenRestart(page);
    page.asksAgain = false;
    if (isIn(playButton, x, y)) return onward(page);
    const stone = stoneAt(x, y);
    if (stone !== null) mark(page, stone);
    else if (isIn(billButton(0), x, y)) mark(page, 'flood');
    else if (isIn(billButton(1), x, y)) mark(page, 'rest');
  });
  addEventListener('keydown', (event) => {
    const page = getPage();
    if (page === null || event.repeat) return;
    event.stopImmediatePropagation();
    const digit = /^(?:Digit|Numpad)([1-8])$/.exec(event.code)?.[1];
    if (event.code === 'Enter') onward(page);
    else if (digit) mark(page, Number(digit));
    else if (event.code === 'KeyF') mark(page, 'flood');
    else if (event.code === 'KeyR') mark(page, 'rest');
  });
}
