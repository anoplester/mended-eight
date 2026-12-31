// One fixed 1280 x 800 picture, scaled to the window. The ice runs off the left edge and fills most of it;
// the roof shows on the other three sides. Nothing is drawn over the house but stones, paths and people.
import { SHEET } from '../sheet/sheet-dimensions.js';

export const PICTURE = { width: 1280, height: 800 };

/** The window on the ice. `scale` (pixels a metre) and `toX` (metres at its right edge) are moved by the camera. */
export const HOUSE = {
  x: 0, y: 108, width: 1114, height: 576, scale: 576 / (2 * SHEET.halfWidth), toX: 2.1,
  /** Metres at its left edge. */
  get fromX() {
    return this.toX - this.width / this.scale;
  },
};
/** The whole length of the sheet, let into the wooden board along the near side of the ice. */
export const STRIP = { x: 10, y: 687, width: 1094, height: 15, fromX: SHEET.releaseLine - 0.5, toX: 2.2 };
/** The plank along the bottom, where your stones stand, and the free roof behind the house, for signs. */
export const PLANK = { x: 0, y: 706, width: 1280, height: 94 };
export const SIGN = { x: 1120, y: 236, width: 152, height: 450 };
/** Between throws a sign may stand over the edge of the ice: then no stone lies there. */
export const WIDE_SIGN = { ...SIGN, x: 1086, width: 186 };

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
  pen.fillStyle = 'rgba(10,8,24,.45)';
  pen.beginPath();
  pen.roundRect(x + 9, y + 11, width, height, 6);
  pen.fill();
  pen.fillStyle = frame;
  pen.beginPath();
  pen.roundRect(x, y, width, height, 6);
  pen.fill();
  pen.fillStyle = 'rgba(255,220,170,.28)';
  pen.fillRect(x + 3, y + 2, width - 6, 2);
  pen.fillStyle = slate;
  pen.fillRect(x + 5, y + 6, width - 10, height - 11);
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
