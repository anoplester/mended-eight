// Two sweepers for each side, one with a braid. They walk with the
// stone and scrub the ice just ahead of it, throwing their shoulders into every stroke. As they tire the strokes
// slow, their heads drop, they puff, and between stones they lean on their brooms.
import { FRESH_ENERGY, sweepStrength } from '../sweeping/sweeping-bends-the-line.js';
import { HOUSE, inHouse } from './where-things-go-on-screen.js';
import { inside } from './stones-show-their-number-and-chips.js';
import { drawSweeperFromAbove } from './a-sweeper-seen-from-above.js';

/** Broom pads, in each side's colour. */
const PADS = ['#ffab2e', '#a765ff'];
/** Metres: where each stands and scrubs, ahead of the stone and to its side. */
const PAIR = [
  { side: -1, scrubs: 0.33, wearsBraid: false },
  { side: 1, scrubs: 0.47, wearsBraid: true },
];
const STROKES_A_SECOND = 3.4;
const STROKE_REACHES = 0.2;
/** Pixels for each unit of the figure below, by how close the camera is: no taller than they need to be to read as people. */
const grownUp = () => (HOUSE.scale / 118) * 1.03;
/** Metres round the middle of a sweeper that the coat, the hat and the boots take up. */
const BODY = 0.24;
/** Where one may stand while the pair is at work: metres ahead of the stone, and to its side. The first that is clear is taken. */
const PLACES = [0.55, 0.7, 0.85, 1].flatMap((aside) => [0.42, 0.6, 0.25, 0.78, 0.05, -0.15].map((ahead) => ({ ahead, aside })));
/** How fast they walk over to a better place, as a share each second. */
const WALKS_OVER = 5;
const standing = new WeakMap();

/** How tired a pair looks, 0 to 1, from the strength it has left. */
const wearinessAt = (energy) => Math.max(0, Math.min(1, (0.75 - energy) / 0.6));

/** How much a body standing here would hide: stones, the two paths and their rings, and the button. */
function hides(at, clearOf) {
  return clearOf.reduce((sum, [x, y, radius]) => sum + Math.max(0, radius + BODY - Math.hypot(at.x - x, at.y - y)), 0);
}

/** Each sweeper keeps to a side of the stone and stands where nothing is hidden, stepping over as the stone moves on. */
function placeThePair(slide, clearOf, seconds) {
  const known = standing.get(slide);
  const passed = known ? Math.max(0, seconds - known.seconds) : 0;
  const wanted = PAIR.map(({ side }) => {
    const places = PLACES.map((place) => ({ ...place, hidden: hides(along(slide.stone, slide.heading, place.ahead, side * place.aside), clearOf) }));
    return places.find(({ hidden }) => hidden === 0) ?? places.reduce((a, b) => (b.hidden < a.hidden ? b : a));
  });
  const share = 1 - Math.exp(-passed * WALKS_OVER);
  const now = known ? known.pair.map((was, i) => ({ ahead: was.ahead + (wanted[i].ahead - was.ahead) * share, aside: was.aside + (wanted[i].aside - was.aside) * share })) : wanted;
  standing.set(slide, { pair: now, seconds });
  return now;
}

/**
 * `reach` is 0 with the brooms up and 1 with them down on the ice. `clearOf` lists the places on the ice nobody may
 * stand on: [x, y, radius] in metres. Answers where the two stand on
 * screen, and how wide they are.
 */
