// The choice between two of your stones, on the ice itself: the way each would go with this very aim, to where it stops or first
// touches another, and there a ring with the stone's number and its chance. The held one is strong, the other thin and pale.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { DRAWN_RADIUS, placeStones } from './bigger-stones-that-touch-truly.js';
import { nameARing, stroke } from './broom-trail-beside-the-unswept-path.js';
import { inside } from './stones-show-their-number-and-chips.js';
import { COLORS, HOUSE, PLANK, inHouse, percent, write } from './where-things-go-on-screen.js';

export const HELD_COLOR = '#c8390b';
export const BESIDE_COLOR = '#6b5a86';
const SIZE = { held: 46, beside: 42 };
/** As wide as such a name ever gets, so that it stays in its place when the chance comes in. */
const WIDEST = '8 · 100%';
const RING = DRAWN_RADIUS * HOUSE.scale;
/** Further back than this an end is out of the picture, in metres: an arrow at the edge points to it. */
const IN_VIEW_FROM = HOUSE.fromX + DRAWN_RADIUS + 0.06;
const DOTS_A_SECOND = 3;
/** No name may cover the house: it stands on the bare ice round it, with a line to its ring, and so up to this far off, in pixels. */
const THE_HOUSE = [...inHouse(0, 0), Math.max(...SHEET.ringRadii) * HOUSE.scale + 3];
const NAME_MAY_BE_OFF = Array.from({ length: 36 }, (_, i) => 8 + i * 18);

/** "5 · 64%", and while the chance for this aim is being worked out three quiet dots instead of it. */
export const sayChance = ({ number, chance }, clock = 0) => `${number} · ${chance === null ? '.'.repeat(1 + (Math.floor(clock * DOTS_A_SECOND) % 3)) : percent(chance)}`;

/** Where the ring of a way is drawn: at its end, or, like the stones themselves, far enough back that it touches a stone and never lies over it. */
export function ringOf(way, stones) {
  const spot = drawnWay(way, stones).at(-1);
  const limit = HOUSE.height / HOUSE.scale / 2 - DRAWN_RADIUS;
  return { x: spot.x, y: Math.max(-limit, Math.min(limit, spot.y)) };
}

/** The way as far as its ring. */
function drawnWay({ path, ends }, stones) {
  if (ends !== 'touches') return path;
  const placed = placeStones(stones);
  let last = path.length - 1;
  while (last > 0 && placed.some((stone) => Math.hypot(stone.x - path[last].x, stone.y - path[last].y) < 2 * DRAWN_RADIUS)) last -= 1;
  return path.slice(0, last + 1);
}

export const isInView = ({ x }) => x >= IN_VIEW_FROM;
const atTheEdge = (ring) => (isInView(ring) ? ring : { x: IN_VIEW_FROM, y: ring.y });

/** Both ways, the held one over the other. Under the stones, so they never hide one. */
export function drawTwoPaths(pen, { held, beside }, stones) {
  inside(pen, HOUSE, () => {
    if (beside) {
      const way = drawnWay(beside, stones);
      stroke(pen, way, inHouse, 'rgba(255,255,255,.8)', 10);
      stroke(pen, way, inHouse, 'rgba(107,90,134,.85)', 4.5);
    }
    const way = drawnWay(held, stones);
    stroke(pen, way, inHouse, 'rgba(255,255,255,.9)', 14);
    stroke(pen, way, inHouse, HELD_COLOR, 8);
    const rings = [beside, held].filter(Boolean).map((each) => ({ each, ring: ringOf(each, stones) }));
    // Nearly in the same place, the two numbers would lie over each other: then only the names beside the rings say them.
    const isNumbered = rings.length === 1 || Math.hypot(rings[0].ring.x - rings[1].ring.x, rings[0].ring.y - rings[1].ring.y) > 2 * DRAWN_RADIUS;
    for (const { each, ring } of rings) drawNumberedRing(pen, each, ring, each === held, isNumbered);
  });
}

