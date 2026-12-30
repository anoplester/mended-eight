// Two sweepers for each side, seen from above: one with a long scarf, one with a braid. They walk with the
// stone and scrub the ice just ahead of it, throwing their shoulders into every stroke. As they tire the strokes
// slow, their heads drop, they puff, and between stones they lean on their brooms.
import { FRESH_ENERGY, sweepStrength } from '../sweeping/sweeping-bends-the-line.js';
import { HOUSE, inHouse } from './where-things-go-on-screen.js';
import { inside } from './stones-show-their-number-and-chips.js';

const JACKETS = [
  { jacket: '#ff9d1f', shade: '#b35a08', hat: '#d2402f', pom: '#fff1d2', scarf: '#1f8f8a', hair: '#6a3a22' },
  { jacket: '#8a4be8', shade: '#48209a', hat: '#46c0cf', pom: '#ffffff', scarf: '#ffd05a', hair: '#e0a54a' },
];
/** Metres: where each stands and scrubs, ahead of the stone and to its side. */
const PAIR = [
  { side: -1, ahead: 0.48, scrubs: 0.35, wears: 'scarf' },
  { side: 1, ahead: 0.74, scrubs: 0.51, wears: 'braid' },
];
const SCRUBBING_ASIDE = 0.68;
const WALKING_ASIDE = 1;
const CLEAR_OF_BUTTON = 0.6;
const STROKES_A_SECOND = 3.4;
const STROKE_REACHES = 0.16;
/** Pixels for each unit of the figure below, by how close the camera is. Larger than life, as the stones are. */
const grownUp = () => (HOUSE.scale / 118) * 1.48;

/** How tired a pair looks, 0 to 1, from the strength it has left. */
const wearinessAt = (energy) => Math.max(0, Math.min(1, (0.75 - energy) / 0.6));

/** `reach` is 0 with the brooms up and 1 with them down on the ice. Answers where the two stand on screen, and how wide they are. */
export function drawSweepersAtWork(pen, { stone, heading, reach }, energy, seconds) {
  const strength = sweepStrength(true, energy * FRESH_ENERGY);
  const places = [];
  inside(pen, HOUSE, () => {
    if (reach > 0.4) drawSpray(pen, stone, heading, reach * strength, seconds);
    for (const [i, one] of PAIR.entries()) {
      const beat = seconds * STROKES_A_SECOND * (0.35 + 0.65 * strength) * 2 * Math.PI + i * Math.PI;
      const stroke = Math.sin(beat) * reach;
      let aside = one.side * (WALKING_ASIDE + (SCRUBBING_ASIDE - WALKING_ASIDE) * reach);
      let at = along(stone, heading, one.ahead, aside);
      while (Math.hypot(at.x, at.y) < CLEAR_OF_BUTTON) at = along(stone, heading, one.ahead, (aside += one.side * 0.05));
      const padAt = (push) => along(stone, heading, one.scrubs + (1 - reach) * 0.15, push * STROKE_REACHES + aside * (1 - reach) * 0.72);
      // The whole body goes with the stroke, less so when tired.
      const body = along(at, heading, 0, stroke * 0.05 * strength);
      const trail = reach > 0.4 ? [1, 2, 3].map((late) => padAt(Math.sin(beat - late * 0.38) * reach)) : [];
      drawSweeper(pen, body, padAt(stroke), JACKETS[stone.team], one.wears, { heading, seconds, reach, weariness: wearinessAt(energy), trail, beat });
      places.push([...inHouse(at.x, at.y), 24 * grownUp()]);
    }
  });
  return places;
}

/** Does any of these places on the ice lie where this side's pair would wait? */
export function isWaitingPlaceNear(team, places) {
  const edge = HOUSE.height / 2 / HOUSE.scale - 0.95;
  return places.some(({ x, y }) => x > HOUSE.fromX && x < HOUSE.fromX + 1.7 && (team === 0 ? y : -y) > edge);
}

/** Waiting for the next stone at the edge of the ice, brooms in hand; a tired pair hangs over them. */
export function drawSweepersWaiting(pen, team, clock, energy) {
  const weariness = wearinessAt(energy);
  const sign = team === 0 ? 1 : -1;
  const y = (sign * (HOUSE.height / 2 - 46)) / HOUSE.scale;
  inside(pen, HOUSE, () => {
    for (const [i, { wears }] of PAIR.entries()) {
      const x = HOUSE.fromX + (56 + i * 74) / HOUSE.scale;
      const breathes = (0.012 + 0.02 * weariness) * Math.sin(clock * (1.3 + 2 * weariness) + i * 2);
      const pad = { x: x + 0.34 - 0.13 * weariness, y: y - sign * 0.16 };
      drawSweeper(pen, { x, y: y + breathes }, pad, JACKETS[team], wears, { heading: { x: 1, y: 0 }, seconds: clock, reach: 0, weariness, trail: [], beat: clock, isStill: true });
    }
  });
}

