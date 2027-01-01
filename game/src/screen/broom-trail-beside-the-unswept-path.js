// What a throw leaves on the ice: the polished broom trail, where
// the stone stops swept and unswept, and at a take-out the chipped path beside a fresh stone's.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { COLORS, HOUSE, inHouse, write } from './where-things-go-on-screen.js';
import { inside } from './stones-show-their-number-and-chips.js';

export const PATH_COLORS = { swept: '#0b6fae', unswept: '#5d6388', fresh: '#0d7a48', chipped: '#b3261a' };
/** Your struck stones and the rival's, dark enough to read on ice. */
const STRUCK_COLORS = ['#c96d08', '#6a2fc4'];

/** A cross on the tee line where the throw is pointed. */
export function drawBroomToAimAt(pen, line) {
  inside(pen, HOUSE, () => {
    const [x, y] = inHouse(0, line);
    for (const [color, wide] of [['#ffffff', 8], [COLORS.ink, 4]]) {
      pen.strokeStyle = color;
      pen.lineWidth = wide;
      pen.beginPath();
      pen.moveTo(x - 12, y);
      pen.lineTo(x + 12, y);
      pen.moveTo(x, y - 12);
      pen.lineTo(x, y + 12);
      pen.stroke();
    }
  });
}

/** Metres between two strokes of the brooms on the ice, and how far each lies slantwise. */
const STROKES_APART = 0.05;
const STROKE_LEANS = 0.1;

/** The marks the brooms leave along `piece`: fine strokes across it that all lean one way, some longer than others. `half` is the most they reach, in metres. */
export function brushStrokes(piece, half) {
  const strokes = [];
  let left = 0;
  for (let i = 1; i < piece.length; i += 1) {
    const [a, b] = [piece[i - 1], piece[i]];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    if (long === 0) continue;
    const [hx, hy] = [(b.x - a.x) / long, (b.y - a.y) / long];
    for (; left < long; left += STROKES_APART) {
      const i = strokes.length;
      const [from, to] = [-half * (0.62 + 0.38 * Math.sin(i * 2.4)), half * (0.62 + 0.38 * Math.sin(i * 1.7 + 1))];
      const at = (aside) => ({ x: a.x + hx * (left + (STROKE_LEANS * aside) / half) - hy * aside, y: a.y + hy * (left + (STROKE_LEANS * aside) / half) + hx * aside });
      strokes.push([at(from), at(to)]);
    }
    left -= long;
  }
  return strokes;
}

