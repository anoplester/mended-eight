// The plank under the ice. While you aim: a slim scale with the curling name of every weight and where chipping starts,
// and how fresh your sweepers are. From the release until the stone stops: the weight called, by name, beside the
// weight thrown, and what the end would come to swept and unswept. The metres are those between the two rings.
import { CHIPPING_STARTS_AT, pullForWeight, weightForSpeed, weightFromPull } from '../shots/drag-sets-line-and-weight.js';
import { NAMES_ALONG_THE_PULL, nameOfWeight } from '../shots/curling-names-for-the-weight.js';
import { PATH_COLORS } from './broom-trail-beside-the-unswept-path.js';
import { COLORS, PLANK, sizeToFit, write } from './where-things-go-on-screen.js';

const SCALE = { x: 545, y: PLANK.y + 31, width: 500, height: 13 };
const NAME_COLORS = ['#6f9fd6', '#5cb89b', '#d9c25a', '#e08a4c', '#e08a4c'];
export const turnButton = { x: SCALE.x, y: PLANK.y + 54, width: 180, height: 30 };

export function drawWeightScale(pen, pull, turn) {
  const least = NAMES_ALONG_THE_PULL[0].fromPull;
  const at = (share) => SCALE.x + ((share - least) / (1 - least)) * SCALE.width;
  const called = weightFromPull(pull);
  const name = called && nameOfWeight(called.speed);
  pen.fillStyle = '#120d18';
  pen.fillRect(SCALE.x - 3, SCALE.y - 3, SCALE.width + 6, SCALE.height + 6);
  NAMES_ALONG_THE_PULL.forEach((each, i) => {
    pen.fillStyle = NAME_COLORS[i];
    pen.fillRect(at(each.fromPull), SCALE.y, at(each.toPull) - at(each.fromPull) - 2, SCALE.height);
  });
  // Each name stands over its part, from the right, moved over a little where a part is narrower than its name.
  let free = SCALE.x + SCALE.width;
  for (const each of [...NAMES_ALONG_THE_PULL].reverse()) {
    pen.font = '800 20px "Segoe UI", system-ui, -apple-system, sans-serif';
    const wide = pen.measureText(each.name).width;
    const right = Math.min(free, at((each.fromPull + each.toPull) / 2) + wide / 2);
    write(pen, each.name, right, PLANK.y + 22, { size: 20, align: 'right', weight: 800, color: name === each.name ? COLORS.warm : COLORS.text });
    free = right - wide - 7;
  }
  // From here up a full hit chips a stone.
  const chips = at(pullForWeight(weightForSpeed(CHIPPING_STARTS_AT)));
  pen.fillStyle = COLORS.chip;
  pen.fillRect(chips, SCALE.y + 6, at(1) - chips - 2, SCALE.height - 6);
  if (called) {
    const x = at(pull);
    pen.fillStyle = COLORS.text;
    pen.strokeStyle = COLORS.ink;
    pen.lineWidth = 2;
    pen.beginPath();
    pen.moveTo(x, SCALE.y + 4);
    pen.lineTo(x - 11, SCALE.y + 24);
    pen.lineTo(x + 11, SCALE.y + 24);
    pen.closePath();
    pen.fill();
    pen.stroke();
    write(pen, `${name} ${called.speed.toFixed(2)}`, SCALE.x + SCALE.width, PLANK.y + 80, { size: 28, weight: 900, align: 'right', color: COLORS.warm });
  }
  write(pen, turn === 1 ? 'T: CURLS DOWN' : 'T: CURLS UP', turnButton.x, turnButton.y + 23, { size: 20, color: COLORS.text });
}

export function drawCalledAndThrown(pen, called, thrown) {
  const words = `${nameOfWeight(called)} ${called.toFixed(2)}`;
  write(pen, words, 20, PLANK.y + 61, { size: sizeToFit(pen, words, 330, 50), weight: 900, color: COLORS.text });
  write(pen, 'THROWN', 382, PLANK.y + 32, { size: 22, weight: 800, color: COLORS.warm });
  write(pen, thrown.toFixed(2), 382, PLANK.y + 75, { size: 46, weight: 900, color: COLORS.warm });
}

/** Only while there is something to spend them on: before you throw, and when a pair at work is nearly done. */
export function drawSweepersLeft(pen, energy, plan = null) {
  const [x, width] = [1068, 196];
  if (plan) write(pen, plan, x, PLANK.y + 80, { size: 22, weight: 800, color: COLORS.warm });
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
  write(pen, 'SWEEPING', 1264, PLANK.y + 29, { size: 22, weight: 800, align: 'right', color: COLORS.quiet });
  write(pen, `${metres.toFixed(1)} m`, 1264, PLANK.y + 76, { size: 46, weight: 900, align: 'right', color: COLORS.good });
}
