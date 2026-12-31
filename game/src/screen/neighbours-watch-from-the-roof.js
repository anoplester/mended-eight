// The people of the house, come up to watch in the cold: a crowd in the corner of the roof and a few along the
// far wall. They hop at a good shot, hang their heads at a bad one, gasp when granite flies, and their breath shows.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';

const COATS = ['#c65b46', '#3f6f8f', '#7a5a9a', '#4a5f96', '#a34a58', '#4d8064', '#c08a3e', '#d98a2b'];
const HATS = ['#f0d7a0', '#e9e2f5', '#ffb347', '#d96a55', '#8fd0c8', '#ffab2e'];

const crowd = [
  ...[20, 58, 100, 1004, 1034, 1064].map((x, i) => ({ x, y: 92, size: 1, coat: i, hat: i + 1 })),
  ...[[1142, 566], [1174, 560], [1206, 565], [1237, 560], [1136, 592], [1167, 587], [1199, 593], [1232, 587], [1150, 622], [1184, 617], [1217, 622], [1244, 618]].map(([x, y], i) => ({ x, y, size: 1.32, coat: i * 3, hat: i * 5 + 2, waves: i === 1 || i === 4 })),
];

/** `mood` is 'calm', 'gasp', 'cheer' or 'groan'. */
export function drawNeighbours(pen, clock, mood) {
  crowd.forEach((one, i) => drawOne(pen, one, i, clock, mood));
  crowd.forEach((one, i) => drawBreath(pen, one, i, clock));
}

function drawOne(pen, { x, y, size, coat, hat, waves }, i, clock, mood) {
  const isStanding = size > 1;
  const hop = mood === 'cheer' ? -9 * Math.abs(Math.sin(clock * 6.5 + i * 1.3)) : mood === 'gasp' ? -2 : 0.8 * Math.sin(clock * 1.6 + i * 1.9);
  const sway = mood === 'calm' ? 1.2 * Math.sin(clock * 0.8 + i) : 0;
  const idle = mood === 'calm' ? idling(i, clock) : null;
  pen.save();
  pen.translate(x + sway, y);
  pen.scale(size, size);
  if (isStanding) {
    pen.fillStyle = 'rgba(40,36,90,.4)';
    pen.beginPath();
    pen.ellipse(8, 23, 16, 5, 0.1, 0, 7);
    pen.fill();
  }
  pen.translate(0, hop);
  const color = COATS[coat % COATS.length];
  if (waves && mood !== 'groan') drawFlag(pen, clock, i, mood === 'cheer');
  pen.fillStyle = color;
  pen.beginPath();
  pen.roundRect(-11, 0, 22, isStanding ? 24 : 12, [9, 9, 3, 3]);
  pen.fill();
  pen.fillStyle = 'rgba(255,180,100,.45)';
  pen.fillRect(-11, 5, 3, isStanding ? 17 : 7);
  // Heads hang when it goes wrong.
  const head = mood === 'groan' ? 4 : 0;
  pen.fillStyle = '#e8b48e';
  disc(pen, 0, head - 4, 7);
  if (isStanding && mood !== 'groan') drawFace(pen, mood, idle?.looks ?? -1);
  pen.fillStyle = HATS[hat % HATS.length];
  pen.beginPath();
  pen.arc(0, head - 6, 7.6, Math.PI, 0);
  pen.fill();
  disc(pen, 0, head - 14, 2.6);
  // A scarf.
  pen.fillRect(-9, head, 18, 4);
  drawArms(pen, color, mood, clock, i);
  if (idle?.does) drawIdleArm(pen, color, idle.does, clock);
  pen.restore();
}

/** Between shots nobody stands still for long: now and then one waves, points at the ice or drinks something hot. */
function idling(i, clock) {
  const every = 5 + luckFromSeed(i + 40)() * 5;
  const at = (clock + i * 2.7) % every;
  const turn = Math.floor((clock + i * 2.7) / every);
  return { does: at < 1.8 ? ['waves', 'points', 'drinks'][(i + turn) % 3] : null, looks: at > every - 1 ? 1 : -1 };
}

