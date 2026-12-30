// The plank under the ice. While you aim: the weight scale, with where chipping starts. From the release until
// the stone stops: the weight called beside the weight thrown. Always: how fresh the sweepers are and what they gained.
import { CHIPPING_STARTS_AT, WEIGHT_ZONES, pullForWeight, weightForSpeed } from '../shots/drag-sets-line-and-weight.js';
import { COLORS, PLANK, write } from './where-things-go-on-screen.js';

const SCALE = { x: 560, y: PLANK.y + 31, width: 400, height: 27 };
const ZONE_COLORS = ['#6f9fd6', '#5cb89b', '#e08a4c'];
export const turnButton = { x: SCALE.x, y: PLANK.y + 66, width: 180, height: 28 };

export function drawWeightScale(pen, pull, turn) {
  const at = (share) => SCALE.x + ((share - WEIGHT_ZONES[0].fromPull) / (1 - WEIGHT_ZONES[0].fromPull)) * SCALE.width;
  pen.fillStyle = '#120d18';
  pen.fillRect(SCALE.x - 3, SCALE.y - 3, SCALE.width + 6, SCALE.height + 6);
  WEIGHT_ZONES.forEach((zone, i) => {
    pen.fillStyle = ZONE_COLORS[i];
    pen.fillRect(at(zone.fromPull), SCALE.y, at(zone.toPull) - at(zone.fromPull) - 2, SCALE.height);
    write(pen, zone.name, at((zone.fromPull + zone.toPull) / 2), PLANK.y + 23, { size: 20, align: 'center', weight: 800 });
  });
  const chips = at(pullForWeight(weightForSpeed(CHIPPING_STARTS_AT)));
  pen.fillStyle = COLORS.chip;
  pen.fillRect(chips, SCALE.y, at(1) - chips, SCALE.height);
  write(pen, 'CHIPS', (chips + at(1)) / 2, SCALE.y + 21, { size: 20, align: 'center', weight: 800, color: '#fff' });
  if (pull >= WEIGHT_ZONES[0].fromPull) {
    const x = at(pull);
    pen.fillStyle = COLORS.text;
    pen.strokeStyle = COLORS.ink;
    pen.lineWidth = 2;
    pen.beginPath();
    pen.moveTo(x, SCALE.y + 13);
    pen.lineTo(x - 14, SCALE.y + 43);
    pen.lineTo(x + 14, SCALE.y + 43);
    pen.closePath();
    pen.fill();
    pen.stroke();
  }
  write(pen, turn === 1 ? 'T: CURLS DOWN' : 'T: CURLS UP', turnButton.x, turnButton.y + 21, { size: 20, color: COLORS.warm });
}

export function drawCalledAndThrown(pen, called, thrown) {
  [['CALLED', called, COLORS.text], ['THROWN', thrown, COLORS.warm]].forEach(([label, speed, color], i) => {
    const x = 30 + i * 312;
    write(pen, label, x, PLANK.y + 61, { size: 28, weight: 800, color });
    write(pen, speed.toFixed(2), x + 136, PLANK.y + 69, { size: 58, weight: 900, color });
  });
}

/** `gained` is the metres the sweeping has added to this throw, or null. */
export function drawSweepersLeft(pen, { energy, gained, isYours, asksToSweep }) {
  const [x, width] = [1010, 252];
  const state = energy > 0.66 ? 'FRESH' : energy > 0.33 ? 'TIRING' : 'TIRED';
  const color = energy > 0.66 ? COLORS.good : energy > 0.33 ? COLORS.warm : COLORS.bad;
  write(pen, isYours ? 'SWEEPERS' : 'THEIR PAIR', x, PLANK.y + 27, { size: 22, weight: 800 });
  write(pen, state, x + width, PLANK.y + 27, { size: 22, weight: 800, align: 'right', color });
  pen.fillStyle = '#120d18';
  pen.fillRect(x - 2, PLANK.y + 36, width + 4, 18);
  pen.fillStyle = color;
  pen.fillRect(x, PLANK.y + 38, width * energy, 14);
  if (gained !== null) write(pen, `SWEPT +${gained.toFixed(1)} m`, x - 26, PLANK.y + 68, { size: 44, weight: 900, align: 'right', color: COLORS.good });
  else if (asksToSweep) write(pen, 'HOLD SPACE TO SWEEP', x - 26, PLANK.y + 59, { size: 26, weight: 800, align: 'right', color: COLORS.warm });
}
