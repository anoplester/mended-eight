// The people of the house, come up to watch in the cold, shoulder to shoulder behind the far boards with the drop at their backs.
// No two are dressed alike: caps, bobble hats, fur hats and headscarves, scarves on the wind, a flask, a lantern, a mug. They lean
// in for the last stone, jump with both arms up at a good shot, hold their heads at a bad one or a lost end, and start back
// when granite flies.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { HOUSE, ROOF_EDGE } from './where-things-go-on-screen.js';
import { offTheIce } from './what-stands-on-the-snowy-roof.js';

const LINE = '#1d1524';
const SKINS = ['#f0bd97', '#d79b72', '#a86d4b', '#f3c9a8', '#8a5638'];
/** Coat, its shaded side, the hat and its trim, the scarf; which hat, and what they hold. */
const PEOPLE = [
  { coat: '#b34a3a', dark: '#7a2c2c', hat: '#e8d3a0', trim: '#fff6e0', scarf: '#3f8f86', wears: 'bobble', holds: 'flask' },
  { coat: '#2f6f8f', dark: '#1d4660', hat: '#6b4630', trim: '#9b7350', scarf: '#e8a33a', wears: 'fur' },
  { coat: '#d99a35', dark: '#9b6418', hat: '#7a3f8f', trim: '#c9a0dc', scarf: '#7a3f8f', wears: 'headscarf', holds: 'lantern' },
  { coat: '#4c5a9c', dark: '#30396c', hat: '#c0392b', trim: '#fff1d2', scarf: '#fff1d2', wears: 'bobble' },
  { coat: '#4f8a5b', dark: '#2f5a3c', hat: '#4a4f63', trim: '#6d7390', scarf: '#d2574a', wears: 'cap', holds: 'mug' },
  { coat: '#8a4d86', dark: '#5b2f5e', hat: '#efe3cf', trim: '#ffffff', scarf: '#efc24a', wears: 'fur' },
  { coat: '#c96a2b', dark: '#8a4117', hat: '#2f7f86', trim: '#bfe6ea', scarf: '#2f7f86', wears: 'bobble', holds: 'lantern' },
  { coat: '#5d6478', dark: '#3c4154', hat: '#b03a4c', trim: '#f0b8c0', scarf: '#b03a4c', wears: 'headscarf' },
  { coat: '#a83f5c', dark: '#6f2740', hat: '#5b4632', trim: '#7d6248', scarf: '#9ad0c2', wears: 'cap', holds: 'flask' },
  { coat: '#3a8178', dark: '#22544f', hat: '#ffab2e', trim: '#fff1d2', scarf: '#ffab2e', wears: 'bobble' },
];
const [FIRST, APART] = [218, 92];
/** Behind the boards, facing down the picture to the ice. */
const crowd = PEOPLE.map((one, i) => ({ ...one, x: FIRST + i * APART + 9 * Math.sin(i * 2.3), y: ROOF_EDGE.top + 21 + 1.5 * Math.sin(i * 1.9), facing: Math.PI / 2 + 0.16 * Math.sin(i * 3.1), skin: SKINS[(i * 3) % SKINS.length] }));

/** `mood` is 'calm', 'gasp', 'cheer' or 'groan'. With `isLastStone` they lean in over the boards while nothing has happened yet. */
export function drawNeighbours(pen, clock, mood, isLastStone = false) {
  offTheIce(pen, () => {
    crowd.forEach((one, i) => drawOne(pen, one, i, clock, mood === 'calm' && isLastStone ? 'lean' : mood));
    crowd.forEach((one, i) => drawBreath(pen, one, i, clock));
  });
}

