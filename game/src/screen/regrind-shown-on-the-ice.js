// What a regrind buys, seen on the ice: the same draw to the button by the marked stone, as it is now and once it is
// ground smooth. Both ways are real slides of the game's own physics.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { waysOfADraw } from '../club/what-an-unpaid-bill-costs.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { PATH_COLORS } from './broom-trail-beside-the-unswept-path.js';
import { drawStone, inside } from './stones-show-their-number-and-chips.js';

const RINGS = ['#2f67ad', '#f4f8fc', '#cf4436', '#f4f8fc'];
/** Metres of ice shown: from before the hog line to the back of the house. */
const [FROM, TO] = [-7.4, 1.95];
const known = new Map();

function waysFor({ chips, mass }, iceWear) {
  const key = `${chips} ${mass} ${iceWear}`;
  if (!known.has(key)) known.set(key, waysOfADraw({ chips, mass }, iceWear));
  return known.get(key);
}

/** `stone` is one of your eight, chips and all. */
export function drawRegrindOnTheIce(pen, stone, iceWear, box) {
  const scale = box.width / (TO - FROM);
  const { now, reground } = waysFor(stone, iceWear);
  // Both ends stay in the picture, however far apart they are.
  const middle = (now.at(-1).y + reground.at(-1).y) / 2;
  const place = ({ x, y }) => [box.x + (x - FROM) * scale, box.y + box.height / 2 + (y - middle) * scale];
  inside(pen, box, () => {
    pen.fillStyle = '#dbe7f6';
    pen.fillRect(box.x, box.y, box.width, box.height);
    SHEET.ringRadii.forEach((radius, i) => {
      pen.fillStyle = RINGS[i];
      pen.beginPath();
      pen.arc(...place({ x: 0, y: 0 }), radius * scale, 0, 7);
      pen.fill();
    });
    pen.fillStyle = RINGS[2];
    pen.fillRect(place({ x: SHEET.farHogLine, y: 0 })[0] - 2, box.y, 4, box.height);
    for (const [path, color, dash] of [[reground, PATH_COLORS.fresh, [12, 7]], [now, PATH_COLORS.chipped, []]]) {
      for (const [paint, wide] of [['rgba(255,255,255,.8)', 8], [color, 4.5]]) {
        pen.strokeStyle = paint;
        pen.lineWidth = wide;
        pen.lineJoin = 'round';
        pen.setLineDash(paint === color ? dash : []);
        pen.beginPath();
        path.forEach((point, i) => (i === 0 ? pen.moveTo(...place(point)) : pen.lineTo(...place(point))));
        pen.stroke();
      }
    }
    pen.setLineDash([]);
    const radius = DRAWN_RADIUS * scale * 1.35;
    drawStone(pen, ...place(reground.at(-1)), radius, { ...stone, chips: 0, team: 0 }, { isNumbered: false });
    drawStone(pen, ...place(now.at(-1)), radius, { ...stone, team: 0 }, { isNumbered: false });
  });
}
