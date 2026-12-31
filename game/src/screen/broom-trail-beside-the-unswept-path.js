// What a throw leaves on the ice: the aim line that fades past the hog line, the polished broom trail, where
// the stone stops swept and unswept, and at a take-out the chipped path beside a fresh stone's.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { COLORS, HOUSE, inHouse, write } from './where-things-go-on-screen.js';
import { inside } from './stones-show-their-number-and-chips.js';

const AIM_FADES_OVER = 2.2;
export const PATH_COLORS = { swept: '#0b6fae', unswept: '#5d6388', fresh: '#0d7a48', chipped: '#b3261a' };
/** Your struck stones and the rival's, dark enough to read on ice. */
const STRUCK_COLORS = ['#c96d08', '#6a2fc4'];

/** Solid to the far hog line, gone a little after it: the last of the curl is the player's to judge. */
export function drawAimLine(pen, path, broom) {
  inside(pen, HOUSE, () => {
    for (let i = 1; i < path.length; i += 1) {
      const seen = Math.min(1, (SHEET.farHogLine + AIM_FADES_OVER - path[i].x) / AIM_FADES_OVER);
      if (seen <= 0) break;
      stroke(pen, [path[i - 1], path[i]], inHouse, `rgba(214,60,20,${seen})`, 6);
    }
    const [x, y] = inHouse(0, broom);
    for (const [color, wide] of [['#ffffff', 9], [COLORS.ink, 5]]) {
      pen.strokeStyle = color;
      pen.lineWidth = wide;
      pen.beginPath();
      pen.moveTo(x - 15, y);
      pen.lineTo(x + 15, y);
      pen.moveTo(x, y - 15);
      pen.lineTo(x, y + 15);
      pen.stroke();
    }
  });
}

/** Swept ice: a smooth, polished band a little wider than the stone. */
export function drawBroomTrail(pen, trail) {
  inside(pen, HOUSE, () => {
    const wide = 2 * DRAWN_RADIUS * HOUSE.scale;
    for (const piece of trail) {
      if (piece.length < 2) continue;
      stroke(pen, piece, inHouse, 'rgba(96,156,214,.2)', wide * 1.24);
      stroke(pen, piece, inHouse, 'rgba(255,255,255,.34)', wide * 1.08);
      stroke(pen, piece, inHouse, 'rgba(255,255,255,.4)', wide * 0.8);
    }
  });
}

/** Where the stone goes, and a ring where it stops if it stays on the ice. Swept is the strong one; unswept is thin and pale, all but its ring. */
export function drawPathToRest(pen, { points: path, stop }, isSwept) {
  if (path.length < 2) return;
  const color = isSwept ? PATH_COLORS.swept : PATH_COLORS.unswept;
  inside(pen, HOUSE, () => {
    if (isSwept) {
      stroke(pen, path, inHouse, 'rgba(255,255,255,.85)', 14);
      stroke(pen, path, inHouse, color, 8);
    } else stroke(pen, path, inHouse, 'rgba(93,99,136,.5)', 2.5, [9, 9]);
  });
  const end = stop;
  if (end === null || end.x < HOUSE.fromX + 0.2) return;
  inside(pen, HOUSE, () => {
    const [x, y] = inHouse(end.x, end.y);
    pen.fillStyle = 'rgba(255,255,255,.45)';
    pen.strokeStyle = color;
    pen.lineWidth = isSwept ? 6 : 3.5;
    pen.beginPath();
    pen.arc(x, y, DRAWN_RADIUS * HOUSE.scale, 0, 7);
    pen.fill();
    pen.stroke();
  });
}

/** The way the stone would have gone on clean ice: thin, dashed, with a thin ring. */
export function drawCleanIcePath(pen, { points, stop }) {
  if (points.length < 2) return;
  inside(pen, HOUSE, () => {
    stroke(pen, points, inHouse, 'rgba(255,255,255,.8)', 6);
    stroke(pen, points, inHouse, PATH_COLORS.unswept, 3, [11, 9]);
    if (stop === null) return;
    pen.beginPath();
    pen.arc(...inHouse(stop.x, stop.y), DRAWN_RADIUS * HOUSE.scale, 0, 7);
    for (const [color, wide, dash] of [['rgba(255,255,255,.85)', 7, []], [PATH_COLORS.unswept, 3, [11, 9]]]) {
      pen.strokeStyle = color;
      pen.lineWidth = wide;
      pen.setLineDash(dash);
      pen.stroke();
    }
    pen.setLineDash([]);
  });
}

