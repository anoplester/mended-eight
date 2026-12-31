// What no other rink has: the bench in the corner of the roof where the eight are mended. A cracked stone stands in
// the clamp with steel staples across it, and beside it a jar holds every chip knocked off the eight that has not
// been ground away. The roof's cat sleeps on the end of the bench and wakes when granite flies.
import { snowAlong } from './where-things-go-on-screen.js';

const BENCH = { x: 1098, y: 668, width: 158, height: 24 };
const JAR_HOLDS = 24;
const LINE = '#1d1524';

/** Smaller than life by this much, from its near right corner, to stand clear of the ice. */
const FITS = 0.86;

export function drawMendingBench(pen, clock, mood, granite) {
  const { x, y, width, height } = BENCH;
  pen.save();
  pen.translate((x + width) * (1 - FITS), (y + height) * (1 - FITS));
  pen.scale(FITS, FITS);
  pen.fillStyle = 'rgba(40,36,90,.45)';
  pen.beginPath();
  pen.ellipse(x + width / 2 + 6, y + height + 2, width / 2 + 6, 8, 0, 0, 7);
  pen.fill();
  drawCrackedStone(pen, x + 32, y - 11);
  drawJar(pen, x + 82, y, Math.min(1, granite / JAR_HOLDS));
  pen.fillStyle = LINE;
  pen.fillRect(x - 2, y - 2, width + 4, height + 2);
  const wood = pen.createLinearGradient(0, y, 0, y + height);
  wood.addColorStop(0, '#c98a4e');
  wood.addColorStop(0.35, '#8a5530');
  wood.addColorStop(1, '#5b3520');
  pen.fillStyle = wood;
  pen.fillRect(x, y, width, height - 2);
  snowAlong(pen, x + 58, y + height - 1, 60, 4);
  drawCat(pen, x + 128, y - 1, clock, mood);
  pen.restore();
}

function drawCrackedStone(pen, x, y) {
  // The clamp's two jaws.
  pen.fillStyle = LINE;
  pen.fillRect(x - 32, y - 13, 9, 26);
  pen.fillRect(x + 23, y - 13, 9, 26);
  pen.fillStyle = '#8f9ab2';
  pen.fillRect(x - 30, y - 11, 5, 23);
  pen.fillRect(x + 25, y - 11, 5, 23);
  pen.fillStyle = LINE;
  disc(pen, x, y, 25);
  pen.fillStyle = '#a89c90';
  disc(pen, x, y, 22);
  pen.fillStyle = '#ffab2e';
  disc(pen, x, y, 11);
  pen.strokeStyle = LINE;
  pen.lineWidth = 3;
  pen.beginPath();
  for (const [px, py] of [[-9, -20], [-3, -9], [-7, 1], [4, 9], [1, 20]]) pen.lineTo(x + px, y + py);
  pen.stroke();
  for (const [px, py, lean] of [[-4, -12, 0.3], [-2, 5, -0.5]]) {
    pen.save();
    pen.translate(x + px, y + py);
    pen.rotate(lean);
    pen.strokeStyle = LINE;
    pen.lineWidth = 6;
    pen.strokeRect(-8, -1, 16, 2);
    pen.strokeStyle = '#f2f5ff';
    pen.lineWidth = 3;
    pen.strokeRect(-8, -1, 16, 2);
    pen.restore();
  }
}

function drawJar(pen, x, ground, full) {
  const [wide, high] = [32, 42];
  const top = ground - high;
  pen.fillStyle = LINE;
  pen.beginPath();
  pen.roundRect(x - wide / 2 - 2, top - 2, wide + 4, high + 3, 6);
  pen.fill();
  pen.fillStyle = '#a9c4e0';
  pen.beginPath();
  pen.roundRect(x - wide / 2, top, wide, high, 5);
  pen.fill();
  // The chips lie in rows, pale side and dark side.
  const chips = Math.round(full * 20);
  for (let i = 0; i < chips; i += 1) {
    const [px, py] = [x - 11 + (i % 4) * 7.2 + (Math.floor(i / 4) % 2) * 1.6, ground - 5 - Math.floor(i / 4) * 7];
    pen.fillStyle = i % 3 ? '#6d6470' : '#fff6e6';
    pen.beginPath();
    for (const [dx, dy] of [[-4, 3], [-2, -4], [3, -3], [4.5, 3]]) pen.lineTo(px + dx, py + dy);
    pen.fill();
  }
  pen.fillStyle = 'rgba(255,255,255,.55)';
  pen.fillRect(x - wide / 2 + 3, top + 5, 3, high - 11);
  pen.fillStyle = LINE;
  pen.fillRect(x - wide / 2 - 3, top - 7, wide + 6, 9);
  pen.fillStyle = '#d2402f';
  pen.fillRect(x - wide / 2 - 1, top - 5, wide + 2, 5);
}

/** Curled up and breathing; sits up with its tail out when a hard hit rings. */
function drawCat(pen, x, ground, clock, mood) {
  const isUp = mood === 'gasp' || mood === 'cheer';
  const breath = 0.8 * Math.sin(clock * 1.7);
  pen.fillStyle = '#2c2430';
  pen.strokeStyle = '#2c2430';
  pen.lineCap = 'round';
  pen.lineWidth = 6;
  pen.beginPath();
  if (isUp) {
    pen.moveTo(x + 12, ground - 5);
    pen.quadraticCurveTo(x + 28, ground - 10, x + 22, ground - 34);
  } else {
    pen.moveTo(x + 18, ground - 6);
    pen.quadraticCurveTo(x + 4, ground + 1, x - 12, ground - 4);
  }
  pen.stroke();
  pen.beginPath();
  if (isUp) pen.ellipse(x + 2, ground - 14, 13, 15, 0, 0, 7);
  else pen.ellipse(x + 2, ground - 10 - breath / 2, 21, 11 + breath, 0, 0, 7);
  pen.fill();
  const [hx, hy] = isUp ? [x - 3, ground - 33] : [x - 14, ground - 12];
  disc(pen, hx, hy, 9.5);
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(hx + side * 9, hy - 2);
    pen.lineTo(hx + side * 9, hy - 16);
    pen.lineTo(hx + side * 1, hy - 8);
    pen.fill();
  }
  pen.fillStyle = '#ffab2e';
  if (isUp) for (const side of [-1, 1]) disc(pen, hx + side * 4, hy - 1, 2.6);
  else for (const side of [-1, 1]) pen.fillRect(hx + side * 4 - 2.5, hy, 5, 1.8);
  // A scrap of the club's scarf round its neck.
  if (isUp) pen.fillRect(hx - 8, hy + 8, 16, 4);
}

function disc(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}
