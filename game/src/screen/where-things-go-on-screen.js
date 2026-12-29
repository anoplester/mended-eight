// One fixed 1280 x 800 picture, scaled to the window. The house from above is the largest thing and
// nothing is ever drawn over it but stones, paths and the broom trail.
import { SHEET } from '../sheet/sheet-dimensions.js';

export const PICTURE = { width: 1280, height: 800 };

export const HOUSE = { x: 212, y: 156, width: 856, height: 466, scale: 466 / (2 * SHEET.halfWidth), fromX: -6.72 };
export const STRIP = { x: 12, y: 632, width: 1256, height: 52, fromX: SHEET.releaseLine - 0.5, toX: 2.2 };
export const LEFT_PANEL = { x: 12, y: 156, width: 188, height: 466 };
export const RIGHT_PANEL = { x: 1080, y: 156, width: 188, height: 466 };
export const BOTTOM = { y: 694, height: 96 };

/** From metres on the sheet to the big house view. */
export const inHouse = (x, y) => [HOUSE.x + (x - HOUSE.fromX) * HOUSE.scale, HOUSE.y + HOUSE.height / 2 + y * HOUSE.scale];

const stripScale = STRIP.width / (STRIP.toX - STRIP.fromX);
/** From metres on the sheet to the slim strip, which shows the whole length. */
export const inStrip = (x, y) => [STRIP.x + (x - STRIP.fromX) * stripScale, STRIP.y + STRIP.height / 2 + (y * STRIP.height) / (2 * SHEET.halfWidth)];

export const COLORS = {
  ice: '#e8f2f7',
  ink: '#1d1a2b',
  panel: '#2a2440',
  panelEdge: '#4a4068',
  text: '#fff6e6',
  quiet: '#b9adca',
  you: '#ffab2e',
  rival: '#7a3fc4',
  good: '#7fe0a0',
  bad: '#ff8f78',
  warm: '#ffc873',
  chip: '#e2483d',
};
export const TEAM_NAMES = ['MENDED EIGHT', 'WATER TOWER'];
export const TEAM_COLORS = [COLORS.you, COLORS.rival];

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

export function panel(pen, { x, y, width, height }, color = COLORS.panel, edge = COLORS.panelEdge) {
  pen.fillStyle = color;
  pen.strokeStyle = edge;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.roundRect(x, y, width, height, 8);
  pen.fill();
  pen.stroke();
}

export const percent = (share) => `${Math.round(100 * share)}%`;
