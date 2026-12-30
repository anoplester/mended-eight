// When an end is over, a tape runs from the button to the closest stone, with the distance on it.
import { distanceToButton, touchesHouse } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { COLORS, HOUSE, inHouse } from './where-things-go-on-screen.js';
import { nameAPlace } from './broom-trail-beside-the-unswept-path.js';

export function drawTape(pen, stones, sheet, boardTo = 0) {
  const [closest] = stones.filter((stone) => touchesHouse(stone, sheet)).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (!closest) return;
  const [x0, y0] = inHouse(0, 0);
  // Only to the near edge of the stone, so its number stays clear.
  const length = distanceToButton(closest);
  const share = Math.max(0, 1 - (DRAWN_RADIUS * 0.72) / Math.max(length, 1e-6));
  const [x1, y1] = inHouse(closest.x * share, closest.y * share);
  for (const [color, wide] of [[COLORS.ink, 7], ['#ffe14d', 3.5]]) {
    pen.strokeStyle = color;
    pen.lineWidth = wide;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(x0, y0);
    pen.lineTo(x1, y1);
    pen.stroke();
  }
  const hidden = stones.filter((stone) => stone.inPlay).map((stone) => [...inHouse(stone.x, stone.y), DRAWN_RADIUS * HOUSE.scale]);
  nameAPlace(pen, closest, `${distanceToButton(closest).toFixed(2)} m`, COLORS.ink, hidden, 46, boardTo);
}