function drawNumberedRing(pen, { number, ends }, ring, isHeld, isNumbered) {
  const color = isHeld ? HELD_COLOR : BESIDE_COLOR;
  const [x, y] = inHouse(ring.x, ring.y);
  if (!isInView(ring)) return drawArrowBack(pen, y, color);
  pen.beginPath();
  pen.arc(x, y, RING, 0, 7);
  pen.fillStyle = `rgba(255,255,255,${isHeld ? 0.72 : 0.5})`;
  pen.fill();
  for (const [paint, wide] of [['#ffffff', isHeld ? 10 : 8], [color, isHeld ? 6 : 4]]) {
    pen.strokeStyle = paint;
    pen.lineWidth = wide;
    // Dashed where the stone does not stay on the ice.
    pen.setLineDash(ends === 'leaves' && paint === color ? [8, 7] : []);
    pen.stroke();
  }
  pen.setLineDash([]);
  if (isNumbered) write(pen, number, x, y + 10, { size: 29, weight: 900, align: 'center', color });
}

/** The stone stops before the ice in view begins. */
function drawArrowBack(pen, y, color) {
  const x = HOUSE.x + 8;
  pen.beginPath();
  pen.moveTo(x, y);
  pen.lineTo(x + 30, y - 18);
  pen.lineTo(x + 30, y + 18);
  pen.closePath();
  pen.fillStyle = color;
  pen.strokeStyle = '#ffffff';
  pen.lineWidth = 4;
  pen.stroke();
  pen.fill();
}

/** Where the other stone's name was last drawn, for the click that swaps the two. */
let besideStood = [];

/** The names of the rings, each right beside its own and never over a stone, a ring, the button or the other name. A plain winner is written on green. */
export function nameTwoRings(pen, { held, beside, better }, stones, hidden, clock) {
  const spot = ({ x, y }, radius) => [...inHouse(x, y), radius];
  const both = [held, beside].filter(Boolean);
  const rings = both.map((each) => atTheEdge(ringOf(each, stones)));
  const never = [...placeStones(stones).map((stone) => spot(stone, RING + 4)), ...rings.map((ring) => spot(ring, RING + 5))];
  const ways = both.flatMap(({ path }) => path.filter(({ x }) => x > HOUSE.fromX).map((point) => spot(point, 9)));
  let taken = [];
  besideStood = [];
  for (const [i, each] of both.entries()) {
    const isHeld = each === held;
    const covers = nameARing(pen, rings[i], sayChance(each, clock), isHeld ? HELD_COLOR : BESIDE_COLOR, [...never, ...ways, THE_HOUSE, ...hidden, ...taken], { from: 0, to: 0, top: 0, bottom: 0 }, {
      size: isHeld ? SIZE.held : SIZE.beside, never: [...never, ...taken], stands: { key: isHeld ? 'held' : 'beside', room: WIDEST }, offs: NAME_MAY_BE_OFF, isBest: each.number === better,
    });
    taken = [...taken, ...covers];
    if (!isHeld) besideStood = covers;
  }
  return taken;
}

/** Whether a click at (x, y) is on the other stone's ring or on its name. */
export function isOnTheOtherRing({ beside }, stones, x, y) {
  if (!beside) return false;
  const [rx, ry] = inHouse(...Object.values(atTheEdge(ringOf(beside, stones))));
  return Math.hypot(rx - x, ry - y) <= RING + 6 || besideStood.some(([cx, cy, tall]) => Math.hypot(cx - x, cy - y) <= tall + 8);
}

export const swapButton = { x: 300, y: PLANK.y + 3, width: 98, height: 24 };
export const otherButton = { x: 408, y: PLANK.y + 3, width: 116, height: 24 };

/** Over the rack: what the two chances are chances of, and how to change the two. */
export function sayTheQuestion(pen, { question, beside }) {
  write(pen, question.words, 14, PLANK.y + 21, { size: 20, weight: 900, color: COLORS.warm });
  if (!beside) return;
  write(pen, 'X: SWAP', swapButton.x + 4, PLANK.y + 21, { size: 20, weight: 800 });
  write(pen, 'C: OTHER', otherButton.x + 4, PLANK.y + 21, { size: 20, weight: 800 });
}