/** Where the thrown stone would send the one that matters most to the score: a thin line in its colour, and a faint ring where it stops. */
export function drawStruckPath(pen, { team, points, stop }) {
  inside(pen, HOUSE, () => {
    const color = STRUCK_COLORS[team];
    stroke(pen, points, inHouse, 'rgba(255,255,255,.7)', 5.5);
    stroke(pen, points, inHouse, color, 3);
    if (stop === null) return;
    // Faint, with a white edge, so it still shows on the blue ring.
    pen.globalAlpha = 0.7;
    pen.fillStyle = 'rgba(255,255,255,.4)';
    pen.beginPath();
    pen.arc(...inHouse(stop.x, stop.y), DRAWN_RADIUS * HOUSE.scale, 0, 7);
    pen.fill();
    for (const [paint, wide] of [['#ffffff', 7], [color, 3.5]]) {
      pen.strokeStyle = paint;
      pen.lineWidth = wide;
      pen.stroke();
    }
    pen.globalAlpha = 1;
  });
}

/** A name beside a place on the ice, wherever it hides the fewest stones and people. Answers the places it covers. A board may stand over the ice up to `boardTo`. */
export function nameAPlace(pen, { x: metresAlong, y: metresAcross }, name, color, hidden, size = 32, boardTo = 0) {
  if (metresAlong < HOUSE.fromX + 1) return [];
  const [x, y] = inHouse(metresAlong, metresAcross);
  pen.font = `900 ${size}px "Segoe UI", system-ui, sans-serif`;
  const half = pen.measureText(name).width / 2;
  const covers = ([cx, cy]) => hidden.reduce((sum, [hx, hy, radius]) => sum + (Math.abs(hx - cx) < half + radius && Math.abs(hy - cy) < 14 + radius ? 1 : 0), cx - half < boardTo ? 9 : 0);
  const spots = [[0, -48], [0, 58], [half + 40, 0], [half * 0.8, 62], [half * 0.8, -56], [-half * 0.8, 62], [-half * 0.8, -56], [-half - 40, 0], [half + 14, 84], [half + 14, -80]].map(([dx, dy]) => [x + dx, y + dy]);
  const [cx, cy] = spots.reduce((a, b) => (covers(b) < covers(a) ? b : a));
  inside(pen, HOUSE, () => nameOnIce(pen, name, cx, cy + 9, color, 'center', size));
  return [-0.8, 0, 0.8].map((share) => [cx + share * half, cy, 16]);
}

/**
 * The first by rank of `spots` ([x, y, rank] in pixels) where `words` cover nothing: no place in `hidden` ([x, y, radius]),
 * and not the ice the stone has still to cross (`lane`: { from, to, top, bottom }). Answers [x, y, half, tall] or null.
 */
export function clearSpot(pen, words, size, spots, hidden, lane) {
  pen.font = `900 ${size}px "Segoe UI", system-ui, sans-serif`;
  const half = pen.measureText(words).width / 2 + 8;
  const tall = size / 2 + 4;
  const isClear = ([cx, cy]) =>
    cx - half > HOUSE.x + 6 && cx + half < HOUSE.x + HOUSE.width - 6 && cy - tall > HOUSE.y + 6 && cy + tall < HOUSE.y + HOUSE.height - 6 &&
    !(cx + half > lane.from && cx - half < lane.to && cy + tall > lane.top && cy - tall < lane.bottom) &&
    hidden.every(([hx, hy, radius]) => Math.hypot(Math.max(0, Math.abs(hx - cx) - half), Math.max(0, Math.abs(hy - cy) - tall)) > radius);
  const spot = spots.filter(isClear).sort((a, b) => a[2] - b[2])[0];
  return spot === undefined ? null : [spot[0], spot[1], half, tall];
}

/**
 * A name for a ring, on clear ice only: never on a stone, a person, a path, the button, or the stone's way. A thin line
 * leads to its ring. With no clear ice there is no name: the plank says it. Answers the places it covers.
 */
export function nameARing(pen, stop, name, color, hidden, lane, size = 28) {
  const [x, y] = inHouse(stop.x, stop.y);
  const spots = [];
  for (let dx = -260; dx <= 260; dx += 20) for (let dy = -220; dy <= 220; dy += 20) spots.push([x + dx, y + dy, Math.hypot(dx * 0.7, dy)]);
  const spot = clearSpot(pen, name, size, spots, hidden, lane);
  if (spot === null) return [];
  const [cx, cy, half, tall] = spot;
  inside(pen, HOUSE, () => {
    const ring = DRAWN_RADIUS * HOUSE.scale + 2;
    const [nearX, nearY] = [Math.max(cx - half, Math.min(cx + half, x)), cy + Math.sign(y - cy) * tall];
    const long = Math.hypot(nearX - x, nearY - y);
    if (long > ring + 6) {
      pen.strokeStyle = color;
      pen.lineWidth = 3;
      pen.beginPath();
      pen.moveTo(nearX, nearY);
      pen.lineTo(x + ((nearX - x) * ring) / long, y + ((nearY - y) * ring) / long);
      pen.stroke();
    }
    nameOnIce(pen, name, cx, cy + size * 0.36, color, 'center', size);
  });
  return [-1, -0.5, 0, 0.5, 1].map((share) => [cx + share * half, cy, tall]);
}