const along = ({ x, y }, heading, ahead, aside) => ({ x: x + heading.x * ahead - heading.y * aside, y: y + heading.y * ahead + heading.x * aside });

function drawSweeper(pen, at, pad, colors, wears, { heading, seconds, reach, weariness, trail, beat, isStill = false }) {
  const [x, y] = inHouse(at.x, at.y);
  const [px, py] = inHouse(pad.x, pad.y);
  const size = grownUp();
  const facing = Math.atan2(py - y, px - x);
  const lean = Math.atan2(heading.y, heading.x);
  // Long evening shadow.
  pen.fillStyle = 'rgba(28,24,72,.3)';
  pen.beginPath();
  pen.ellipse(x + 13 * size, y + 10 * size, 25 * size, 17 * size, 0.5, 0, 7);
  pen.fill();
  // Where the broom has just been, then the broom.
  trail.forEach((spot, late) => {
    pen.globalAlpha = 0.34 - late * 0.1;
    drawBroomHead(pen, ...inHouse(spot.x, spot.y), lean, size, colors.jacket);
  });
  pen.globalAlpha = 1;
  drawHandle(pen, x, y, px, py, size);
  drawBroomHead(pen, px, py, lean, size, colors.jacket);

  pen.save();
  pen.translate(x, y);
  pen.rotate(facing);
  pen.scale(size, size);
  drawBoots(pen, isStill ? 0 : Math.sin(seconds * 7) * 5 * (0.4 + reach * 0.6), reach);
  if (wears === 'scarf') drawScarf(pen, colors.scarf, seconds, reach);
  drawArms(pen, colors, reach);
  drawBack(pen, colors);
  drawHead(pen, colors, wears, weariness, beat, seconds);
  pen.restore();
  if (reach > 0.4 && weariness < 1) drawEffort(pen, x, y, facing, size, beat, 1 - weariness);
  if (weariness > 0.25) drawPuffs(pen, x, y, facing, size, seconds, weariness);
}

function drawHandle(pen, x, y, px, py, size) {
  pen.lineCap = 'round';
  for (const [color, wide, off] of [['rgba(28,24,72,.3)', 4, 5], ['#2a1b16', 5.4, 0], ['#ffe0a3', 3, 0]]) {
    pen.strokeStyle = color;
    pen.lineWidth = wide * size * 0.75;
    line(pen, x + off, y + off, px + off, py + off);
  }
}

function drawBroomHead(pen, x, y, lean, size, color) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(lean);
  pen.scale(size, size);
  pen.fillStyle = '#1d1524';
  pen.beginPath();
  pen.roundRect(-6, -14, 12, 28, 3);
  pen.fill();
  pen.fillStyle = color;
  pen.fillRect(-3.5, -11.5, 7, 23);
  pen.restore();
}

/** Boots stride with the stone, and stand wide to push. */
function drawBoots(pen, stride, reach) {
  pen.fillStyle = '#1d1524';
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.ellipse(-6 - 5 * reach + side * stride, side * (7 + 4 * reach), 9, 5, 0, 0, 7);
    pen.fill();
  }
}

function drawScarf(pen, color, seconds, reach) {
  const flap = (i) => (2 + 3 * reach) * Math.sin(seconds * (3 + 6 * reach) - i * 1.1);
  for (const [wide, paint] of [[8, '#1d1524'], [5, color]]) {
    pen.strokeStyle = paint;
    pen.lineWidth = wide;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(-3, 5);
    pen.quadraticCurveTo(-15, 8 + flap(1), -24, 7 + flap(2));
    pen.lineTo(-31, 9 + flap(3));
    pen.stroke();
  }
}

/** Arms out to the handle: long and straight when pushing. */
function drawArms(pen, { shade, pom }, reach) {
  const [far, near] = [21 + 4 * reach, 15 + 2 * reach];
  for (const [color, wide] of [['#1d1524', 11], [shade, 8]]) {
    pen.strokeStyle = color;
    pen.lineCap = 'round';
    pen.lineWidth = wide;
    line(pen, 2, -12, far, -2);
    line(pen, 2, 12, near, 2);
  }
  pen.fillStyle = pom;
  disc(pen, far + 1, -1, 4);
  disc(pen, near, 1, 4);
}

function drawBack(pen, { jacket, shade, pom }) {
  const cloth = pen.createLinearGradient(-8, -20, 8, 20);
  cloth.addColorStop(0, jacket);
  cloth.addColorStop(1, shade);
  pen.fillStyle = cloth;
  pen.strokeStyle = '#1d1524';
  pen.lineWidth = 2.5;
  pen.beginPath();
  pen.ellipse(-2, 0, 12, 19, 0, 0, 7);
  pen.fill();
  pen.stroke();
  // A pale stripe across the shoulders.
  pen.strokeStyle = pom;
  pen.lineWidth = 2.6;
  pen.beginPath();
  pen.arc(8, 0, 19, 2.45, 3.83);
  pen.stroke();
}

