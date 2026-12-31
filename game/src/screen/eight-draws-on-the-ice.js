// Between matches your eight stones lie on the ice, each with the way its draw to the button would go today: a smooth
// stone gets there, a chipped one curls away and stops short. Every line is the same real slide, turned about the
// button so that it comes past its own stone. Mark a stone for a regrind and its line goes home.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { waysOfADraw } from '../club/what-an-unpaid-bill-costs.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { PATH_COLORS, nameOnIce } from './broom-trail-beside-the-unswept-path.js';
import { drawStone, inside } from './stones-show-their-number-and-chips.js';
import { HOUSE, inHouse } from './where-things-go-on-screen.js';

const STONES = 8;
const RADIUS = 41;
/** Two rows at the near end of the ice, one stone between two others, so every line has a way through. */
const ROWS = [58, 144];
const EDGE = 50;
const FAINT = 0.42;
const GOES_HOME_IN = 0.4;
/** A line is drawn through this many points, so one can turn into another. */
const POINTS = 48;

export const stoneSpot = (number) => ({ x: ROWS[number % 2], y: HOUSE.y + EDGE + ((number - 1) * (HOUSE.height - 2 * EDGE)) / (STONES - 1), radius: RADIUS });

const known = new Map();

/**
 * The draw of stone `number` with this much wear: { path, short }. `path` is in metres from the button and starts at the
 * stone's place on the ice; it is null if the stone would not get even that far. `short` is how far from the button it stops.
 */
export function drawOfStone({ number, chips, mass }, iceWear) {
  const key = `${number} ${chips} ${mass} ${iceWear}`;
  if (!known.has(key)) {
    const spot = stoneSpot(number);
    const [sx, sy] = [(spot.x - HOUSE.width) / HOUSE.scale + HOUSE.toX, (spot.y - HOUSE.y - HOUSE.height / 2) / HOUSE.scale];
    // The upper four curl up and the lower four down: the two turns of the handle, mirror images of each other.
    const side = sy < 0 ? -1 : 1;
    const slide = waysOfADraw({ chips, mass }, iceWear).now.map(({ x, y }) => ({ x, y: side * y }));
    const short = Math.hypot(slide.at(-1).x, slide.at(-1).y);
    const from = slide.findIndex(({ x, y }) => Math.hypot(x, y) <= Math.hypot(sx, sy));
    let path = null;
    if (from >= 0) {
      const turn = Math.atan2(sy, sx) - Math.atan2(slide[from].y, slide[from].x);
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      path = evenly(slide.slice(from).map(({ x, y }) => ({ x: x * cos - y * sin, y: x * sin + y * cos })));
    }
    known.set(key, { path, short });
  }
  return known.get(key);
}

function evenly(path) {
  return Array.from({ length: POINTS }, (_, i) => {
    const at = (i / (POINTS - 1)) * (path.length - 1);
    const [a, b] = [path[Math.floor(at)], path[Math.ceil(at)]];
    const share = at - Math.floor(at);
    return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share };
  });
}

/** The stone as the bills would leave it. */
export const asPaidFor = (stone, choice) => (choice.regrind.includes(stone.number) ? { ...stone, chips: 0 } : stone);

/** Which stones stand out: those marked and the one pointed at, or with neither the one that needs it most. */
export function stonesThatStandOut({ winter, choice, pointedAt = null }) {
  const out = [...new Set([...choice.regrind, ...(pointedAt === null ? [] : [pointedAt])])];
  if (out.length > 0) return out;
  const worst = winter.stones.reduce((a, b) => (b.chips > a.chips ? b : a));
  return worst.chips > 0 ? [worst.number] : [];
}

