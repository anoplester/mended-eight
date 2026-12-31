// The rival's skip, in the club's own colour, holds the broom behind the house and watches your stone come. A good shot of yours
// makes them clutch their hat, a bad one sends their broom into the air, and flying granite makes them start back. They step aside
// for every stone, path and label, and off the ice altogether when there is no room.
import { crestColor, hasCrest } from './crests-of-the-eight-clubs.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { COLORS, HOUSE, inHouse } from './where-things-go-on-screen.js';
import { inside } from './stones-show-their-number-and-chips.js';

/** Metres from the button up the ice, behind the back line. */
export const STANDS_AT = 2.1;
/** Metres round their middle that they take up, broom and all. */
export const SKIP_BODY = 0.33;
const PLACES = [0.55, -0.55, 0.9, -0.9, 0.2, -0.2, 1.25, -1.25, 1.6, -1.6, 1.95, -1.95];
const WALKS_OVER = 5;
const LINE = '#1d1524';
const standing = new WeakMap();

/** Where across the ice they may stand clear of `places` ([x, y, radius] in metres), nearest `now` first, or null. */
export function roomForTheSkip(places, now = PLACES[0]) {
  const isClear = (y) => places.every(([px, py, radius]) => Math.hypot(px - STANDS_AT, py - y) >= radius + SKIP_BODY);
  if (isClear(now)) return now;
  const free = PLACES.filter(isClear);
  return free.length === 0 ? null : free.reduce((a, b) => (Math.abs(b - now) < Math.abs(a - now) ? b : a));
}

/** Everything drawn on the ice that they keep clear of, in metres. */
export const whatTheSkipLeavesClear = (stones, paths) => [
  ...stones.filter((stone) => stone.inPlay).map(({ x, y }) => [x, y, DRAWN_RADIUS + 0.03]),
  ...paths.flatMap(({ points, stop }) => [...points.filter(({ x }) => x > 1).map(({ x, y }) => [x, y, 0.06]), ...(stop ? [[stop.x, stop.y, DRAWN_RADIUS + 0.03]] : [])]),
];

/** `match` is what they stand in, `mood` how the roof feels, which is just what they do not. Answers the place they cover, for the labels: [] when they are off the ice. */
export function drawRivalSkip(pen, { match, rivalName, clock }, mood, places) {
  const known = standing.get(match);
  const goal = roomForTheSkip(places, known?.goal);
  if (goal === null) {
    standing.delete(match);
    return [];
  }
  const passed = known ? Math.max(0, clock - known.clock) : 0;
  let y = known ? known.y + (goal - known.y) * (1 - Math.exp(-passed * WALKS_OVER)) : goal;
  // Never over anything on the way: then they are there at once.
  if (roomForTheSkip(places, y) !== y) y = goal;
  standing.set(match, { goal, y, clock });
  const [px, py] = inHouse(STANDS_AT, y);
  inside(pen, HOUSE, () => {
    pen.save();
    pen.translate(px, py);
    // Drawn facing right, turned down the ice towards the stone.
    pen.rotate(Math.PI);
    drawSkip(pen, hasCrest(rivalName) ? crestColor(rivalName) : COLORS.rival, mood, clock);
    pen.restore();
  });
  return [[px, py, SKIP_BODY * HOUSE.scale]];
}

function drawSkip(pen, color, mood, clock) {
  const back = { gasp: -5, groan: 0, cheer: -2, calm: 0.8 * Math.sin(clock * 1.1) }[mood];
  pen.fillStyle = 'rgba(28,24,72,.32)';
  pen.beginPath();
  pen.ellipse(-6, -6, 17, 27, 0, 0, 7);
  pen.fill();
  pen.translate(back, 0);
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  // They cheer your bad shots and hold their hat at your good ones.
  const isPleased = mood === 'groan';
  const wave = isPleased ? 4 * Math.sin(clock * 9) : 0;
  drawBroom(pen, isPleased ? [22 + wave, 12] : [16, 20], isPleased ? [-14 + wave, 32] : [22, -20], color);
  pen.fillStyle = color;
  pen.strokeStyle = LINE;
  pen.lineWidth = 2.6;
  pen.beginPath();
  pen.ellipse(-3, 0, 13, 26, 0, 0, 7);
  pen.fill();
  pen.stroke();
  // A pale yoke across the shoulders: no neighbour wears one.
  pen.strokeStyle = '#fff6e6';
  pen.lineWidth = 4;
  pen.beginPath();
  pen.moveTo(-6, -18);
  pen.quadraticCurveTo(-11, 0, -6, 18);
  pen.stroke();
  const hands = { calm: [[17, 14], [19, -8]], gasp: [[11, 25], [11, -25]], cheer: [[4, 10], [4, -10]], groan: [[18 + wave, 14], [12 + wave, -27]] }[mood];
  for (const [i, hand] of hands.entries()) {
    for (const [paint, wide] of [[LINE, 12], [color, 8]]) {
      pen.strokeStyle = paint;
      pen.lineWidth = wide;
      pen.beginPath();
      pen.moveTo(0, i === 0 ? 20 : -20);
      pen.lineTo(...hand);
      pen.stroke();
    }
  }
  pen.fillStyle = '#f0bd97';
  pen.strokeStyle = LINE;
  pen.lineWidth = 2.2;
  pen.beginPath();
  pen.ellipse(5, 0, 9, 9, 0, 0, 7);
  pen.fill();
  pen.stroke();
  pen.fillStyle = LINE;
  for (const side of [-1, 1]) disc(pen, 10.6, side * 3.7, mood === 'gasp' ? 2 : 1.5);
  // A flat cap in the club's colour with a pale band.
  pen.fillStyle = color;
  for (const [x, wide, tall] of [[6.5, 6, 9], [-2, 10, 11]]) {
    pen.beginPath();
    pen.ellipse(x, 0, wide, tall, 0, 0, 7);
    pen.fill();
    pen.stroke();
  }
  pen.strokeStyle = '#fff6e6';
  pen.lineWidth = 2.6;
  pen.beginPath();
  pen.arc(-2, 0, 7, -1, 1);
  pen.stroke();
  pen.fillStyle = '#fff6e6';
  pen.strokeStyle = LINE;
  pen.lineWidth = 1.8;
  for (const hand of hands) {
    disc(pen, ...hand, 4.8);
    pen.stroke();
  }
}

/** The handle from one place to another, with the head at its end. */
function drawBroom(pen, from, to, color) {
  for (const [paint, wide] of [[LINE, 6], ['#ffe0a3', 3.2]]) {
    pen.strokeStyle = paint;
    pen.lineWidth = wide;
    pen.beginPath();
    pen.moveTo(...from);
    pen.lineTo(...to);
    pen.stroke();
  }
  pen.save();
  pen.translate(...to);
  pen.rotate(Math.atan2(to[1] - from[1], to[0] - from[0]));
  pen.fillStyle = LINE;
  pen.fillRect(-4, -12, 11, 24);
  pen.fillStyle = color;
  pen.fillRect(-1.5, -9.5, 6, 19);
  pen.restore();
}

function disc(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}