/** Seen from above a face only shows as a nose and a cheek; a tired head hangs far forward and nods. */
function drawHead(pen, { hat, pom, hair }, wears, weariness, beat, seconds) {
  const nod = 1.5 * Math.sin(beat) + weariness * (5 + 1.5 * Math.sin(seconds * 4));
  pen.save();
  pen.translate(3 + nod, 0);
  if (wears === 'braid') {
    for (const [paint, wide] of [['#1d1524', 7.5], [hair, 4.8]]) {
      pen.strokeStyle = paint;
      pen.lineWidth = wide;
      pen.lineCap = 'round';
      pen.beginPath();
      pen.moveTo(-8, 0);
      pen.quadraticCurveTo(-16, 3 * Math.sin(beat), -23, 5 * Math.sin(beat - 0.8));
      pen.stroke();
    }
    pen.fillStyle = pom;
    disc(pen, -23, 5 * Math.sin(beat - 0.8), 2.6);
  }
  pen.fillStyle = weariness > 0.4 ? '#e88f76' : '#efbd98';
  pen.strokeStyle = '#1d1524';
  pen.lineWidth = 2.2;
  pen.beginPath();
  pen.ellipse(6, 0, 7.5, 7, 0, 0, 7);
  pen.fill();
  pen.stroke();
  pen.fillStyle = hat;
  disc(pen, 0, 0, 10.5);
  pen.stroke();
  pen.strokeStyle = pom;
  pen.lineWidth = 2.2;
  pen.beginPath();
  if (wears === 'scarf') pen.arc(0, 0, 7.4, 0, 7);
  else {
    pen.moveTo(-9, 0);
    pen.lineTo(9, 0);
  }
  pen.stroke();
  pen.fillStyle = pom;
  disc(pen, -1, 0, 4.2);
  pen.restore();
}

/** Short strokes in the air behind the shoulders at the hardest part of each push. */
function drawEffort(pen, x, y, facing, size, beat, strength) {
  const push = Math.abs(Math.cos(beat)) * strength;
  if (push < 0.5) return;
  pen.save();
  pen.translate(x, y);
  pen.rotate(facing);
  pen.scale(size, size);
  pen.strokeStyle = `rgba(29,21,36,${0.75 * push})`;
  pen.lineWidth = 2.4;
  pen.lineCap = 'round';
  for (const around of [2.5, 3.14, 3.78]) line(pen, Math.cos(around) * 24, Math.sin(around) * 26, Math.cos(around) * 31, Math.sin(around) * 34);
  pen.restore();
}

/** Hard breathing, blown off to the outside, and drops of sweat. */
function drawPuffs(pen, x, y, facing, size, seconds, weariness) {
  for (let i = 0; i < 3; i += 1) {
    const age = (seconds * 0.9 + i / 3) % 1;
    const [ahead, aside] = [14 + 12 * age, (i % 2 ? 1 : -1) * (12 + 13 * age)];
    const place = [x + size * (Math.cos(facing) * ahead - Math.sin(facing) * aside), y + size * (Math.sin(facing) * ahead + Math.cos(facing) * aside)];
    pen.fillStyle = `rgba(255,255,255,${0.8 * weariness * (1 - age)})`;
    pen.strokeStyle = `rgba(70,80,130,${0.45 * weariness * (1 - age)})`;
    pen.lineWidth = 1.5;
    pen.beginPath();
    pen.arc(...place, size * (3 + 5 * age), 0, 7);
    pen.fill();
    pen.stroke();
  }
}

/** Ice dust thrown forward and out from the brooms. */
function drawSpray(pen, stone, heading, strength, seconds) {
  for (let i = 0; i < 110; i += 1) {
    const age = (seconds * 2.6 + i * 0.381) % 1;
    const side = i % 2 === 0 ? -1 : 1;
    const spread = 0.1 + ((i * 7) % 11) / 11;
    const { x, y } = along(stone, heading, 0.48 + age * 0.7 * spread, side * (0.08 + age * 0.7 * spread));
    pen.fillStyle = `rgba(255,255,255,${0.95 * (1 - age) * strength})`;
    disc(pen, ...inHouse(x, y), 2.4 + 4.4 * (1 - age) * ((i % 3) / 2 + 0.4));
  }
}

function disc(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}

function line(pen, x0, y0, x1, y1) {
  pen.beginPath();
  pen.moveTo(x0, y0);
  pen.lineTo(x1, y1);
  pen.stroke();
}