function drawOne(pen, one, i, clock, mood) {
  // Up in the air they come nearer to us, and their shadow stays behind.
  const hop = mood === 'cheer' ? Math.abs(Math.sin(clock * 6.5 + i * 1.3)) : 0;
  const forward = { gasp: -7, groan: 1, lean: 5, cheer: 0, calm: 0.8 * Math.sin(clock * 0.8 + i) }[mood];
  pen.save();
  pen.translate(one.x, one.y);
  pen.fillStyle = 'rgba(20,18,56,.5)';
  pen.beginPath();
  pen.ellipse(5 + 6 * hop, 5 + 6 * hop, 27, 15, 0, 0, 7);
  pen.fill();
  // Drawn facing right, turned to the ice.
  pen.rotate(one.facing + (mood === 'calm' ? glance(i, clock) : 0));
  pen.scale(1 + 0.1 * hop, 1 + 0.1 * hop);
  pen.translate(forward, 0);
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  drawCoat(pen, one);
  drawArms(pen, one, mood, clock, i);
  drawScarf(pen, one, clock, i);
  pen.translate(mood === 'lean' ? 4 : mood === 'groan' ? 3 : 0, 0);
  drawHead(pen, one, mood);
  pen.restore();
}

/** Between shots nobody stands still for long: now and then one turns to a neighbour. */
function glance(i, clock) {
  const every = 5 + luckFromSeed(i + 40)() * 5;
  const at = (clock + i * 2.7) % every;
  return at < 1.4 ? 0.6 * Math.sin((at / 1.4) * Math.PI) * (i % 2 ? 1 : -1) : 0;
}

/** Broad shoulders, with a seam and the shade on the side away from the light. */
function drawCoat(pen, { coat, dark }) {
  const cloth = pen.createLinearGradient(-4, 26, 2, -26);
  cloth.addColorStop(0, coat);
  cloth.addColorStop(0.55, coat);
  cloth.addColorStop(1, dark);
  pen.fillStyle = cloth;
  edge(pen, 2.4);
  pen.beginPath();
  pen.ellipse(-3, 0, 12.5, 25, 0, 0, 7);
  pen.fill();
  pen.stroke();
  pen.strokeStyle = dark;
  pen.lineWidth = 1.8;
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.arc(-3, side * 13, 8, -1.2, 1.2);
    pen.stroke();
  }
}

/** Mittens, where the mood puts them: round what they hold, on the boards, in the air, at the mouth or on the hat. */
function drawArms(pen, { coat, trim, holds }, mood, clock, i) {
  const wave = 3 * Math.sin(clock * 11 + i);
  const [ahead, aside] = { calm: [14, 12], lean: [15, 17], cheer: [13 + wave, 27], gasp: [15, 5], groan: [5, 11] }[mood];
  const keeps = holds && (mood === 'calm' || mood === 'lean') ? holds : null;
  for (const side of [-1, 1]) {
    const hand = keeps && side === 1 ? [16, 9] : [ahead, side * aside];
    for (const [paint, wide] of [[LINE, 12.5], [coat, 8.5]]) {
      pen.strokeStyle = paint;
      pen.lineWidth = wide;
      pen.beginPath();
      pen.moveTo(0, side * 20);
      pen.lineTo(...hand);
      pen.stroke();
    }
    if (keeps && side === 1) drawWhatTheyHold(pen, keeps, hand, clock, i);
    pen.fillStyle = trim;
    edge(pen, 1.8);
    disc(pen, ...hand, 4.6);
    pen.stroke();
  }
}

function drawWhatTheyHold(pen, holds, [x, y], clock, i) {
  if (holds === 'lantern') {
    const bright = 0.75 + 0.15 * Math.sin(clock * 5 + i * 3);
    const glow = pen.createRadialGradient(x, y + 8, 1, x, y + 8, 30);
    glow.addColorStop(0, `rgba(255,214,120,${bright})`);
    glow.addColorStop(1, 'rgba(255,180,80,0)');
    pen.fillStyle = glow;
    pen.fillRect(x - 30, y - 22, 60, 60);
    pen.fillStyle = '#ffe9a6';
    edge(pen, 2.2);
    disc(pen, x, y + 9, 6);
    pen.stroke();
    return;
  }
  pen.fillStyle = holds === 'flask' ? '#c4cde8' : '#e9e2d6';
  edge(pen, 2);
  pen.beginPath();
  if (holds === 'flask') pen.roundRect(x - 3, y + 1, 8, 16, 3);
  else pen.arc(x + 1, y + 7, 6, 0, 7);
  pen.fill();
  pen.stroke();
  pen.fillStyle = holds === 'flask' ? '#d2402f' : '#6a3b22';
  if (holds === 'flask') pen.fillRect(x - 1.5, y + 13, 5, 4);
  else disc(pen, x + 1, y + 7, 3.8);
}

