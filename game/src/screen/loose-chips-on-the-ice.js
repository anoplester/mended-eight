// The granite that lies on the ice: grey broken stone with a light edge and a shadow, each piece just where the slide
// feels it. At a hard hit the same pieces fly from the hit to where they will lie. What brooms pushed this throw lies
// in a low bank beside the lane.
import { sayPieces } from '../turns/what-loose-chips-do-to-this-throw.js';
import { clearSpot, nameOnIce } from './broom-trail-beside-the-unswept-path.js';
import { keepOffTheNumbers } from './granite-flies-at-a-hard-hit.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { HOUSE, inHouse } from './where-things-go-on-screen.js';
import { inside } from './stones-show-their-number-and-chips.js';

/** Half as long as this, in metres: well under half a stone. */
const PIECE_SIZE = 0.1;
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

/** One low heap of broken granite: a single outline and shadow round all its pieces, rubble between them, and the light along their tops. */
function drawHeap(pen, heap) {
  if (heap.length === 1) return drawPiece(pen, ...inHouse(heap[0].x, heap[0].y), heap[0].shape);
  const spots = heap.map(({ x, y, shape }) => ({ at: inHouse(x, y), shape }));
  const reach = NEARLY_TOUCH * HOUSE.scale;
  const size = PIECE_SIZE * HOUSE.scale;
  const links = spots.flatMap((a, i) => spots.slice(i + 1).filter((b) => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) < reach).map((b) => [a.at, b.at]));
  // Three that lie round a small gap have rubble in it too.
  const gaps = spots.flatMap((a, i) => spots.slice(i + 1).flatMap((b, j) => spots.slice(i + j + 2).map((c) => [a.at, b.at, c.at]))).filter((three) => three.every(([x, y], i) => Math.hypot(x - three[(i + 1) % 3][0], y - three[(i + 1) % 3][1]) < 1.75 * reach));
  pen.lineCap = 'round';
  for (const [color, dx, dy, wider] of [['rgba(24,22,60,.5)', 4, 5, 3], ['#23242f', 0, 0, 3.4], ['#5d6372', 0, 0, 0]]) {
    pen.strokeStyle = color;
    pen.fillStyle = color;
    for (const three of gaps) {
      pen.beginPath();
      for (const [x, y] of three) pen.lineTo(x + dx, y + dy);
      pen.fill();
    }
    pen.lineWidth = size * 1.25 + wider;
    for (const [[ax, ay], [bx, by]] of links) {
      pen.beginPath();
      pen.moveTo(ax + dx, ay + dy);
      pen.lineTo(bx + dx, by + dy);
      pen.stroke();
    }
    for (const { at: [x, y], shape } of spots) {
      cornersOf(shape, size, 0).forEach(([cx, cy], i) => (i === 0 ? (pen.beginPath(), pen.moveTo(x + dx + cx, y + dy + cy)) : pen.lineTo(x + dx + cx, y + dy + cy)));
      pen.closePath();
      pen.fillStyle = color;
      pen.fill();
      if (wider === 0) continue;
      pen.lineWidth = wider;
      pen.stroke();
      pen.lineWidth = size * 1.25 + wider;
    }
  }
  // Rubble in the gaps.
  for (const [[ax, ay], [bx, by]] of links) for (const [share, off, color] of [[0.42, -3.5, '#a9b0c0'], [0.6, 3, '#3f4452']]) {
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(ax + (bx - ax) * share, ay + (by - ay) * share + off, 2.4, 0, 7);
    pen.fill();
  }
  for (const { at: [x, y], shape } of [...spots].sort((a, b) => a.at[1] - b.at[1])) drawTop(pen, x, y, shape, size * 0.92, cornersOf(shape, size * 0.92, 0));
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
  for (const [color, down] of [['rgba(58,82,140,.7)', 5], ['#ffffff', 0]]) {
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

/** Six rough corners round a piece, a different piece for each `shape`. */
const cornersOf = (shape, size, turned) => Array.from({ length: 6 }, (_, i) => {
  const around = (i / 6) * 2 * Math.PI + shape * 6 + turned + 0.35 * Math.sin(shape * 40 + i * 2.3);
  const out = size * (0.8 + 0.24 * Math.sin(shape * 90 + i * 4.1));
  return [Math.cos(around) * out, Math.sin(around) * out * 0.84];
});

/** One broken piece on its own. It is lit from the upper left, like the stones. */
function drawPiece(pen, x, y, shape, { high = 0, turned = 0 } = {}) {
  const size = PIECE_SIZE * HOUSE.scale * (0.9 + 0.3 * ((shape * 7) % 1)) * (1 + high / 90);
  const corners = cornersOf(shape, size, turned);
  const outline = (dx, dy, larger = 1) => {
    pen.beginPath();
    for (const [cx, cy] of corners) pen.lineTo(x + dx + cx * larger, y + dy + cy * larger);
    pen.closePath();
  };
  pen.lineJoin = 'round';
  pen.fillStyle = `rgba(24,22,60,${high > 0 ? 0.28 : 0.5})`;
  outline(3 + high * 0.6, 4 + high, 1.06);
  pen.fill();
  outline(0, 0);
  pen.strokeStyle = '#23242f';
  pen.lineWidth = 3.4;
  pen.stroke();
  drawTop(pen, x, y, shape, size, corners);
}

/** The broken face: speckled granite, a darker side away from the light and a pale edge towards it. */
function drawTop(pen, x, y, shape, size, corners) {
  pen.save();
  pen.beginPath();
  for (const [cx, cy] of corners) pen.lineTo(x + cx, y + cy);
  pen.closePath();
  pen.fillStyle = '#858d9d';
  pen.fill();
  pen.clip();
  pen.fillStyle = '#4b5060';
  pen.beginPath();
  for (const [cx, cy] of [[-1, 0.62], [0.3, 0.22], [0.62, -1], [1.4, -1], [1.4, 1.4], [-1, 1.4]]) pen.lineTo(x + cx * size, y + cy * size);
  pen.fill();
  // The same speckle as the stones it came from.
  for (let i = 0; i < 7; i += 1) {
    pen.fillStyle = i % 2 ? '#dfe3ec' : '#3a3e4c';
    pen.fillRect(x + size * 0.8 * Math.sin(shape * 70 + i * 2.7), y + size * 0.7 * Math.cos(shape * 50 + i * 3.9), 1.7, 1.7);
  }
  pen.restore();
  pen.lineJoin = 'round';
  pen.strokeStyle = '#fbfcff';
  pen.lineWidth = 2.4;
  pen.beginPath();
  [...corners].sort((a, b) => a[0] + a[1] - b[0] - b[1]).slice(0, 3).sort((a, b) => a[0] - a[1] - b[0] + b[1]).forEach(([cx, cy]) => pen.lineTo(x + cx * 0.86, y + cy * 0.86));
  pen.stroke();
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