export function drawSweepersAtWork(pen, slide, energy, seconds, clearOf = []) {
  const { stone, heading, reach } = slide;
  const pair = placeThePair(slide, clearOf, seconds);
  const strength = sweepStrength(true, energy * FRESH_ENERGY);
  const reachesNow = 1 - 0.45 * wearinessAt(energy);
  const places = [];
  inside(pen, HOUSE, () => {
    if (reach > 0.4) drawSpray(pen, stone, heading, reach * strength, seconds);
    for (const [i, one] of PAIR.entries()) {
      const beat = seconds * STROKES_A_SECOND * (0.35 + 0.65 * strength) * 2 * Math.PI + i * Math.PI;
      // Tired arms make short strokes as well as slow ones.
      const stroke = Math.sin(beat) * reach * reachesNow;
      const aside = one.side * pair[i].aside;
      const at = along(stone, heading, pair[i].ahead, aside);
      const padAt = (push) => along(stone, heading, one.scrubs + (1 - reach) * 0.15, push * STROKE_REACHES + aside * (1 - reach) * 0.6);
      // The whole body goes with the stroke, less so when tired.
      const body = along(at, heading, 0, stroke * 0.09 * strength);
      const trail = reach > 0.4 ? [1, 2, 3, 4, 5].map((late) => padAt(Math.sin(beat - late * 0.34) * reach * reachesNow)) : [];
      drawSweeper(pen, body, padAt(stroke), stone.team, one.wearsBraid, { heading, seconds, reach, weariness: wearinessAt(energy), trail, beat });
      places.push([...inHouse(at.x, at.y), 30 * grownUp()]);
    }
  });
  return places;
}

/** Does any of these places on the ice lie where this side's pair would wait? */
export function isWaitingPlaceNear(team, places) {
  const edge = HOUSE.height / 2 / HOUSE.scale - 0.7;
  return places.some(({ x, y }) => x > HOUSE.fromX && x < HOUSE.fromX + 1.5 && (team === 0 ? y : -y) > edge);
}

/** Waiting for the next stone at the edge of the ice, brooms in hand; a tired pair hangs over them. */
export function drawSweepersWaiting(pen, team, clock, energy) {
  const weariness = wearinessAt(energy);
  const sign = team === 0 ? 1 : -1;
  const y = sign * (HOUSE.height / 2 / HOUSE.scale - 0.28);
  inside(pen, HOUSE, () => {
    for (const [i, { wearsBraid }] of PAIR.entries()) {
      const x = HOUSE.fromX + 0.35 + i * 0.7;
      const breathes = (0.012 + 0.02 * weariness) * Math.sin(clock * (1.3 + 2 * weariness) + i * 2);
      const pad = { x: x + 0.33 - 0.08 * weariness, y: y - sign * 0.13 };
      drawSweeper(pen, { x, y: y + breathes }, pad, team, wearsBraid, { heading: { x: 1, y: 0 }, seconds: clock, reach: 0, weariness, trail: [], beat: clock, isStill: true });
    }
  });
}

const along = ({ x, y }, heading, ahead, aside) => ({ x: x + heading.x * ahead - heading.y * aside, y: y + heading.y * ahead + heading.x * aside });

function drawSweeper(pen, at, pad, team, wearsBraid, { heading, seconds, reach, weariness, trail, beat, isStill = false }) {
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
    pen.globalAlpha = 0.4 - late * 0.07;
    drawBroomHead(pen, ...inHouse(spot.x, spot.y), lean, size, PADS[team]);
  });
  pen.globalAlpha = 1;
  drawHandle(pen, x, y, px, py, size);
  drawBroomHead(pen, px, py, lean, size, PADS[team]);

  pen.save();
  pen.translate(x, y);
  pen.rotate(facing);
  pen.scale(size, size);
  // The gloves stay on the handle, however near the pad comes.
  const hands = Math.min(33, Math.hypot(px - x, py - y) / size - 6);
  drawSweeperFromAbove(pen, team, { lunge: reach, weary: weariness, beat, seconds, hands, isStill, wearsBraid });
  pen.restore();
  if (reach > 0.4 && weariness < 0.7) drawEffort(pen, x, y, facing, size, beat, 1 - weariness);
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
  for (const around of [1.75, 2.1, -1.75, -2.1]) line(pen, Math.cos(around) * 28, Math.sin(around) * 28, Math.cos(around) * 38, Math.sin(around) * 38);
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
    // White shavings, every third one in blue shade so they show on white ice too.
    pen.fillStyle = i % 3 === 0 ? `rgba(74,132,196,${0.75 * (1 - age) * strength})` : `rgba(255,255,255,${(1 - age) * strength})`;
    disc(pen, ...inHouse(x, y), 2.6 + 5 * (1 - age) * ((i % 4) / 3 + 0.35));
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
