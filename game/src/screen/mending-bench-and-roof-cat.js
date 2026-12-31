// What no other rink has: the bench where the eight are mended, seen from above like everything else. A cracked stone lies in
// the clamp with steel staples across it, and beside it a tray holds every chip knocked off the eight that has not been
// ground away. The roof's cat sleeps beside the bench and wakes when granite flies.
import { ROOF_EDGE } from './where-things-go-on-screen.js';

const BENCH = { x: 8, y: ROOF_EDGE.top + 12, width: 116, height: 19 };
const TRAY_HOLDS = 24;
const LINE = '#1d1524';

export function drawMendingBench(pen, clock, mood, granite) {
  const { x, y, width, height } = BENCH;
  pen.fillStyle = 'rgba(26,24,66,.5)';
  pen.fillRect(x + 4, y + 4, width, height);
  pen.fillStyle = LINE;
  pen.fillRect(x - 1.5, y - 1.5, width + 3, height + 3);
  pen.fillStyle = '#8a5a38';
  pen.fillRect(x, y, width, height);
  pen.fillStyle = 'rgba(40,20,20,.4)';
  for (const seam of [0.33, 0.66]) pen.fillRect(x, y + height * seam, width, 1.2);
  pen.fillStyle = 'rgba(255,214,150,.4)';
  pen.fillRect(x, y, width, 1.5);
  drawCrackedStone(pen, x + 21, y + height / 2);
  drawTray(pen, x + 44, y + 3, 42, height - 6, Math.min(1, granite / TRAY_HOLDS));
  // A hammer left lying.
  pen.fillStyle = '#d8b27a';
  pen.fillRect(x + 92, y + 9, 17, 2.6);
  pen.fillStyle = '#3f4357';
  pen.fillRect(x + 106, y + 5, 5, 10);
  drawCat(pen, x + width + 26, y + height / 2 - 1, clock, mood);
}

function drawCrackedStone(pen, x, y) {
  pen.fillStyle = LINE;
  pen.fillRect(x - 15, y - 6, 30, 12);
  pen.fillStyle = '#8f9ab2';
  pen.fillRect(x - 14, y - 5, 28, 10);
  pen.fillStyle = LINE;
  disc(pen, x, y, 10.5);
  pen.fillStyle = '#a89c90';
  disc(pen, x, y, 9);
  pen.fillStyle = '#ffab2e';
  disc(pen, x, y, 4.6);
  pen.strokeStyle = LINE;
  pen.lineWidth = 1.8;
  pen.beginPath();
  for (const [px, py] of [[-4, -8], [-1, -3], [-3, 1], [2, 4], [0, 9]]) pen.lineTo(x + px, y + py);
  pen.stroke();
  pen.strokeStyle = '#f2f5ff';
  for (const side of [-5, 5]) {
    pen.beginPath();
    pen.moveTo(x - 4, y + side);
    pen.lineTo(x + 4, y + side * 0.8);
    pen.stroke();
  }
}

/** The chips in rows, pale side and dark side. */
function drawTray(pen, x, y, wide, deep, full) {
  pen.fillStyle = LINE;
  pen.fillRect(x - 1.5, y - 1.5, wide + 3, deep + 3);
  pen.fillStyle = '#4d5f86';
  pen.fillRect(x, y, wide, deep);
  const chips = Math.round(full * 24);
  for (let i = 0; i < chips; i += 1) {
    const [px, py] = [x + 3.5 + Math.floor(i / 2) * 3.2, y + 3.8 + (i % 2) * 5.6];
    pen.fillStyle = i % 3 ? '#a9a2ac' : '#fff6e6';
    pen.beginPath();
    for (const [dx, dy] of [[-2, 1.6], [-1, -2], [1.6, -1.6], [2.2, 1.6]]) pen.lineTo(px + dx, py + dy);
    pen.fill();
  }
}

/** Curled up in a ring, breathing; at a hard hit it is up on its feet with its back stretched and its eyes wide. */
function drawCat(pen, x, y, clock, mood) {
  const isUp = mood === 'gasp' || mood === 'cheer';
  const breath = 0.5 * Math.sin(clock * 1.7);
  pen.fillStyle = 'rgba(24,22,62,.5)';
  pen.beginPath();
  pen.ellipse(x + 3, y + 4, isUp ? 16 : 13, isUp ? 7 : 10, 0, 0, 7);
  pen.fill();
  pen.fillStyle = '#1f1826';
  pen.strokeStyle = '#1f1826';
  pen.lineCap = 'round';
  pen.lineWidth = 4;
  pen.beginPath();
  if (isUp) {
    pen.moveTo(x - 12, y);
    pen.quadraticCurveTo(x - 22, y - 2, x - 20, y - 8 + 2 * Math.sin(clock * 9));
  } else pen.arc(x, y, 10, 0.5, 3.6);
  pen.stroke();
  pen.beginPath();
  if (isUp) pen.ellipse(x, y, 14, 6.5, 0, 0, 7);
  else pen.ellipse(x, y, 11.5 + breath, 9 + breath, 0, 0, 7);
  pen.fill();
  const [hx, hy] = isUp ? [x + 14, y] : [x + 6, y + 3];
  disc(pen, hx, hy, 5.6);
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(hx - 3, hy + side * 2);
    pen.lineTo(hx - 3.5, hy + side * 8);
    pen.lineTo(hx + 2, hy + side * 5);
    pen.fill();
  }
  pen.fillStyle = '#ffab2e';
  if (isUp) for (const side of [-1, 1]) disc(pen, hx + 2.6, hy + side * 2.4, 1.6);
  // Its scrap of the club's scarf.
  pen.fillRect(hx - 6, hy - 4, 2.4, 8);
}

function disc(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}
