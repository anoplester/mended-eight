// Two sweepers for each side, seen from above. They walk with the stone, scrub the ice just ahead of it
// while it is swept, slower as they tire, and step aside when they are idle or near the button.
import { FRESH_ENERGY, sweepStrength } from '../sweeping/sweeping-bends-the-line.js';
import { HOUSE, inHouse } from './where-things-go-on-screen.js';
import { inside } from './stones-show-their-number-and-chips.js';

const JACKETS = [
  { jacket: '#ff9d1f', shade: '#b35a08', hat: '#d2402f', pom: '#fff1d2' },
  { jacket: '#8a4be8', shade: '#48209a', hat: '#46c0cf', pom: '#ffffff' },
];
/** Metres: where each stands and scrubs, ahead of the stone and to its side. */
const PAIR = [
  { side: -1, ahead: 0.42, scrubs: 0.29 },
  { side: 1, ahead: 0.62, scrubs: 0.42 },
];
const SCRUBBING_ASIDE = 0.66;
const WALKING_ASIDE = 0.98;
const CLEAR_OF_BUTTON = 0.56;
/** Shoulders about half a metre across, true to the sheet. */
const GROWN_UP = 1.36;
const STROKES_A_SECOND = 3.4;

/** `reach` is 0 with the brooms up and 1 with them down on the ice. Answers where the two stand on screen, and how wide they are. */
export function drawSweepersAtWork(pen, { stone, heading, reach }, energy, seconds) {
  const strength = sweepStrength(true, energy * FRESH_ENERGY);
  const places = [];
  inside(pen, HOUSE, () => {
    if (reach > 0.4) drawSpray(pen, stone, heading, reach * strength, seconds);
    for (const [i, one] of PAIR.entries()) {
      const stroke = Math.sin(seconds * STROKES_A_SECOND * (0.35 + 0.65 * strength) * 2 * Math.PI + i * Math.PI) * reach;
      let aside = one.side * (WALKING_ASIDE + (SCRUBBING_ASIDE - WALKING_ASIDE) * reach);
      let at = along(stone, heading, one.ahead, aside);
      while (Math.hypot(at.x, at.y) < CLEAR_OF_BUTTON) at = along(stone, heading, one.ahead, (aside += one.side * 0.05));
      const pad = along(stone, heading, one.scrubs + (1 - reach) * 0.15, stroke * 0.12 + aside * (1 - reach) * 0.72);
      drawSweeper(pen, at, pad, JACKETS[stone.team], heading, seconds, reach);
      places.push([...inHouse(at.x, at.y), 28]);
    }
  });
  return places;
}

/** Waiting for the next stone, brooms in hand, out of the way at the near side of the ice. */
export function drawSweepersWaiting(pen, team, clock) {
  const place = team === 0 ? 2.02 : -2.0;
  for (const [i, x] of [-6.45, -5.95].entries()) {
    const sway = 0.02 * Math.sin(clock * 1.3 + i * 2);
    drawSweeper(pen, { x, y: place + sway }, { x: x + 0.34, y: place + (team === 0 ? -0.2 : 0.2) }, JACKETS[team], { x: 1, y: 0 }, 0, 0);
  }
}

const along = ({ x, y }, heading, ahead, aside) => ({ x: x + heading.x * ahead - heading.y * aside, y: y + heading.y * ahead + heading.x * aside });

function drawSweeper(pen, at, pad, { jacket, shade, hat, pom }, heading, seconds, reach) {
  const [x, y] = inHouse(at.x, at.y);
  const [px, py] = inHouse(pad.x, pad.y);
  const facing = Math.atan2(py - y, px - x);
  const lean = Math.atan2(heading.y, heading.x);
  // Long evening shadow.
  pen.fillStyle = 'rgba(28,24,72,.3)';
  pen.beginPath();
  pen.ellipse(x + 17, y + 13, 34, 23, 0.5, 0, 7);
  pen.fill();
  // Broom: handle and a wide head across the stone's path.
  pen.save();
  pen.lineCap = 'round';
  pen.strokeStyle = 'rgba(28,24,72,.3)';
  pen.lineWidth = 4;
  line(pen, x + 6, y + 6, px + 4, py + 5);
  pen.strokeStyle = '#2a1b16';
  pen.lineWidth = 5.5;
  line(pen, x, y, px, py);
  pen.strokeStyle = '#ffe0a3';
  pen.lineWidth = 3;
  line(pen, x, y, px, py);
  pen.translate(px, py);
  pen.rotate(lean);
  pen.fillStyle = '#1d1524';
  pen.beginPath();
  pen.roundRect(-7, -17, 14, 34, 3);
  pen.fill();
  pen.fillStyle = jacket;
  pen.fillRect(-4, -14, 8, 28);
  pen.restore();

  pen.save();
  pen.translate(x, y);
  pen.rotate(facing);
  pen.scale(GROWN_UP, GROWN_UP);
  // Boots stride with the stone.
  const stride = Math.sin(seconds * 7) * 5 * (0.4 + reach * 0.6);
  pen.fillStyle = '#1d1524';
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.ellipse(-5 + side * stride, side * 7, 9, 5, 0, 0, 7);
    pen.fill();
  }
  // Arms out to the handle, then shoulders, then the hat.
  pen.strokeStyle = '#1d1524';
  pen.lineCap = 'round';
  pen.lineWidth = 11;
  line(pen, 2, -12, 20, -2);
  line(pen, 2, 12, 15, 2);
  pen.strokeStyle = shade;
  pen.lineWidth = 8;
  line(pen, 2, -12, 20, -2);
  line(pen, 2, 12, 15, 2);
  // Mittens on the handle.
  pen.fillStyle = pom;
  for (const [hx, hy] of [[21, -1], [15, 1]]) {
    pen.beginPath();
    pen.arc(hx, hy, 4, 0, 7);
    pen.fill();
  }
  const cloth = pen.createLinearGradient(-8, -20, 8, 20);
  cloth.addColorStop(0, jacket);
  cloth.addColorStop(1, shade);
  pen.fillStyle = cloth;
  pen.strokeStyle = '#1d1524';
  pen.lineWidth = 2.5;
  pen.beginPath();
  pen.ellipse(-1, 0, 11.5, 18.5, 0, 0, 7);
  pen.fill();
  pen.stroke();
  pen.fillStyle = hat;
  pen.beginPath();
  pen.arc(3, 0, 10.5, 0, 7);
  pen.fill();
  pen.stroke();
  pen.fillStyle = pom;
  pen.beginPath();
  pen.arc(2, 0, 4.4, 0, 7);
  pen.fill();
  pen.restore();
}

/** Ice dust thrown forward and out from the brooms. */
function drawSpray(pen, stone, heading, strength, seconds) {
  for (let i = 0; i < 90; i += 1) {
    const age = (seconds * 2.6 + i * 0.381) % 1;
    const side = i % 2 === 0 ? -1 : 1;
    const spread = 0.1 + ((i * 7) % 11) / 11;
    const [x, y] = inHouse(...Object.values(along(stone, heading, 0.44 + age * 0.62 * spread, side * (0.06 + age * 0.62 * spread))));
    pen.fillStyle = `rgba(255,255,255,${0.95 * (1 - age) * strength})`;
    pen.beginPath();
    pen.arc(x, y, 1.8 + 3.6 * (1 - age) * ((i % 3) / 2 + 0.4), 0, 7);
    pen.fill();
  }
}

function line(pen, x0, y0, x1, y1) {
  pen.beginPath();
  pen.moveTo(x0, y0);
  pen.lineTo(x1, y1);
  pen.stroke();
}
