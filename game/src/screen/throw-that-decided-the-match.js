// The one throw that decided the match, drawn on the ice: the way the stone came, and how the stones lay after it. In
// the last end it lies under the final stones; from an earlier end it is drawn in small on the result board.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { COLORS, HOUSE, TEAM_COLORS, inHouse } from './where-things-go-on-screen.js';
import { drawStone, inside } from './stones-show-their-number-and-chips.js';

const WAY = '#0b6fae';
const RINGS = ['#2f67ad', '#f4f8fc', '#cf4436', '#f4f8fc'];

function drawWay(pen, track, place, wide) {
  for (const [color, width] of [['rgba(255,255,255,.85)', wide * 2], [WAY, wide]]) {
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    pen.beginPath();
    track.forEach(({ x, y }, i) => (i === 0 ? pen.moveTo(...place(x, y)) : pen.lineTo(...place(x, y))));
    pen.stroke();
  }
}

/** On the big ice, under the stones. */
export const drawTheThrow = (pen, { track }) => inside(pen, HOUSE, () => drawWay(pen, track, inHouse, 7));

/** In small inside `box`: the house, the stones after the throw and the thrown one ringed. */
export function drawTheThrowInSmall(pen, { track, stones, team, number }, box) {
  const scale = box.width / 6.2;
  const place = (x, y) => [box.x + box.width - (2.05 - x) * scale, box.y + box.height / 2 + y * scale];
  inside(pen, box, () => {
    pen.fillStyle = '#e3ecf8';
    pen.fillRect(box.x, box.y, box.width, box.height);
    SHEET.ringRadii.forEach((radius, i) => {
      pen.fillStyle = RINGS[i];
      pen.beginPath();
      pen.arc(...place(0, 0), radius * scale, 0, 7);
      pen.fill();
    });
    drawWay(pen, track, place, 4);
    for (const stone of stones) {
      const isIt = stone.team === team && stone.number === number;
      const [x, y] = place(stone.x, stone.y);
      if (isIt) {
        pen.strokeStyle = COLORS.ink;
        pen.lineWidth = 5;
        pen.beginPath();
        pen.arc(x, y, DRAWN_RADIUS * scale + 3, 0, 7);
        pen.stroke();
      }
      drawStone(pen, x, y, DRAWN_RADIUS * scale, stone, { isNumbered: false });
    }
  });
  pen.strokeStyle = TEAM_COLORS[team];
  pen.lineWidth = 4;
  pen.strokeRect(box.x, box.y, box.width, box.height);
}
