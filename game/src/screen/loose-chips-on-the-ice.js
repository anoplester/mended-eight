// The granite that lies on the ice: grey broken stone with a light edge and a shadow, each piece just where the slide
// feels it. At a hard hit the same pieces fly from the hit to where they will lie. What brooms pushed this throw lies
// in a low bank beside the lane.
import { sayPieces } from '../turns/what-loose-chips-do-to-this-throw.js';
import { clearSpot, nameOnIce } from './broom-trail-beside-the-unswept-path.js';
import { keepOffTheNumbers } from './granite-flies-at-a-hard-hit.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { softShadow, tone } from './painted-in-warm-light.js';
import { HOUSE, inHouse } from './where-things-go-on-screen.js';
import { inside } from './stones-show-their-number-and-chips.js';

/** Half as long as this, in metres: well under half a stone. */
const PIECE_SIZE = 0.072;
const FLIES_FOR = 0.7;
const FLIES_HIGH = 34;
const LABEL = 28;
const INK = '#343948';

/** Pieces of this throw are not on the ice yet as far as the slide goes, but they have landed. `hardHit` is the hit just seen. */
export function drawLooseChips(pen, ice, hardHit, piecesBefore = null) {
  const flying = hardHit && hardHit.age < FLIES_FOR ? hardHit.pieces : [];
  const before = piecesBefore === null ? null : new Set(piecesBefore);
  const lying = [...ice.pieces, ...ice.newPieces].filter((piece) => !flying.includes(piece));
  inside(pen, HOUSE, () => {
    if (before !== null) for (const piece of ice.pieces) if (!before.has(piece)) drawBank(pen, ...inHouse(piece.x, piece.y));
    for (const heap of heapsOf(lying)) drawHeap(pen, heap);
  });
}

/** Some of the pieces once more, over the brooms. */
export const drawTheirPieces = (pen, pieces) => inside(pen, HOUSE, () => heapsOf(pieces).forEach((heap) => drawHeap(pen, heap)));

/** Pieces whose middles lie closer than this, in metres, nearly touch: they are one heap on screen. The slide still feels each. */
const NEARLY_TOUCH = 0.21;

/** The pieces sorted into heaps: any two that nearly touch are in the same one, and none is left out. */
export function heapsOf(pieces) {
  const heaps = [];
  for (const piece of pieces) {
    const near = heaps.filter((heap) => heap.some(({ x, y }) => Math.hypot(x - piece.x, y - piece.y) < NEARLY_TOUCH));
    for (const heap of near) heaps.splice(heaps.indexOf(heap), 1);
    heaps.push([...near.flat(), piece]);
  }
  return heaps;
}

/** A heap has one soft shadow under it; its pieces lie on that, the nearest to us last. */
function drawHeap(pen, heap) {
  const spots = heap.map(({ x, y, shape }) => ({ at: inHouse(x, y), shape })).sort((a, b) => a.at[1] - b.at[1]);
  if (spots.length > 1) {
    const [cx, cy] = [0, 1].map((i) => spots.reduce((sum, { at }) => sum + at[i], 0) / spots.length);
    const reach = Math.max(...spots.map(({ at }) => Math.hypot(at[0] - cx, at[1] - cy))) + 16;
    softShadow(pen, cx + 3, cy + 4, reach, reach, 0.28);
  }
  for (const { at, shape } of spots) drawPiece(pen, ...at, shape);
}

/** Over the stones but never over a number: from the hit to its place, quick at first. */
export function drawChipsInTheAir(pen, hardHit, stones) {
  if (hardHit.age >= FLIES_FOR) return;
  const gone = 1 - (1 - hardHit.age / FLIES_FOR) ** 2;
  const [fromX, fromY] = inHouse(hardHit.x, hardHit.y);
  inside(pen, HOUSE, () => {
    keepOffTheNumbers(pen, stones);
    for (const { x, y, shape } of hardHit.pieces) {
      const [toX, toY] = inHouse(x, y);
      drawPiece(pen, fromX + (toX - fromX) * gone, fromY + (toY - fromY) * gone, shape, { high: FLIES_HIGH * 4 * gone * (1 - gone), turned: 7 * (1 - gone) });
    }
  });
}

