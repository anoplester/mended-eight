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
    for (const piece of lying) drawPiece(pen, ...inHouse(piece.x, piece.y), piece.shape);
  });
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

/** One broken piece, a different one for each `shape`. It is lit from the upper left, like the stones. */
function drawPiece(pen, x, y, shape, { high = 0, turned = 0 } = {}) {
  const size = PIECE_SIZE * HOUSE.scale * (0.86 + 0.3 * ((shape * 7) % 1)) * (1 + high / 90);
  const corners = Array.from({ length: 6 }, (_, i) => {
    const around = (i / 6) * 2 * Math.PI + shape * 6 + turned + 0.35 * Math.sin(shape * 40 + i * 2.3);
    const out = size * (0.78 + 0.26 * Math.sin(shape * 90 + i * 4.1));
    return [Math.cos(around) * out, Math.sin(around) * out * 0.82];
  });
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
  pen.fillStyle = '#767d8c';
  pen.fill();
  // Its broken top, pale towards the light, and one darker side.
  pen.save();
  pen.clip();
  pen.fillStyle = '#4b5060';
  pen.beginPath();
  pen.moveTo(x - size, y + size * 0.55);
  pen.lineTo(x + size * 0.35, y + size * 0.1);
  pen.lineTo(x + size * 0.6, y - size);
  pen.lineTo(x + size * 1.4, y - size);
  pen.lineTo(x + size * 1.4, y + size * 1.4);
  pen.lineTo(x - size, y + size * 1.4);
  pen.fill();
  pen.restore();
  pen.strokeStyle = '#f0f3fb';
  pen.lineWidth = 2;
  pen.beginPath();
  [...corners].sort((a, b) => a[0] + a[1] - b[0] - b[1]).slice(0, 3).sort((a, b) => a[0] - a[1] - b[0] + b[1]).forEach(([cx, cy]) => pen.lineTo(x + cx * 0.88, y + cy * 0.88));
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
