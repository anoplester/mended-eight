// A stone takes most of its slide to reach the ice in view. Until then the whole sheet shows in small on the plank,
// with every stone on it, so you can see it coming.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { COLORS, HOUSE, STRIP, TEAM_COLORS, inStrip } from './where-things-go-on-screen.js';

const RINGS = ['#2f67ad', '#f4f8fc', '#cf4436'];

/** Not yet in the big view. */
export const isFarOff = (slide) => slide.stone.inPlay && slide.stone.x < HOUSE.fromX;

export function drawWholeSheet(pen, stones) {
  pen.fillStyle = '#120d18';
  pen.fillRect(STRIP.x - 3, STRIP.y - 3, STRIP.width + 6, STRIP.height + 6);
  pen.fillStyle = '#dfe9f6';
  pen.fillRect(STRIP.x, STRIP.y, STRIP.width, STRIP.height);
  const [x, y] = inStrip(0, 0);
  const wide = STRIP.width / (STRIP.toX - STRIP.fromX);
  SHEET.ringRadii.slice(0, 3).forEach((radius, i) => {
    pen.fillStyle = RINGS[i];
    pen.beginPath();
    pen.ellipse(x, y, radius * wide, (radius * STRIP.height) / (2 * SHEET.halfWidth), 0, 0, 7);
    pen.fill();
  });
  pen.fillStyle = RINGS[2];
  for (const line of [SHEET.releaseLine, SHEET.farHogLine]) pen.fillRect(inStrip(line, 0)[0] - 1.5, STRIP.y, 3, STRIP.height);
  for (const stone of stones) {
    if (!stone.inPlay) continue;
    pen.fillStyle = TEAM_COLORS[stone.team];
    pen.strokeStyle = COLORS.ink;
    pen.lineWidth = 1.5;
    pen.beginPath();
    pen.arc(...inStrip(stone.x, stone.y), stone.isThrown ? 6.5 : 4, 0, 7);
    pen.fill();
    pen.stroke();
  }
}