/** The low ridge of scraped ice a pushed piece lies on, beside the lane. */
function drawBank(pen, x, y) {
  const size = PIECE_SIZE * HOUSE.scale;
  for (const [color, down] of [['rgba(74,98,160,.4)', 4], ['#ffffff', 0]]) {
    pen.fillStyle = color;
    pen.beginPath();
    // Lumps of snow, high in the middle and low at the ends.
    for (const [along, wide] of [[-1.9, 0.34], [-1.1, 0.6], [-0.2, 0.8], [0.8, 0.68], [1.6, 0.42], [2.2, 0.26]]) {
      pen.moveTo(x + (along + wide) * size, y + down);
      pen.ellipse(x + along * size, y + down, wide * size, wide * size * 0.8, 0, 0, 7);
    }
    pen.fill();
  }
}

/** Three broken shapes are enough: corners as [along, across], each with the ridge that parts its lit side from its shaded one. */
const SHAPES = [
  { corners: [[-1, 0.1], [-0.45, -0.8], [0.5, -0.72], [1, 0.05], [0.42, 0.74], [-0.55, 0.7]], ridge: [0.1, -0.08] },
  { corners: [[-0.95, 0.45], [-0.3, -0.85], [0.9, -0.3], [0.7, 0.6], [-0.2, 0.8]], ridge: [0.12, 0] },
  { corners: [[-1.05, -0.2], [0.1, -0.68], [1.05, -0.1], [0.55, 0.62], [-0.5, 0.6]], ridge: [0, 0.04] },
];

/** One broken piece, lit from the upper left like the stones it came from: every face is as bright as it is turned to the light. */
function drawPiece(pen, x, y, shape, { high = 0, turned = 0 } = {}) {
  const size = PIECE_SIZE * HOUSE.scale * (0.92 + 0.2 * ((shape * 7) % 1)) * (1 + high / 90);
  const { corners, ridge } = SHAPES[Math.floor(shape * 2.999)];
  const lies = ((shape * 13) % 1) * 1.2 - 0.6 + turned;
  const at = ([a, b]) => [x + size * (a * Math.cos(lies) - b * Math.sin(lies)), y + size * (a * Math.sin(lies) + b * Math.cos(lies))];
  softShadow(pen, x + 3 + high * 0.6, y + 4 + high, size * 1.5, size * 1.25, high > 0 ? 0.3 : 0.62);
  const [round, top] = [corners.map(at), at(ridge)];
  round.forEach((from, i) => {
    const to = round[(i + 1) % round.length];
    const [mx, my] = [(from[0] + to[0]) / 2 - x, (from[1] + to[1]) / 2 - y];
    const facing = (-0.6 * mx - 0.8 * my) / Math.hypot(mx, my);
    pen.fillStyle = tone('#8b8d9c', facing > 0 ? 0.62 * facing : 0.62 * facing);
    pen.strokeStyle = pen.fillStyle;
    pen.lineWidth = 0.7;
    pen.beginPath();
    for (const point of [from, to, top]) pen.lineTo(...point);
    pen.closePath();
    pen.fill();
    pen.stroke();
  });
}

/** Where the label stood last, from the middle of the pieces, so it does not hop about. */
let stood = [0, 0];

/** The label beside the pieces a stone will cross, on clear ice only. Answers the places it covers, for the next label. */
export function drawWhatPiecesDo(pen, effect, pieces, hidden, lane = { from: 0, to: 0, top: 0, bottom: 0 }) {
  const words = sayPieces(effect);
  if (words === null || effect.at.x < HOUSE.fromX) return [];
  const [x, y] = inHouse(effect.at.x, effect.at.y);
  const ring = DRAWN_RADIUS * HOUSE.scale;
  const lying = pieces.map((piece) => [...inHouse(piece.x, piece.y), PIECE_SIZE * HOUSE.scale + 3]);
  const spots = [[x + stood[0], y + stood[1], -1]];
  for (let dx = -200; dx <= 200; dx += 20) for (let dy = ring + 24; dy <= ring + 150; dy += 14) for (const side of [-1, 1]) spots.push([x + dx, y + side * dy, Math.hypot(dx * 0.6, dy)]);
  const spot = clearSpot(pen, words, LABEL, spots, [...hidden, ...lying], lane);
  if (spot === null) return [];
  const [cx, cy, half, tall] = spot;
  stood = [cx - x, cy - y];
  inside(pen, HOUSE, () => nameOnIce(pen, words, cx, cy + LABEL * 0.36, INK, 'center', LABEL));
  return [-1, -0.5, 0, 0.5, 1].map((share) => [cx + share * half, cy, tall]);
}
