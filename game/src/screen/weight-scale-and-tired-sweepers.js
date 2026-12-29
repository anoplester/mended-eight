// The bottom row: which guards are safe, the weight scale with where chipping starts, the called and thrown
// weight, and the sweepers: how fresh they are and what they have gained.
import { CHIPPING_STARTS_AT, WEIGHT_ZONES, pullForWeight, weightForSpeed } from '../shots/drag-sets-line-and-weight.js';
import { FIRST_STONE_THAT_MAY_REMOVE_A_GUARD } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { BOTTOM, COLORS, panel, write } from './where-things-go-on-screen.js';

const SCALE = { x: 212, y: BOTTOM.y, width: 500, height: BOTTOM.height };
const ZONE_COLORS = ['#5c86b8', '#4e9e86', '#c4683f'];

export function drawBottomRow(pen, { nth, pull, turn, called, thrown, energy, gained, isSweeping, isYours }) {
  drawSafeGuards(pen, nth, turn);
  drawWeightScale(pen, pull, thrown);
  drawCalledAndThrown(pen, called, thrown);
  drawSweepers(pen, energy, gained, isSweeping, isYours);
}

function drawSafeGuards(pen, nth, turn) {
  const box = { x: 12, y: BOTTOM.y, width: 188, height: BOTTOM.height };
  const safe = nth < FIRST_STONE_THAT_MAY_REMOVE_A_GUARD;
  panel(pen, box, safe ? '#3a5a4d' : COLORS.panel);
  write(pen, safe ? 'GUARDS SAFE' : 'GUARDS OPEN', box.x + 10, box.y + 29, { size: 23, weight: 800, color: safe ? '#c8ffdc' : COLORS.quiet });
  write(pen, safe ? `UNTIL THE ${FIRST_STONE_THAT_MAY_REMOVE_A_GUARD}TH` : `STONE ${Math.min(nth, 10)} OF 10`, box.x + 10, box.y + 54, { size: 20, color: safe ? '#c8ffdc' : COLORS.quiet });
  write(pen, turn === 1 ? 'T: CURLS DOWN' : 'T: CURLS UP', box.x + 10, box.y + 84, { size: 21, color: COLORS.warm });
}

function drawWeightScale(pen, pull, thrown) {
  panel(pen, SCALE);
  const left = SCALE.x + 14;
  const width = SCALE.width - 28;
  const at = (share) => left + share * width;
  WEIGHT_ZONES.forEach((zone, i) => {
    pen.fillStyle = ZONE_COLORS[i];
    pen.fillRect(at(zone.fromPull), SCALE.y + 38, (zone.toPull - zone.fromPull) * width - 3, 30);
    write(pen, zone.name, at((zone.fromPull + zone.toPull) / 2), SCALE.y + 29, { size: 23, align: 'center', weight: 800 });
  });
  const chips = at(pullForWeight(weightForSpeed(CHIPPING_STARTS_AT)));
  pen.fillStyle = COLORS.chip;
  pen.fillRect(chips, SCALE.y + 38, at(1) - chips, 30);
  write(pen, 'CHIPS', (chips + at(1)) / 2, SCALE.y + 60, { size: 20, align: 'center', weight: 800, color: '#fff' });
  if (thrown) marker(pen, at(pullForWeight(weightForSpeed(thrown))), COLORS.warm);
  else if (pull > 0) marker(pen, at(pull), COLORS.text);
}

function marker(pen, x, color) {
  const tip = SCALE.y + 62;
  pen.fillStyle = color;
  pen.strokeStyle = COLORS.ink;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(x, tip);
  pen.lineTo(x - 14, tip + 29);
  pen.lineTo(x + 14, tip + 29);
  pen.closePath();
  pen.fill();
  pen.stroke();
}

function drawCalledAndThrown(pen, called, thrown) {
  const box = { x: 722, y: BOTTOM.y, width: 262, height: BOTTOM.height };
  panel(pen, box);
  for (const [i, [label, speed, color]] of [['CALLED', called, COLORS.text], ['THROWN', thrown, COLORS.warm]].entries()) {
    const x = box.x + 14 + i * 126;
    write(pen, label, x, box.y + 30, { size: 23, weight: 800, color });
    write(pen, speed ? speed.toFixed(2) : '-', x, box.y + 76, { size: 44, weight: 800, color });
  }
}

function drawSweepers(pen, energy, gained, isSweeping, isYours) {
  const box = { x: 994, y: BOTTOM.y, width: 274, height: BOTTOM.height };
  panel(pen, box, COLORS.panel, isSweeping ? COLORS.warm : COLORS.panelEdge);
  const state = energy > 0.66 ? 'FRESH' : energy > 0.33 ? 'TIRING' : 'TIRED';
  const color = energy > 0.66 ? COLORS.good : energy > 0.33 ? COLORS.warm : COLORS.bad;
  write(pen, isYours ? 'SWEEPERS' : 'THEIR SWEEP', box.x + 12, box.y + 29, { size: 23, weight: 800 });
  write(pen, state, box.x + box.width - 12, box.y + 29, { size: 22, weight: 800, align: 'right', color });
  pen.fillStyle = '#171226';
  pen.fillRect(box.x + 12, box.y + 40, box.width - 24, 16);
  pen.fillStyle = color;
  pen.fillRect(box.x + 12, box.y + 40, (box.width - 24) * energy, 16);
  const text = gained === null ? (isYours ? 'HOLD SPACE TO SWEEP' : '') : `SWEPT +${gained.toFixed(1)} m`;
  write(pen, text, box.x + 12, box.y + 85, { size: gained === null ? 20 : 29, weight: 800, color: gained === null ? COLORS.quiet : COLORS.good });
}
