// The plank under the ice. While you aim: the weight scale, with where chipping starts, and how fresh your sweepers
// are. From the release until the stone stops: the weight called beside the weight thrown, and what the end would
// come to swept and unswept. The metres are those between the two rings on the ice.
import { CHIPPING_STARTS_AT, WEIGHT_ZONES, pullForWeight, weightForSpeed } from '../shots/drag-sets-line-and-weight.js';
import { PATH_COLORS } from './broom-trail-beside-the-unswept-path.js';
import { COLORS, PLANK, write } from './where-things-go-on-screen.js';

const SCALE = { x: 560, y: PLANK.y + 31, width: 400, height: 27 };
const ZONE_COLORS = ['#6f9fd6', '#5cb89b', '#e08a4c'];
export const turnButton = { x: SCALE.x, y: PLANK.y + 60, width: 180, height: 28 };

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
    const x = 24 + i * 290;
    write(pen, label, x, PLANK.y + 61, { size: 24, weight: 800, color });
    write(pen, speed.toFixed(2), x + 128, PLANK.y + 69, { size: 58, weight: 900, color });
  });
}

/** Only while there is something to spend them on: before you throw, and when a pair at work is nearly done. */
export function drawSweepersLeft(pen, energy, plan = null) {
  const [x, width] = [1010, 252];
  if (plan) write(pen, `PLAN: ${plan}`, x, PLANK.y + 80, { size: 22, weight: 800, color: COLORS.warm });
  const color = energy > 0.66 ? COLORS.good : energy > 0.33 ? COLORS.warm : COLORS.bad;
  write(pen, 'SWEEPERS', x, PLANK.y + 27, { size: 22, weight: 800 });
  pen.fillStyle = '#120d18';
  pen.fillRect(x - 2, PLANK.y + 36, width + 4, 18);
  pen.fillStyle = color;
  pen.fillRect(x, PLANK.y + 38, width * energy, 14);
}

export const askToSweep = (pen) => write(pen, 'HOLD SPACE TO SWEEP', 1262, PLANK.y + 70, { size: 30, weight: 800, align: 'right', color: COLORS.warm });

/** Two lines, each with its ring from the ice: { swept, unswept } in words, and the metres between the rings, or null. */
export function drawWhatEachMeans(pen, { swept, unswept }, metres) {
  [['SWEPT', swept, PATH_COLORS.swept, COLORS.good], ['UNSWEPT', unswept, PATH_COLORS.unswept, COLORS.text]].forEach(([name, words, ring, color], i) => {
    const y = PLANK.y + 29 + i * 40;
    pen.fillStyle = '#ffffff';
    pen.strokeStyle = ring;
    pen.lineWidth = 6;
    pen.beginPath();
    pen.arc(622, y, 13, 0, 7);
    pen.fill();
    pen.stroke();
    write(pen, `${name}: ${words}`, 648, y + 11, { size: 31, weight: 900, color });
  });
  if (metres === null) return;
  write(pen, 'SWEEPING MOVES IT', 1264, PLANK.y + 29, { size: 20, weight: 800, align: 'right', color: COLORS.quiet });
  write(pen, `${metres.toFixed(1)} m`, 1264, PLANK.y + 76, { size: 46, weight: 900, align: 'right', color: COLORS.good });
}
