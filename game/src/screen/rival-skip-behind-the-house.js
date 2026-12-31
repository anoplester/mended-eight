// The rival's skip, in the club's own colour, holds the broom behind the house and watches your stone come. A good shot of yours
// makes them hold their cheek, a bad one sends their broom into the air, and flying granite makes them gasp. They step aside
// for every stone, path and label, and off the ice altogether when there is no room.
import { crestColor, hasCrest } from './crests-of-the-eight-clubs.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { COLORS, HOUSE, inHouse } from './where-things-go-on-screen.js';
import { drawCoat, drawHead, drawMitten } from './faces-hats-and-coats.js';
import { ball, cloth, softShadow, tube } from './painted-in-warm-light.js';

/** Metres from the button up the ice, behind the back line. */
export const STANDS_AT = 2.1;
/** Metres round their middle that they take up, broom and all. */
export const SKIP_BODY = 0.33;
const PLACES = [0.55, -0.55, 0.9, -0.9, 0.2, -0.2, 1.25, -1.25, 1.6, -1.6, 1.95, -1.95];
const WALKS_OVER = 5;
/** Standing up on screen, they take more room up and down the picture than along it. */
const HALF_AS_TALL_AGAIN = 0.24;
const standing = new WeakMap();

/** Where across the ice they may stand clear of `places` ([x, y, radius] in metres), nearest `now` first, or null. */
export function roomForTheSkip(places, now = PLACES[0]) {
  const isClear = (y) => places.every(([px, py, radius]) => Math.hypot(px - STANDS_AT, Math.max(0, Math.abs(py - y) - HALF_AS_TALL_AGAIN)) >= radius + SKIP_BODY);
  if (isClear(now)) return now;
  const free = PLACES.filter(isClear);
  return free.length === 0 ? null : free.reduce((a, b) => (Math.abs(b - now) < Math.abs(a - now) ? b : a));
}

/** Everything drawn on the ice that they keep clear of, in metres. */
export const whatTheSkipLeavesClear = (stones, paths) => [
  ...stones.filter((stone) => stone.inPlay).map(({ x, y }) => [x, y, DRAWN_RADIUS + 0.03]),
  ...paths.flatMap(({ points, stop }) => [...points.filter(({ x }) => x > 1).map(({ x, y }) => [x, y, 0.06]), ...(stop ? [[stop.x, stop.y, DRAWN_RADIUS + 0.03]] : [])]),
];

/** `match` is what they stand in, `mood` how they feel themselves. Answers the place they cover, for the labels: [] when they are off the ice. */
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
  const size = (HOUSE.scale / 118) * 1.12;
  pen.save();
  pen.translate(px, py);
  pen.scale(size, size);
  drawSkip(pen, hasCrest(rivalName) ? crestColor(rivalName) : COLORS.rival, mood, clock);
  pen.restore();
  return [-0.3, 0, 0.3].map((down) => [px, py + down * HOUSE.scale, SKIP_BODY * HOUSE.scale]);
}

/** The club's colour from cap to coat. `mood` is their own: 'joy' when the end goes their way, 'worry' when it goes yours, 'gasp' or 'calm'. */
function drawSkip(pen, color, mood, clock) {
  const who = { skin: '#e8ae88', hair: '#6a4030', beard: 'moustache', hat: 'cap', hatColor: color, trim: '#fff3dc', coat: color, stripe: COLORS.rival, trousers: '#39405f', mitten: '#fff3dc', scarf: COLORS.rival };
  const isGlad = mood === 'joy';
  const bob = isGlad ? -3 * Math.abs(Math.sin(clock * 6)) : 0.8 * Math.sin(clock * 1.3);
  softShadow(pen, 12, 46, 44, 18, 0.42);
  for (const [knee, foot] of [[[-9, 34], [-12, 47]], [[9, 34], [11, 48]]]) {
    tube(pen, [[knee[0] * 0.8, 20], knee, foot], who.trousers, 12.5);
    ball(pen, foot[0] - 3, foot[1] + 2, 10, 6, '#4e3230');
  }
  // The broom: planted beside them, or thrown up in the air for joy.
  const [foot, top] = isGlad ? [[-36, -56 + bob], [6, -30 + bob]] : [[-30, 40], [-23, -30]];
  tube(pen, [top, foot], '#e6b877', 4.6);
  pen.save();
  pen.translate(...foot);
  pen.rotate(Math.atan2(foot[1] - top[1], foot[0] - top[0]));
  pen.beginPath();
  pen.roundRect(-6, -14, 12, 28, 5);
  cloth(pen, color, [-6, -14, 12, 28]);
  pen.restore();
  drawCoat(pen, who, [0, -4 + bob * 0.5], [0, 20], 21);
  const hands = { calm: [[-24, -10], [14, 14]], joy: [[-16, -43 + bob], [25, -34 + bob]], worry: [[-24, -8], [17, -21]], gasp: [[-24, -10], [12, -14]] }[mood];
  const elbows = { calm: [[-25, 8], [24, 8]], joy: [[-27, -18], [30, -14]], worry: [[-26, 8], [29, -4]], gasp: [[-26, 8], [27, 2]] }[mood];
  const arm = (i) => {
    tube(pen, [[i === 0 ? -18 : 18, -2 + bob * 0.5], elbows[i], hands[i]], who.coat, 11);
    drawMitten(pen, ...hands[i], who.mitten, 6);
  };
  arm(0);
  if (mood === 'calm' || mood === 'joy') arm(1);
  pen.save();
  pen.translate(-2, -31 + bob);
  pen.rotate(mood === 'worry' ? 0.1 : isGlad ? -0.1 : 0);
  drawHead(pen, who, mood, [-0.7, 0.35], clock);
  pen.restore();
  // At bad news one hand goes to the cheek, in front of the face.
  if (mood === 'worry' || mood === 'gasp') arm(1);
}
