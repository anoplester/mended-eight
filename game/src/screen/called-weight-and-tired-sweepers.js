// The plank under the ice. One scale with the five curling names of a weight, the same while you pull back and while the
// stone runs: the part called is lit, a mark above it shows the weight called and one below it the weight thrown. Beside
// it how fresh your sweepers are, and what the end would come to swept and unswept with the metres between the two rings.
import { CHIPPING_STARTS_AT, WEIGHT_ZONES, weightFromPull } from '../shots/drag-sets-line-and-weight.js';
import { NAMED_WEIGHTS, nameOfWeight } from '../shots/curling-names-for-the-weight.js';
import { PATH_COLORS } from './broom-trail-beside-the-unswept-path.js';
import { tone } from './painted-in-warm-light.js';
import { COLORS, PLANK, write } from './where-things-go-on-screen.js';

const SCALE = { x: 545, y: PLANK.y + 30, width: 500, height: 26 };
/** Every part is as wide as its name needs, in pixels; inside a part a mark stands where its speed does. */
const PARTS = { GUARD: { wide: 100, color: '#7fb2ec' }, DRAW: { wide: 114, color: '#62cda9' }, TAP: { wide: 76, color: '#ecd35f' }, 'TAKE-OUT': { wide: 128, color: '#f59a55' }, PEEL: { wide: 82, color: '#ff8069' } };
const CALLED = '#ffffff';
const THROWN = '#ff9fe0';
export const turnButton = { x: SCALE.x, y: SCALE.y + SCALE.height + 3, width: 180, height: 26 };

let from = SCALE.x;
const partsOfTheScale = NAMED_WEIGHTS.map(({ name, from: slowest }, i) => {
  const { wide, color } = PARTS[name];
  const part = { name, color, x: from, wide, slowest, fastest: NAMED_WEIGHTS[i + 1]?.from ?? WEIGHT_ZONES.at(-1).fastest };
  from += wide;
  return part;
});

/** Where on the plank a speed stands, in pixels: always further right for a faster one. */
export function placeOnScale(speed) {
  const part = partsOfTheScale.findLast(({ slowest }) => speed >= slowest) ?? partsOfTheScale[0];
  return part.x + part.wide * Math.max(0, Math.min(1, (speed - part.slowest) / (part.fastest - part.slowest)));
}

/** The scale with the weight called, and once the stone is gone the weight thrown. Either may be null. */
export function drawWeightScale(pen, called, thrown) {
  const lit = called === null ? null : nameOfWeight(called);
  pen.fillStyle = '#120d18';
  pen.fillRect(SCALE.x - 3, SCALE.y - 3, SCALE.width + 6, SCALE.height + 6);
  for (const { name, color, x, wide } of partsOfTheScale) {
    const isLit = name === lit;
    pen.beginPath();
    pen.rect(x + 1, SCALE.y, wide - 2, SCALE.height);
    const paint = pen.createLinearGradient(0, SCALE.y, 0, SCALE.y + SCALE.height);
    for (const [at, share] of [[0, 0.28], [0.3, 0], [1, -0.18]]) paint.addColorStop(at, tone(isLit ? color : '#3a3249', isLit ? share : share * 0.5));
    pen.fillStyle = paint;
    pen.fill();
    write(pen, name, x + wide / 2, SCALE.y + 20, { size: 20, align: 'center', weight: 900, color: isLit ? COLORS.ink : '#c9c0dc' });
  }
  // From here up a full hit chips a stone.
  const chips = placeOnScale(CHIPPING_STARTS_AT);
  pen.fillStyle = COLORS.chip;
  pen.fillRect(chips, SCALE.y + SCALE.height, SCALE.x + SCALE.width - chips, 3);
  if (called !== null) drawMark(pen, placeOnScale(called), 'CALLED', CALLED, -1);
  if (thrown !== null) drawMark(pen, placeOnScale(thrown), 'THROWN', THROWN, 1);
}

/** An arrow at the scale's edge with its word, above it (`side` -1) or below it (1). */
function drawMark(pen, x, word, color, side) {
  const edge = side < 0 ? SCALE.y - 1 : SCALE.y + SCALE.height + 1;
  pen.fillStyle = color;
  pen.strokeStyle = COLORS.ink;
  pen.lineWidth = 1.5;
  pen.beginPath();
  pen.moveTo(x, edge);
  pen.lineTo(x - 10, edge + side * 17);
  pen.lineTo(x + 10, edge + side * 17);
  pen.closePath();
  pen.fill();
  pen.stroke();
  const isNearTheEnd = x > SCALE.x + SCALE.width - 110;
  write(pen, word, x + (isNearTheEnd ? -15 : 15), side < 0 ? SCALE.y - 7 : SCALE.y + SCALE.height + 21, { size: 20, weight: 900, align: isNearTheEnd ? 'right' : 'left', color });
}

/** While you aim: the pull on the scale, and which way the stone will turn. */
export function drawPullOnTheScale(pen, pull, turn) {
  drawWeightScale(pen, weightFromPull(pull)?.speed ?? null, null);
  write(pen, turn === 1 ? 'T: CURLS DOWN' : 'T: CURLS UP', turnButton.x, SCALE.y + SCALE.height + 22, { size: 20, color: COLORS.text });
}

/** Only while there is something to spend them on: before you throw, and when a pair at work is nearly done. */
export function drawSweepersLeft(pen, energy, plan = null) {
  const [x, width] = [1068, 196];
  if (plan) write(pen, plan, x, PLANK.y + 80, { size: 22, weight: 800, color: COLORS.warm });
  const color = energy > 0.66 ? COLORS.good : energy > 0.33 ? COLORS.warm : COLORS.bad;
  write(pen, 'SWEEPERS', x, PLANK.y + 27, { size: 22, weight: 800 });
  pen.fillStyle = '#120d18';
  pen.fillRect(x - 2, PLANK.y + 36, width + 4, 18);
  const paint = pen.createLinearGradient(0, PLANK.y + 38, 0, PLANK.y + 52);
  for (const [at, share] of [[0, 0.4], [0.4, 0], [1, -0.25]]) paint.addColorStop(at, tone(color, share));
  pen.fillStyle = paint;
  pen.fillRect(x, PLANK.y + 38, width * energy, 14);
}

export const askToSweep = (pen) => write(pen, 'HOLD SPACE TO SWEEP', 20, PLANK.y + 69, { size: 30, weight: 800, color: COLORS.warm });

/** Two lines, each with its ring from the ice: { swept, unswept } in words, and the metres between the rings, or null. */
export function drawWhatEachMeans(pen, { swept, unswept }, metres) {
  [['SWEPT', swept, PATH_COLORS.swept, COLORS.good], ['UNSWEPT', unswept, PATH_COLORS.unswept, COLORS.text]].forEach(([name, words, ring, color], i) => {
    const y = PLANK.y + 29 + i * 40;
    pen.fillStyle = '#ffffff';
    pen.strokeStyle = ring;
    pen.lineWidth = 6;
    pen.beginPath();
    pen.arc(34, y, 13, 0, 7);
    pen.fill();
    pen.stroke();
    write(pen, `${name}: ${words}`, 58, y + 11, { size: 30, weight: 900, color });
  });
  if (metres === null) return;
  write(pen, 'SWEEPING', 1264, PLANK.y + 29, { size: 22, weight: 800, align: 'right', color: COLORS.quiet });
  write(pen, `${metres.toFixed(1)} m`, 1264, PLANK.y + 76, { size: 46, weight: 900, align: 'right', color: COLORS.good });
}
