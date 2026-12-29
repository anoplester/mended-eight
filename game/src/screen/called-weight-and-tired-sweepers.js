// The right half of the plank, only while a stone is being aimed or is on its way: the weight scale with
// where chipping starts, the weight called and thrown, and how fresh the sweepers are.
import { CHIPPING_STARTS_AT, WEIGHT_ZONES, pullForWeight, weightForSpeed } from '../shots/drag-sets-line-and-weight.js';
import { COLORS, PLANK, write } from './where-things-go-on-screen.js';

const SCALE = { x: 548, y: PLANK.y + 32, width: 312, height: 25 };
const ZONE_COLORS = ['#6f9fd6', '#5cb89b', '#e08a4c'];

export function drawWeightAndSweepers(pen, { pull, turn, called, thrown, energy, gained, isYours }) {
  drawWeightScale(pen, pull, thrown);
  if (isYours && !thrown) write(pen, turn === 1 ? 'T: CURLS DOWN' : 'T: CURLS UP', turnButton.x, PLANK.y + 100, { size: 19, color: COLORS.warm });
  [['CALLED', called, COLORS.text], ['THROWN', thrown, COLORS.warm]].forEach(([label, speed, color], i) => {
    const x = 880 + i * 102;
    write(pen, label, x, PLANK.y + 27, { size: 21, weight: 800, color });
    write(pen, speed ? speed.toFixed(2) : '-', x, PLANK.y + 74, { size: 42, weight: 900, color });
  });
  drawEnergy(pen, energy, gained, isYours);
}
export const turnButton = { x: SCALE.x, y: PLANK.y + 80, width: 150, height: 26 };

function drawWeightScale(pen, pull, thrown) {
  const at = (share) => SCALE.x + ((share - WEIGHT_ZONES[0].fromPull) / (1 - WEIGHT_ZONES[0].fromPull)) * SCALE.width;
  pen.fillStyle = '#120d18';
  pen.fillRect(SCALE.x - 3, SCALE.y - 3, SCALE.width + 6, SCALE.height + 6);
  WEIGHT_ZONES.forEach((zone, i) => {
    pen.fillStyle = ZONE_COLORS[i];
    pen.fillRect(at(zone.fromPull), SCALE.y, at(zone.toPull) - at(zone.fromPull) - 2, SCALE.height);
    write(pen, zone.name, at((zone.fromPull + zone.toPull) / 2), PLANK.y + 24, { size: 18, align: 'center', weight: 800 });
  });
  const chips = at(pullForWeight(weightForSpeed(CHIPPING_STARTS_AT)));
  pen.fillStyle = COLORS.chip;
  pen.fillRect(chips, SCALE.y, at(1) - chips, SCALE.height);
  write(pen, 'CHIPS', (chips + at(1)) / 2, SCALE.y + 19, { size: 18, align: 'center', weight: 800, color: '#fff' });
  const shown = thrown ? pullForWeight(weightForSpeed(thrown)) : pull;
  if (shown >= WEIGHT_ZONES[0].fromPull) {
    const x = at(shown);
    pen.fillStyle = thrown ? COLORS.warm : COLORS.text;
    pen.strokeStyle = COLORS.ink;
    pen.lineWidth = 2;
    pen.beginPath();
    pen.moveTo(x, SCALE.y + 15);
    pen.lineTo(x - 13, SCALE.y + 43);
    pen.lineTo(x + 13, SCALE.y + 43);
    pen.closePath();
    pen.fill();
    pen.stroke();
  }
}

function drawEnergy(pen, energy, gained, isYours) {
  const [x, width] = [1092, 176];
  const state = energy > 0.66 ? 'FRESH' : energy > 0.33 ? 'TIRING' : 'TIRED';
  const color = energy > 0.66 ? COLORS.good : energy > 0.33 ? COLORS.warm : COLORS.bad;
  write(pen, isYours ? 'SWEEPERS' : 'THEIR PAIR', x, PLANK.y + 27, { size: 18, weight: 800 });
  write(pen, state, x + width, PLANK.y + 27, { size: 18, weight: 800, align: 'right', color });
  pen.fillStyle = '#120d18';
  pen.fillRect(x - 2, PLANK.y + 34, width + 4, 16);
  pen.fillStyle = color;
  pen.fillRect(x, PLANK.y + 36, width * energy, 12);
  if (gained !== null) write(pen, `+${gained.toFixed(1)} m`, x, PLANK.y + 90, { size: 38, weight: 900, color: COLORS.good });
  else if (isYours) write(pen, 'SPACE TO SWEEP', x, PLANK.y + 78, { size: 19, weight: 800, color: COLORS.quiet });
}
