// The one throw that decided the match, drawn on the ice: the way the stone came, and how the stones lay after it. In
// the last end it lies under the final stones too; the result board always shows it in small, on the same painted ice.
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { COLORS, HOUSE, TEAM_COLORS, inHouse } from './where-things-go-on-screen.js';
import { drawIceInSmall } from './rooftop-rink-from-high-above.js';
import { drawStone, inside } from './stones-show-their-number-and-chips.js';
import { cloth } from './painted-in-warm-light.js';

const WAY = '#0b6fae';
/** The small picture: metres from side to side, and from the button to its right edge. */
const SHOWN = { wide: 6, toX: 2.05 };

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
  const scale = box.width / SHOWN.wide;
  const place = (x, y) => [box.x + box.width - (SHOWN.toX - x) * scale, box.y + box.height / 2 + y * scale];
  pen.beginPath();
  pen.roundRect(box.x - 5, box.y - 5, box.width + 10, box.height + 10, 5);
  cloth(pen, TEAM_COLORS[team], [box.x - 5, box.y - 5, box.width + 10, box.height + 10]);
  inside(pen, box, () => {
    drawIceInSmall(pen, box, SHOWN.toX, scale);
    drawWay(pen, track, place, 5);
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
}