/** `page` holds the winter, the choice, the stone pointed at and when each mark was last changed. */
export function drawEightDraws(pen, page) {
  const { winter, choice, clock, changedAt = {} } = page;
  const wear = choice.flood ? 0 : winter.iceWear;
  const strong = stonesThatStandOut(page);
  const order = [...winter.stones].sort((a, b) => strong.includes(a.number) - strong.includes(b.number));
  inside(pen, HOUSE, () => {
    for (const stone of order) {
      const isStrong = strong.includes(stone.number);
      const [now, paid] = [drawOfStone(stone, wear), drawOfStone(asPaidFor(stone, choice), wear)];
      const isMarked = choice.regrind.includes(stone.number);
      // The old line stays where it was, faint, so you see what the regrind buys.
      if (isMarked) drawLine(pen, now, PATH_COLORS.chipped, 0.5);
      const other = isMarked ? now : drawOfStone({ ...stone, chips: 0 }, wear);
      const share = Math.min(1, (clock - (changedAt[stone.number] ?? -9)) / GOES_HOME_IN);
      drawLine(pen, between(other, paid, share), asPaidFor(stone, choice).chips > 0 ? PATH_COLORS.chipped : PATH_COLORS.fresh, isStrong ? 1 : FAINT);
    }
  });
  for (const stone of winter.stones) {
    const { x, y, radius } = stoneSpot(stone.number);
    if (choice.regrind.includes(stone.number)) {
      pen.strokeStyle = PATH_COLORS.fresh;
      pen.lineWidth = 8;
      pen.beginPath();
      pen.arc(x, y, radius + 3, 0, 7);
      pen.stroke();
    }
    drawStone(pen, x, y, radius, { ...stone, team: 0 });
  }
  // One label at a time: the stone pointed at, or the one marked last.
  const told = page.pointedAt ?? strong.at(-1);
  if (told !== undefined && told !== null) sayHowShort(pen, winter.stones[told - 1], wear);
}

/** A line part of the way from one draw to another. */
function between(from, to, share) {
  if (share >= 1 || from.path === null || to.path === null) return to;
  return { path: to.path.map((point, i) => ({ x: from.path[i].x + (point.x - from.path[i].x) * share, y: from.path[i].y + (point.y - from.path[i].y) * share })) };
}

function drawLine(pen, { path }, color, strength) {
  if (path === null) return;
  pen.globalAlpha = strength;
  pen.lineJoin = 'round';
  for (const [paint, wide] of [['rgba(255,255,255,.8)', strength === 1 ? 12 : 0], [color, strength === 1 ? 7 : 4]]) {
    if (wide === 0) continue;
    pen.strokeStyle = paint;
    pen.lineWidth = wide;
    pen.beginPath();
    path.forEach(({ x, y }, i) => (i === 0 ? pen.moveTo(...inHouse(x, y)) : pen.lineTo(...inHouse(x, y))));
    pen.stroke();
  }
  pen.fillStyle = 'rgba(255,255,255,.55)';
  pen.strokeStyle = color;
  pen.lineWidth = strength === 1 ? 6 : 3.5;
  pen.beginPath();
  pen.arc(...inHouse(path.at(-1).x, path.at(-1).y), DRAWN_RADIUS * HOUSE.scale, 0, 7);
  pen.fill();
  pen.stroke();
  pen.globalAlpha = 1;
}

/** How large the metres are written. */
export const LABEL = 58;

function sayHowShort(pen, stone, wear) {
  if (stone.chips === 0) return;
  const { path, short } = drawOfStone(stone, wear);
  const spot = stoneSpot(stone.number);
  const isUpper = spot.y < HOUSE.y + HOUSE.height / 2;
  const [x, y] = path === null ? [spot.x + 270, spot.y] : inHouse(path.at(-1).x, path.at(-1).y);
  const words = `${short.toFixed(1)} m short`;
  // On the outer side of the ring, away from the other lines, and clear of the stones at the near end.
  const beside = (isUpper ? -1 : 1) * (path === null ? 0 : DRAWN_RADIUS * HOUSE.scale + 38);
  pen.font = `900 ${LABEL}px "Segoe UI", system-ui, sans-serif`;
  // Clear of both rows of stones.
  const nearest = ROWS[1] + RADIUS + 14 + pen.measureText(words).width / 2;
  nameOnIce(pen, words, Math.max(nearest, x), y + beside + LABEL * 0.36, PATH_COLORS.chipped, 'center', LABEL);
}