/** Wound round the neck, one end blown back over the shoulder. */
function drawScarf(pen, { scarf }, clock, i) {
  const flap = 3 * Math.sin(clock * 2.6 + i * 1.7);
  for (const [paint, wide] of [[LINE, 8.5], [scarf, 5.5]]) {
    pen.strokeStyle = paint;
    pen.lineWidth = wide;
    pen.beginPath();
    pen.arc(1, 0, 11.5, 1.1, 5.2);
    pen.moveTo(-5, 9);
    pen.quadraticCurveTo(-13, 11, -17, 14 + flap);
    pen.stroke();
  }
}

function drawHead(pen, { hat, trim, wears, skin }, mood) {
  // The face looks out from under the hat, towards the ice.
  pen.fillStyle = skin;
  edge(pen, 2);
  pen.beginPath();
  pen.ellipse(5, 0, 8.6, 9, 0, 0, 7);
  pen.fill();
  pen.stroke();
  pen.fillStyle = LINE;
  for (const side of [-1, 1]) disc(pen, 10.4, side * 3.6, mood === 'gasp' ? 1.9 : 1.4);
  if (mood === 'gasp' || mood === 'cheer') disc(pen, 13, 0, 1.6);
  pen.fillStyle = hat;
  edge(pen, 2.2);
  if (wears === 'fur') {
    pen.fillStyle = trim;
    pen.beginPath();
    for (let turn = 0; turn < 12; turn += 1) pen.arc(-1.5 + 9.5 * Math.cos((turn * Math.PI) / 6), 9.5 * Math.sin((turn * Math.PI) / 6), 3, (turn * Math.PI) / 6 - 1.3, (turn * Math.PI) / 6 + 1.3);
    pen.closePath();
    pen.fill();
    pen.stroke();
    pen.fillStyle = hat;
    disc(pen, -1.5, 0, 7);
    return;
  }
  if (wears === 'cap') {
    pen.beginPath();
    pen.ellipse(6, 0, 6.5, 8.5, 0, 0, 7);
    pen.fill();
    pen.stroke();
  }
  pen.beginPath();
  pen.ellipse(-2, 0, 9.6, 10.6, 0, 0, 7);
  pen.fill();
  pen.stroke();
  pen.strokeStyle = trim;
  pen.lineWidth = 2.6;
  pen.beginPath();
  if (wears === 'bobble') pen.arc(-4, 0, 11, -0.72, 0.72);
  else if (wears === 'cap') for (const turn of [-0.9, 0.9, 2.2, -2.2]) {
    pen.moveTo(-2, 0);
    pen.lineTo(-2 + 7 * Math.cos(turn), 7 * Math.sin(turn));
  } else {
    pen.moveTo(-10, 0);
    pen.lineTo(6, 0);
  }
  pen.stroke();
  if (wears !== 'bobble') return;
  pen.fillStyle = trim;
  edge(pen, 1.6);
  disc(pen, -4, 0, 4.2);
  pen.stroke();
}

/** Warm breath in cold air, a puff every few seconds each. */
function drawBreath(pen, { x, y, facing }, i, clock) {
  const every = 2.6 + luckFromSeed(i + 1)() * 1.6;
  const age = (((clock + i * 0.83) % every) / every) * 1.6;
  if (age >= 1) return;
  pen.fillStyle = `rgba(232,236,255,${0.5 * (1 - age)})`;
  const out = 19 + 8 * age;
  disc(pen, x + Math.cos(facing) * out + 9 * age, y + Math.sin(facing) * out, 3 + 5 * age);
}

function edge(pen, wide) {
  pen.strokeStyle = LINE;
  pen.lineWidth = wide;
}

function disc(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}

/** Where they stand: for the tests. */
export const standsOffTheIce = () => crowd.every(({ x, y }) => y < HOUSE.y - 7 || x > HOUSE.x + HOUSE.width + 7);
/** How many there are and how wide each is, in pixels: for the tests. */
export const crowdSize = () => ({ people: crowd.length, wide: 50 });
