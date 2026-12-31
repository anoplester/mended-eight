// A small sign under the speaker: E, or a click on it, starts a single match of eight ends, and brings you back to
// the winter from it. It hangs there only while no stone has been thrown, so no match is ever lost by a slip. On the bills
// page only the key works.
import { COLORS, PICTURE, sign, write } from './where-things-go-on-screen.js';

export const longMatchButton = { x: 10, y: 44, width: 98, height: 33 };

/** Whether a single match may start now. `shown` is what is on screen: a match, or null on the page between matches. */
export const isSignOut = (shown) => shown === null || (shown.phase === 'plan' && shown.match.endNumber === 1);

export function drawLongMatchSign(pen, isLongMatch) {
  const { x, y, width } = longMatchButton;
  sign(pen, longMatchButton, { snow: false });
  write(pen, isLongMatch ? 'WINTER' : '8 ENDS', x + width / 2, y + 25, { size: 20, weight: 900, align: 'center', color: COLORS.warm });
}

/** A click on the sign reaches nothing else. */
export function listenForTheLongMatch(canvas, getShown, change) {
  canvas.addEventListener('pointerdown', (event) => {
    const box = canvas.getBoundingClientRect();
    const [x, y] = [((event.clientX - box.left) * PICTURE.width) / box.width, ((event.clientY - box.top) * PICTURE.height) / box.height];
    const { x: left, y: top, width, height } = longMatchButton;
    if (x < left || y < top || x > left + width || y > top + height || getShown() === null || !isSignOut(getShown())) return;
    event.stopImmediatePropagation();
    change();
  });
  addEventListener('keydown', (event) => {
    if (event.code === 'KeyE' && !event.repeat && isSignOut(getShown())) change();
  });
}
