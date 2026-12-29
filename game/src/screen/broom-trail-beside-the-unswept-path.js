// What a throw leaves on the ice: the aim line that fades past the hog line, the broom trail where it was
// swept, and faint paths for the same throw unswept and for a fresh stone.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { STONE_RADIUS } from '../stones/struck-stones-take-the-weight.js';
import { COLORS, HOUSE, STRIP, inHouse, inStrip, write } from './where-things-go-on-screen.js';
import { inside } from './stones-show-their-number-and-chips.js';

const AIM_FADES_OVER = 2.2;
const VIEWS = [[HOUSE, inHouse], [STRIP, inStrip]];

/** Solid to the far hog line, gone a little after it: the last of the curl is the player's to judge. */
export function drawAimLine(pen, path, broom) {
  for (const [area, place] of VIEWS) {
    inside(pen, area, () => {
      for (let i = 1; i < path.length; i += 1) {
        const seen = Math.min(1, (SHEET.farHogLine + AIM_FADES_OVER - path[i].x) / AIM_FADES_OVER);
        if (seen <= 0) break;
        stroke(pen, [path[i - 1], path[i]], place, `rgba(214,72,30,${seen})`, area === HOUSE ? 5 : 3);
      }
      const [x, y] = place(0, broom);
      pen.strokeStyle = COLORS.ink;
      pen.lineWidth = 4;
      const arm = area === HOUSE ? 13 : 6;
      pen.beginPath();
      pen.moveTo(x - arm, y);
      pen.lineTo(x + arm, y);
      pen.moveTo(x, y - arm);
      pen.lineTo(x, y + arm);
      pen.stroke();
    });
  }
}

/** Swept ice: a pale polished band as wide as the brooms, with the marks of the strokes across it. */
export function drawBroomTrail(pen, trail) {
  for (const [area, place] of VIEWS) {
    inside(pen, area, () => {
      const wide = area === HOUSE ? 1.5 * STONE_RADIUS * HOUSE.scale : 8;
      for (const piece of trail) {
        if (piece.length < 2) continue;
        stroke(pen, piece, place, 'rgba(60,150,205,.42)', wide * 1.35);
        stroke(pen, piece, place, 'rgba(255,255,255,.8)', wide * 0.8);
        if (area !== HOUSE) continue;
        pen.strokeStyle = 'rgba(38,112,168,.85)';
        pen.lineWidth = 2.5;
        pen.beginPath();
        let next = piece[0].x;
        for (const point of piece) {
          if (point.x < next) continue;
          next = point.x + 0.13;
          const [x, y] = place(point.x, point.y);
          pen.moveTo(x - 5, y - wide * 0.62);
          pen.lineTo(x + 5, y + wide * 0.62);
        }
        pen.stroke();
      }
    });
  }
}

/** A faint dashed path with its name beside its far end. */
export function drawFaintPath(pen, path, name, color, below) {
  if (path === null || path.length < 2) return;
  for (const [area, place] of VIEWS) inside(pen, area, () => stroke(pen, path, place, color, area === HOUSE ? 4 : 2, area === HOUSE ? [12, 9] : [5, 4]));
  const end = path.at(-1);
  if (end.x < HOUSE.fromX + 0.6) return;
  inside(pen, HOUSE, () => {
    const [x, y] = inHouse(end.x, end.y);
    pen.strokeStyle = color;
    pen.lineWidth = 3;
    pen.beginPath();
    pen.arc(x, y, STONE_RADIUS * HOUSE.scale, 0, 7);
    pen.stroke();
    // The name has a pale outline and no box. Above, it sits past the path's end; below, before it.
    pen.font = '800 23px "Segoe UI", system-ui, sans-serif';
    const align = below ? 'right' : 'left';
    pen.textAlign = align;
    pen.lineJoin = 'round';
    pen.strokeStyle = 'rgba(255,255,255,.92)';
    pen.lineWidth = 6;
    const side = below ? Math.max(HOUSE.x + 190, x - 24) : Math.min(HOUSE.x + HOUSE.width - 170, x + 20);
    const top = Math.max(HOUSE.y + 26, Math.min(HOUSE.y + HOUSE.height - 10, y + (below ? 40 : -22)));
    pen.strokeText(name, side, top);
    write(pen, name, side, top, { size: 23, color, weight: 800, align });
  });
}

function stroke(pen, points, place, color, width, dash = []) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineJoin = 'round';
  pen.setLineDash(dash);
  pen.beginPath();
  points.forEach((point, i) => (i === 0 ? pen.moveTo(...place(point.x, point.y)) : pen.lineTo(...place(point.x, point.y))));
  pen.stroke();
  pen.setLineDash([]);
}