/** Swept ice: a bright band a little wider than the stone, with the strokes of the brooms across it and shavings along its edges. */
export function drawBroomTrail(pen, trail) {
  inside(pen, HOUSE, () => {
    const wide = 2 * DRAWN_RADIUS * HOUSE.scale;
    for (const piece of trail) {
      if (piece.length < 2) continue;
      // Wet from the brooms: smooth and deep blue, with a bright edge on the far side and fine brush marks in it.
      for (const [paint, share] of [['rgba(70,120,205,.12)', 1.42], ['rgba(70,120,205,.2)', 1.26], ['#f6fbff', 1.12], ['#b4d9f7', 1], ['#c9e6fb', 0.7], ['#dcf0fd', 0.36]]) stroke(pen, piece, inHouse, paint, wide * share);
      brushStrokes(piece, DRAWN_RADIUS * 0.9).forEach((mark, i) => stroke(pen, mark, inHouse, i % 2 ? 'rgba(255,255,255,.55)' : 'rgba(80,146,214,.2)', 1.6));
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
    pen.beginPath();
    pen.arc(x, y, DRAWN_RADIUS * HOUSE.scale, 0, 7);
    pen.fill();
    // With a white edge, so it shows on the blue ring too.
    for (const [paint, wide] of [['#ffffff', isSwept ? 10 : 9], [color, isSwept ? 6 : 4]]) {
      pen.strokeStyle = paint;
      pen.lineWidth = wide;
      pen.stroke();
    }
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

/** At a hit, where the struck stone is going: a strong line in its colour to its ring, or to an arrow where it leaves the ice. */
export function drawWhereItGoes(pen, { team, points, stop }) {
  if (stop !== null) drawStruckPath(pen, { team, points, stop });
  inside(pen, HOUSE, () => {
    const color = STRUCK_COLORS[team];
    stroke(pen, points, inHouse, 'rgba(255,255,255,.9)', 12);
    stroke(pen, points, inHouse, color, 6.5);
    const [end, before] = [points.at(-1), points.findLast(({ x, y }) => Math.hypot(x - points.at(-1).x, y - points.at(-1).y) > 0.1)];
    if (stop !== null || before === undefined) return;
    const [[x, y], [fromX, fromY]] = [inHouse(end.x, end.y), inHouse(before.x, before.y)];
    const way = Math.atan2(y - fromY, x - fromX);
    pen.beginPath();
    for (const [turn, far] of [[0, 24], [2.3, 22], [-2.3, 22]]) pen.lineTo(x + Math.cos(way + turn) * far, y + Math.sin(way + turn) * far);
    pen.closePath();
    pen.lineJoin = 'round';
    pen.strokeStyle = '#ffffff';
    pen.lineWidth = 6;
    pen.stroke();
    pen.fillStyle = color;
    pen.fill();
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

/** How large the line that says why is written. */
const REASON = 21;
const WHY_COLOR = '#33384f';
const BEST_COLOR = '#0c7440';

/**
 * The first by rank of `spots` ([x, y, rank] in pixels) where `words` cover nothing: no place in `hidden` ([x, y, radius]),
 * and not the ice the stone has still to cross (`lane`: { from, to, top, bottom }). A line `below` the words takes room too. Answers [x, y, half, tall] or null.
 */
export function clearSpot(pen, words, size, spots, hidden, lane, below = null) {
  const wide = (said, high) => {
    pen.font = `900 ${high}px "Segoe UI", system-ui, sans-serif`;
    return pen.measureText(said).width / 2 + 8;
  };
  const half = Math.max(wide(words, size), below === null ? 0 : wide(below, REASON));
  const tall = size / 2 + 4 + (below === null ? 0 : REASON * 0.6);
  const isClear = ([cx, cy]) =>
    cx - half > HOUSE.x + 6 && cx + half < HOUSE.x + HOUSE.width - 6 && cy - tall > HOUSE.y + 6 && cy + tall < HOUSE.y + HOUSE.height - 6 &&
    !(cx + half > lane.from && cx - half < lane.to && cy + tall > lane.top && cy - tall < lane.bottom) &&
    hidden.every(([hx, hy, radius]) => Math.hypot(Math.max(0, Math.abs(hx - cx) - half), Math.max(0, Math.abs(hy - cy) - tall)) > radius);
  const spot = spots.filter(isClear).sort((a, b) => a[2] - b[2])[0];
  return spot === undefined ? null : [spot[0], spot[1], half, tall];
}

/** Pixels between a ring and its name, nearest first, so the line between them is short, and how far round the ring the name may stand. */
const NAME_IS_OFF = [16, 28, 44, 62];
const ROUND_THE_RING = 32;
/** Where each name stood last, as [place round the ring, pixels off], so it does not hop about. */
const nameStood = new Map();

/** Where a name so wide and tall may stand: right beside the ring at `x`, `y`, all the way round it. Each is [x, y, half, tall, round, off]. */
export function placesBesideARing([x, y], half, tall, offs = NAME_IS_OFF) {
  const ring = DRAWN_RADIUS * HOUSE.scale + 2;
  return offs.flatMap((off) => Array.from({ length: ROUND_THE_RING }, (_, round) => {
    const [cos, sin] = [Math.cos((round * 2 * Math.PI) / ROUND_THE_RING), Math.sin((round * 2 * Math.PI) / ROUND_THE_RING)];
    // Pushed out along this direction until the box of words is `off` clear of the ring.
    let far = ring + off;
    while (Math.hypot(Math.max(0, Math.abs(cos * far) - half), Math.max(0, Math.abs(sin * far) - tall)) < ring + off) far += 2;
    return [x + cos * far, y + sin * far, half, tall, round, off];
  }));
}

/**
 * A name for a ring, always right beside it, with a short line between the two. It takes the nearest place that covers nothing: no place in
 * `hidden` ([x, y, radius]) and not the ice the stone has still to cross (`lane`). With no such place it stands where it covers the least, and never
 * over a stone's number, a ring or another name (`never`, the same way). `why` is a second line, left out where only the name fits. `stands` { key, room } keeps
 * a name that changes in its place: it always takes the room of `room`. `offs` are how far off the ring it may
 * stand, in pixels; its line to the ring crosses nothing in `never`. `isBest` writes it in white on green. Answers the places it covers.
 */
export function nameARing(pen, stop, name, color, hidden, lane, { size = 28, why = null, never = [], stands = { key: name, room: name }, offs = NAME_IS_OFF, isBest = false } = {}) {
  const [x, y] = inHouse(stop.x, stop.y);
  const wide = (said, high) => {
    pen.font = `900 ${high}px "Segoe UI", system-ui, sans-serif`;
    return pen.measureText(said).width / 2 + 8;
  };
  const covers = ([cx, cy, half, tall], places) => places.reduce((sum, [hx, hy, radius]) => sum + Math.max(0, radius - Math.hypot(Math.max(0, Math.abs(hx - cx) - half), Math.max(0, Math.abs(hy - cy) - tall))), 0);
  const isInView = ([cx, cy, half, tall]) => cx - half > HOUSE.x + 6 && cx + half < HOUSE.x + HOUSE.width - 6 && cy - tall > HOUSE.y + 6 && cy + tall < HOUSE.y + HOUSE.height - 6;
  const isInTheLane = ([cx, cy, half, tall]) => cx + half > lane.from && cx - half < lane.to && cy + tall > lane.top && cy - tall < lane.bottom;
  const [stoodRound, stoodOff] = nameStood.get(stands.key) ?? [];
  // The line from the ring to the nearest edge of the words; what lies right at the ring itself does not count.
  const crosses = ([cx, cy, half, tall]) => {
    const [dx, dy] = [Math.max(cx - half, Math.min(cx + half, x)) - x, Math.max(cy - tall, Math.min(cy + tall, y)) - y];
    return never.some(([hx, hy, radius]) => {
      const along = Math.max(0, Math.min(1, ((hx - x) * dx + (hy - y) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(hx - x, hy - y) > radius && Math.hypot(x + along * dx - hx, y + along * dy - hy) < radius;
    });
  };
  const nearness = ([, , , , round, off]) => (round === stoodRound && off === stoodOff ? -1 : off + 3 * Math.abs(Math.cos((round * 2 * Math.PI) / ROUND_THE_RING)));
  const around = (below) => placesBesideARing([x, y], Math.max(wide(stands.room, size), below === null ? 0 : wide(below, REASON)), size / 2 + 4 + (below === null ? 0 : REASON * 0.6), offs).filter(isInView);
  const nearestClear = (below) => around(below).filter((place) => !isInTheLane(place) && covers(place, never) === 0 && covers(place, hidden) === 0 && !crosses(place)).sort((a, b) => nearness(a) - nearness(b))[0];
  let said = why;
  let place = why === null ? undefined : nearestClear(why);
  if (place === undefined) {
    said = null;
    place = nearestClear(null) ?? around(null).map((each) => [each, 100 * covers(each, never) + covers(each, hidden) + (isInTheLane(each) ? 20 : 0)]).sort((a, b) => a[1] - b[1])[0]?.[0];
  }
  if (place === undefined) return [];
  const [cx, cy, half, tall, round, off] = place;
  nameStood.set(stands.key, [round, off]);
  inside(pen, HOUSE, () => {
    const ring = DRAWN_RADIUS * HOUSE.scale + 2;
    const [nearX, nearY] = [Math.max(cx - half + 4, Math.min(cx + half - 4, x)), Math.max(cy - tall + 2, Math.min(cy + tall - 2, y))];
    const long = Math.hypot(nearX - x, nearY - y);
    const ends = [[x + ((nearX - x) * ring) / long, y + ((nearY - y) * ring) / long], [nearX, nearY]];
    for (const [paint, thick] of [['rgba(255,255,255,.9)', 9], [color, 4.5]]) {
      pen.strokeStyle = paint;
      pen.lineWidth = thick;
      pen.lineCap = 'round';
      pen.beginPath();
      for (const end of ends) pen.lineTo(...end);
      pen.stroke();
    }
    if (isBest) {
      pen.fillStyle = BEST_COLOR;
      pen.strokeStyle = '#ffffff';
      pen.lineWidth = 4;
      pen.beginPath();
      pen.roundRect(cx - half + 2, cy - tall, 2 * half - 4, 2 * tall, 9);
      pen.fill();
      pen.stroke();
      write(pen, name, cx, cy + size * 0.36, { size, weight: 900, align: 'center', color: '#ffffff' });
    } else nameOnIce(pen, name, cx, cy + size * 0.36 - (said === null ? 0 : REASON * 0.55), color, 'center', size);
    if (said !== null) nameOnIce(pen, said, cx, cy + size * 0.36 + REASON * 0.62, WHY_COLOR, 'center', REASON);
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
    // Not while a stone lies or slides there: its number comes first.
    for (const [name, y, color] of [['CHIPPED', cy + (chippedIsLower ? 54 : -24), PATH_COLORS.chipped], ['FRESH STONE', fy + (chippedIsLower ? -24 : 54), PATH_COLORS.fresh]]) {
      pen.font = '900 50px "Segoe UI", system-ui, sans-serif';
      const half = pen.measureText(name).width / 2;
      if (!isRunOver([Math.max(half + 8, cx), y - 18, half, 24], stones)) nameOnIce(pen, name, cx, y, color, 'center', 50);
    }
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

export function stroke(pen, points, place, color, width, dash = []) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineJoin = 'round';
  pen.setLineDash(dash);
  pen.beginPath();
  points.forEach((point, i) => (i === 0 ? pen.moveTo(...place(point.x, point.y)) : pen.lineTo(...place(point.x, point.y))));
  pen.stroke();
  pen.setLineDash([]);
}