/** Where the gap was written first, so it does not hop about while the stones part. It moves only if one of them runs over it. */
const gapStoodAt = new WeakMap();

/** Whether a stone has slid under the words at `spot` ([x, y, half, tall], or null when there was no room). */
export const isRunOver = (spot, stones) => spot !== null && stones.some((stone) => {
  const [x, y] = inHouse(stone.x, stone.y);
  return stone.inPlay && Math.hypot(Math.max(0, Math.abs(x - spot[0]) - spot[2]), Math.max(0, Math.abs(y - spot[1]) - spot[3])) < DRAWN_RADIUS * HOUSE.scale;
});

/** Beside the gap, above or below the two paths, clear of every stone and of both names. */
function placeTheGap(pen, words, [gx, y0, y1], [nameX, chippedY, freshY], stones) {
  const spots = [90, 130, 170, 220, 270, 330].flatMap((aside) => [-aside, aside * 0.7].flatMap((dx) => [70, 100, 130].flatMap((dy) => [[gx + dx, Math.max(y0, y1) + dy, aside + dy], [gx + dx, Math.min(y0, y1) - dy, aside + dy + 1]])));
  const names = [chippedY, freshY].flatMap((y) => [-150, -90, -30, 30, 90, 150].map((dx) => [nameX + dx, y, 62]));
  const lying = stones.filter((stone) => stone.inPlay).map((stone) => [...inHouse(stone.x, stone.y), DRAWN_RADIUS * HOUSE.scale + 4]);
  return clearSpot(pen, words, 60, spots, [...names, ...lying], { from: 0, to: 0, top: 0, bottom: 0 });
}

/** At a take-out: the line the chipped stone took, the line a fresh one would have, and the gap at the hit. */
export function drawChippedBesideFresh(pen, slide, stones) {
  const { track, fresh, touch } = slide;
  const near = fresh.filter((point) => point.x <= touch.x + 0.02);
  if (near.length < 2) return;
  inside(pen, HOUSE, () => {
    for (const [path, color, dash] of [[track, PATH_COLORS.chipped, []], [near, PATH_COLORS.fresh, [15, 9]]]) {
      stroke(pen, path, inHouse, 'rgba(255,255,255,.75)', 11);
      stroke(pen, path, inHouse, color, 6.5, dash);
    }
    const chippedIsLower = touch.gap > 0;
    const at = (path, x) => path.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
    const beside = Math.min(HOUSE.fromX + 1.6, touch.x - 1.6);
    const [cx, cy] = inHouse(beside, at(track, beside).y);
    const [, fy] = inHouse(beside, at(near, beside).y);
    nameOnIce(pen, 'CHIPPED', cx, cy + (chippedIsLower ? 54 : -24), PATH_COLORS.chipped, 'center', 50);
    nameOnIce(pen, 'FRESH STONE', cx, fy + (chippedIsLower ? -24 : 54), PATH_COLORS.fresh, 'center', 50);
    // The gap, measured where they reach the stone that was hit.
    const [gx, y0] = inHouse(touch.x - 0.42, at(track, touch.x - 0.42).y);
    const [, y1] = inHouse(touch.x, at(near, touch.x - 0.42).y);
    pen.strokeStyle = COLORS.ink;
    pen.lineWidth = 3;
    pen.beginPath();
    for (const y of [y0, y1]) {
      pen.moveTo(gx - 9, y);
      pen.lineTo(gx + 9, y);
    }
    pen.moveTo(gx, y0);
    pen.lineTo(gx, y1);
    pen.stroke();
    const words = `${Math.round(100 * Math.abs(touch.gap))} cm`;
    if (!gapStoodAt.has(slide) || isRunOver(gapStoodAt.get(slide), stones)) gapStoodAt.set(slide, placeTheGap(pen, words, [gx, y0, y1], [cx, cy, fy], stones));
    const spot = gapStoodAt.get(slide);
    if (spot) nameOnIce(pen, words, spot[0], spot[1] + 21, COLORS.ink, 'center', 60);
  });
}

export function nameOnIce(pen, name, x, y, color, align, size) {
  pen.font = `900 ${size}px "Segoe UI", system-ui, sans-serif`;
  const half = pen.measureText(name).width / 2 + 8;
  const side = align === 'center' ? Math.max(half, Math.min(HOUSE.width - half, x)) : x;
  const level = Math.max(HOUSE.y + 28, Math.min(HOUSE.y + HOUSE.height - 10, y));
  pen.textAlign = align;
  pen.textBaseline = 'alphabetic';
  pen.lineJoin = 'round';
  pen.strokeStyle = 'rgba(255,255,255,.95)';
  pen.lineWidth = 8;
  pen.strokeText(name, side, level);
  write(pen, name, side, level, { size, color, weight: 900, align });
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