function drawIdleArm(pen, color, does, clock) {
  const [hx, hy] = { waves: [13 + 3 * Math.sin(clock * 9), -13], points: [-19, 3], drinks: [6, 1] }[does];
  const side = Math.sign(hx);
  pen.strokeStyle = color;
  pen.lineWidth = 5;
  pen.lineCap = 'round';
  pen.beginPath();
  pen.moveTo(side * 8, 7);
  pen.lineTo(side * 13, does === 'waves' ? 0 : 7);
  pen.lineTo(hx, hy);
  pen.stroke();
  if (does === 'drinks') {
    pen.fillStyle = '#fff6e6';
    pen.fillRect(hx - 5, hy - 4, 7, 7);
  }
  pen.fillStyle = '#fff1d2';
  disc(pen, hx, hy, 2.6);
}

function drawArms(pen, color, mood, clock, i) {
  if (mood === 'calm') return;
  pen.strokeStyle = color;
  pen.lineWidth = 5;
  pen.lineCap = 'round';
  const wave = 3 * Math.sin(clock * 11 + i);
  const hands = { cheer: [14 + wave, -15], gasp: [5, 0], groan: [6, -4] }[mood];
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(side * 9, 6);
    pen.lineTo(side * 13, mood === 'cheer' ? 0 : 5);
    pen.lineTo(side * hands[0], hands[1]);
    pen.stroke();
    pen.fillStyle = '#fff1d2';
    disc(pen, side * hands[0], hands[1], 2.6);
  }
}

/** `looks` is -1 towards the ice, 1 to a neighbour. */
function drawFace(pen, mood, looks) {
  pen.fillStyle = '#2a1b24';
  for (const side of [-1, 1]) disc(pen, side * 2.8 + looks * 0.9, -4.4, 0.95);
  if (mood === 'calm') return;
  pen.beginPath();
  if (mood === 'gasp') pen.arc(0, -0.6, 1.9, 0, 7);
  else pen.arc(0, -2, 2.8, 0, Math.PI);
  pen.fill();
}

/** A little club flag on a stick. */
function drawFlag(pen, clock, i, isWild) {
  const swing = Math.sin(clock * (isWild ? 9 : 1.7) + i) * (isWild ? 0.4 : 0.12);
  pen.save();
  pen.translate(10, 4);
  pen.rotate(0.25 + swing);
  pen.fillStyle = '#3a2520';
  pen.fillRect(-1, -32, 2, 34);
  pen.fillStyle = '#ffab2e';
  pen.beginPath();
  pen.moveTo(1, -32);
  pen.quadraticCurveTo(9, -35 + 3 * Math.sin(clock * 5 + i), 18, -30);
  pen.lineTo(18, -18);
  pen.quadraticCurveTo(9, -22 + 3 * Math.sin(clock * 5 + i), 1, -19);
  pen.fill();
  pen.fillStyle = '#2a1b24';
  pen.font = '900 11px "Segoe UI", system-ui, sans-serif';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText('8', 9.5, -25.5);
  pen.restore();
}

/** Warm breath in cold air, a puff every few seconds each. */
function drawBreath(pen, { x, y, size }, i, clock) {
  const every = 2.6 + luckFromSeed(i + 1)() * 1.6;
  const age = (((clock + i * 0.83) % every) / every) * 1.6;
  if (age >= 1) return;
  pen.fillStyle = `rgba(245,242,255,${0.5 * (1 - age)})`;
  for (const [ahead, up, wide] of [[6, 0, 3], [10, -2.5, 4]]) disc(pen, x + size * (ahead + 11 * age), y + size * (up - 7 * age), size * wide * (0.6 + age));
}

function disc(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}
