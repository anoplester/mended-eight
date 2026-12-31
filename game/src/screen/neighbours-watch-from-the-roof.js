// The people of the house, come up to watch in the cold. From above they are hats, shoulders and hands, side by side along
// the low wall with the drop behind them. They hop with both arms up at a good shot, hold their heads at a bad one or a lost
// end, start back when granite flies, and their breath shows.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { HOUSE, ROOF_EDGE } from './where-things-go-on-screen.js';
import { offTheIce } from './what-stands-on-the-snowy-roof.js';

const COATS = ['#a34c3d', '#33607c', '#66498a', '#3f5188', '#8f4250', '#40705a', '#a37434', '#b87528'];
const HATS = ['#d8c08c', '#cfc8e0', '#e39a3c', '#c05a48', '#76b4ac', '#e0951f'];
const DOWN = Math.PI / 2;

/** Most stand along the far wall, a few at the end of the sheet. `facing` is towards the ice. */
const crowd = [
  ...Array.from({ length: 23 }, (_, i) => ({ x: 206 + i * 44 + 5 * Math.sin(i * 2.3), y: ROOF_EDGE.top + 17 + 1.5 * Math.sin(i * 1.9), facing: DOWN + 0.14 * Math.sin(i * 3.1) })),
  ...[148, 178, 292, 404, 436].map((y, i) => ({ x: 1236 + Math.sin(i * 2), y, facing: Math.PI + 0.14 * Math.sin(i * 2.7) })),
].map((one, i) => ({ ...one, coat: i * 3, hat: i * 5 + 2 }));

/** `mood` is 'calm', 'gasp', 'cheer' or 'groan'. */
export function drawNeighbours(pen, clock, mood) {
  offTheIce(pen, () => {
    crowd.forEach((one, i) => drawOne(pen, one, i, clock, mood));
    crowd.forEach((one, i) => drawBreath(pen, one, i, clock));
  });
}

function drawOne(pen, { x, y, facing, coat, hat }, i, clock, mood) {
  // Up in the air they come nearer to us, and their shadow stays behind.
  const hop = mood === 'cheer' ? Math.abs(Math.sin(clock * 6.5 + i * 1.3)) : 0;
  const back = mood === 'gasp' ? -3 : mood === 'groan' ? 1 : 0.6 * Math.sin(clock * 0.8 + i);
  pen.save();
  pen.translate(x, y);
  pen.fillStyle = 'rgba(24,22,62,.5)';
  pen.beginPath();
  pen.ellipse(3 + 4 * hop, 4 + 5 * hop, 13, 11, 0, 0, 7);
  pen.fill();
  // Drawn facing right, turned to the ice.
  pen.rotate(facing + (mood === 'calm' ? glance(i, clock) : 0));
  pen.scale(1 + 0.12 * hop, 1 + 0.12 * hop);
  pen.translate(back, 0);
  const color = COATS[coat % COATS.length];
  pen.strokeStyle = '#1d1730';
  pen.lineWidth = 1.6;
  drawArms(pen, color, mood, clock, i);
  pen.fillStyle = color;
  pen.beginPath();
  pen.ellipse(-1, 0, 7.5, 13, 0, 0, 7);
  pen.fill();
  pen.stroke();
  const [nose, brim] = [mood === 'groan' ? 6 : 5, HATS[hat % HATS.length]];
  pen.fillStyle = '#d9a581';
  disc(pen, nose - 1.5, 0, 5);
  pen.fillStyle = brim;
  disc(pen, 0, 0, 7);
  pen.stroke();
  pen.fillStyle = 'rgba(255,255,255,.75)';
  disc(pen, -1.5, 0, 2.6);
  pen.restore();
}

/** Between shots nobody stands still for long: now and then one turns to a neighbour. */
function glance(i, clock) {
  const every = 5 + luckFromSeed(i + 40)() * 5;
  const at = (clock + i * 2.7) % every;
  return at < 1.4 ? 0.7 * Math.sin((at / 1.4) * Math.PI) * (i % 2 ? 1 : -1) : 0;
}

/** Hands, where the mood puts them: in the pockets, in the air, at the mouth or on the hat. */
function drawArms(pen, color, mood, clock, i) {
  const wave = 2.5 * Math.sin(clock * 11 + i);
  const [ahead, aside] = { calm: [7, 7], cheer: [9 + wave, 13], gasp: [9, 3], groan: [2, 8] }[mood];
  for (const side of [-1, 1]) {
    for (const [paint, wide] of [['#1d1730', 7], [color, 4.6]]) {
      pen.strokeStyle = paint;
      pen.lineWidth = wide;
      pen.lineCap = 'round';
      pen.beginPath();
      pen.moveTo(0, side * 10);
      pen.lineTo(ahead, side * aside);
      pen.stroke();
    }
    pen.fillStyle = '#e6d8bd';
    disc(pen, ahead, side * aside, 2.4);
  }
  pen.strokeStyle = '#1d1730';
  pen.lineWidth = 1.6;
}

/** Warm breath in cold air, a puff every few seconds each. */
function drawBreath(pen, { x, y, facing }, i, clock) {
  const every = 2.6 + luckFromSeed(i + 1)() * 1.6;
  const age = (((clock + i * 0.83) % every) / every) * 1.6;
  if (age >= 1) return;
  pen.fillStyle = `rgba(226,230,255,${0.45 * (1 - age)})`;
  const out = 10 + 9 * age;
  disc(pen, x + Math.cos(facing) * out + 5 * age, y + Math.sin(facing) * out, 2 + 3.5 * age);
}

function disc(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}

/** Where they stand: for the tests. */
export const standsOffTheIce = () => crowd.every(({ x, y }) => y < HOUSE.y - 7 || x > HOUSE.x + HOUSE.width + 7);
