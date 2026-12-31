// One fixed 1280 x 800 picture, scaled to the window, all of it seen from high above. The ice fills more than half of it, from just
// before the hog line to just behind the house. Round it lies the snowy roof with its low wall, and beyond the wall, most of all
// behind the house, the streets far below. Signs stand there too, never on the ice.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { cloth, tone } from './painted-in-warm-light.js';

export const PICTURE = { width: 1280, height: 800 };

/** The ice, from side to side of the sheet and to its end. `scale` is pixels a metre, `toX` the metres at its right edge. */
export const HOUSE = {
  x: 0, y: 140, width: 1072, height: 556, scale: 556 / (2 * SHEET.halfWidth), toX: 2.45,
  /** Metres at its left edge. */
  get fromX() {
    return this.toX - this.width / this.scale;
  },
};
/** Inside this the roof, beyond it the drop: the top of the low wall runs along both lines, this thick. */
export const ROOF_EDGE = { top: 87, right: 1102, thick: 12 };
/** The corner where the roof reaches out to the picture's edge, with the water tower on it: its upper edge. */
export const CORNER = { y: 566 };
/** The plank along the bottom, where your stones stand. */
export const PLANK = { x: 0, y: 714, width: 1280, height: 86 };
/** The whole length of the sheet in small, on the plank, only while a stone is still on its way to the ice in view. */
export const STRIP = { x: 20, y: PLANK.y + 12, width: 500, height: 16, fromX: SHEET.releaseLine - 0.5, toX: 2.2 };
/** Where signs stand: behind the house at the end of the roof, all with their feet here, so the street shows above them. */
export const SIGN = { x: 1084, width: 190, foot: 706 };
export const signOf = (height) => ({ x: SIGN.x, y: SIGN.foot - height, width: SIGN.width, height });

/** From metres on the sheet to the big house view. */
export const inHouse = (x, y) => [HOUSE.x + HOUSE.width - (HOUSE.toX - x) * HOUSE.scale, HOUSE.y + HOUSE.height / 2 + y * HOUSE.scale];

const stripScale = STRIP.width / (STRIP.toX - STRIP.fromX);
export const inStrip = (x, y) => [STRIP.x + (x - STRIP.fromX) * stripScale, STRIP.y + STRIP.height / 2 + (y * STRIP.height) / (2 * SHEET.halfWidth)];

export const COLORS = {
  ice: '#e8f2f7',
  ink: '#1d1a2b',
  panel: '#211c2e',
  panelEdge: '#6d4a35',
  text: '#fff6e6',
  quiet: '#b9adca',
  you: '#ffab2e',
  rival: '#7a3fc4',
  good: '#7fe0a0',
  bad: '#ff8f78',
  warm: '#ffc873',
  chip: '#e2483d',
};
export const YOUR_CLUB = 'MENDED EIGHT';
export const TEAM_COLORS = [COLORS.you, COLORS.rival];
/** The rival's colour, light enough to read as text on dark wood. */
export const RIVAL_TEXT = '#d9b8ff';

export function write(pen, text, x, y, { size = 24, color = COLORS.text, align = 'left', weight = 700 } = {}) {
  pen.font = `${weight} ${size}px "Segoe UI", system-ui, -apple-system, sans-serif`;
  pen.fillStyle = color;
  pen.textAlign = align;
  pen.textBaseline = 'alphabetic';
  pen.fillText(text, x, y);
}

/** Write over several lines inside `width`. Answers the y below the last line. */
export function writeWrapped(pen, text, x, y, width, { size = 22, line = size * 1.18, ...style } = {}) {
  let row = '';
  pen.font = `${style.weight ?? 700} ${size}px "Segoe UI", system-ui, -apple-system, sans-serif`;
  const rows = [];
  for (const word of text.split(' ')) {
    const longer = row === '' ? word : `${row} ${word}`;
    if (row !== '' && pen.measureText(longer).width > width) {
      rows.push(row);
      row = word;
    } else row = longer;
  }
  rows.push(row);
  for (const each of rows) {
    write(pen, each, x, y, { size, ...style });
    y += line;
  }
  return y;
}

/** A slate sign in a wooden frame with snow along its top: every card in the game stands on the roof as one. */
export function sign(pen, { x, y, width, height }, { slate = COLORS.panel, frame = COLORS.panelEdge, snow = true } = {}) {
  // The same warm light as on the roof: a soft shadow down and to the right, a frame lit along its upper left.
  for (const [off, dark] of [[12, 0.12], [8, 0.18], [4, 0.26]]) {
    pen.fillStyle = `rgba(20,14,48,${dark})`;
    pen.beginPath();
    pen.roundRect(x + off * 0.8, y + off, width, height, 8);
    pen.fill();
  }
  pen.beginPath();
  pen.roundRect(x, y, width, height, 7);
  cloth(pen, frame, [x, y, width, height], { edge: 0.8 });
  const face = pen.createLinearGradient(x, y, x + width * 0.5, y + height);
  for (const [at, share] of [[0, 0.13], [0.45, 0], [1, -0.2]]) face.addColorStop(at, tone(slate, share));
  pen.fillStyle = face;
  pen.beginPath();
  pen.roundRect(x + 5, y + 5, width - 10, height - 10, 4);
  pen.fill();
  // The frame stands out a little, so it shades the slate along its top and left.
  pen.fillStyle = 'rgba(10,6,28,.3)';
  pen.fillRect(x + 5, y + 5, width - 10, 2.5);
  pen.fillRect(x + 5, y + 5, 2.5, height - 10);
  if (snow) snowAlong(pen, x - 3, y + 3, width + 6, 9);
}

/** A soft, uneven line of snow lying on an edge, lit from the left and blue underneath. */
export function snowAlong(pen, x, y, width, deep) {
  for (const [color, drop] of [['#8f9dcb', 2.5], ['#f2f5ff', 0]]) {
    pen.fillStyle = color;
    pen.beginPath();
    pen.moveTo(x, y + drop);
    for (let i = 0; i <= width; i += 12) pen.quadraticCurveTo(x + i - 6, y + drop - deep * (0.75 + 0.35 * Math.sin((x + i) * 0.21 + y)), x + Math.min(i, width), y + drop - deep * (0.55 + 0.3 * Math.sin((x + i) * 0.13)));
    pen.lineTo(x + width, y + drop);
    pen.quadraticCurveTo(x + width / 2, y + drop + 3, x, y + drop);
    pen.fill();
  }
}

/** The largest size, up to `biggest`, at which the words fit in `width`. */
export function sizeToFit(pen, words, width, biggest) {
  pen.font = `900 ${biggest}px "Segoe UI", system-ui, sans-serif`;
  return Math.min(biggest, Math.floor((biggest * width) / pen.measureText(words).width));
}

export const percent = (share) => `${Math.round(100 * share)}%`;
