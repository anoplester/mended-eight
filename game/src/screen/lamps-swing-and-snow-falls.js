// What the wind moves: strings of lamps along two sides of the ice, and light snow over the city. The snow never
// falls across the ice, so nothing hides a stone.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { HOUSE, PICTURE } from './where-things-go-on-screen.js';

const FAR = 14;
/** Where each lamp hangs in still air: along the far side, then five behind the house. */
export const LAMPS = [
  ...Array.from({ length: FAR }, (_, i) => ({ x: 20 + i * 95, y: HOUSE.y - 1 + 4 * Math.sin(i * 2.1) })),
  ...Array.from({ length: 5 }, (_, i) => ({ x: HOUSE.width - 4 + 2 * Math.sin(i * 1.7), y: 160 + i * 122 })),
];
const FLAKES = 60;

export function drawLamps(pen, clock) {
  // A gust runs along the string, so each lamp swings a little after the one before.
  const now = LAMPS.map(({ x, y }, i) => {
    const swing = Math.sin(clock * 1.5 - i * 0.7) + 0.5 * Math.sin(clock * 0.63 - i * 0.4);
    return { x: x + (i < FAR ? 6 : 2.5) * swing, y: y + (i < FAR ? 1.5 : 3) * Math.cos(clock * 1.5 - i * 0.7) };
  });
  pen.strokeStyle = '#1d1524';
  pen.lineWidth = 2;
  pen.beginPath();
  now.forEach((lamp, i) => {
    if (i === 0 || i === FAR) return pen.moveTo(i === 0 ? -20 : HOUSE.width, i === 0 ? HOUSE.y - 8 : HOUSE.y);
    const last = now[i - 1];
    pen.lineTo(last.x, last.y - 6);
    pen.quadraticCurveTo((last.x + lamp.x) / 2, (last.y + lamp.y) / 2 + (i < FAR ? 7 : 0), lamp.x, lamp.y - 6);
  });
  pen.stroke();
  now.forEach(({ x, y }, i) => {
    const bright = 0.85 + 0.15 * Math.sin(clock * 2.3 + i * 2.7);
    const glow = pen.createRadialGradient(x, y, 1, x, y, 30);
    glow.addColorStop(0, `rgba(255,214,130,${0.85 * bright})`);
    glow.addColorStop(0.35, `rgba(255,180,90,${0.32 * bright})`);
    glow.addColorStop(1, 'rgba(255,170,80,0)');
    pen.fillStyle = glow;
    pen.fillRect(x - 30, y - 30, 60, 60);
    pen.fillStyle = '#fff6d8';
    pen.beginPath();
    pen.arc(x, y, 5, 0, 7);
    pen.fill();
  });
}

/** Wet light on polished ice: a soft glow under each lamp that sways and flickers with it. Under everything that slides. */
export function drawLampShine(pen, clock) {
  pen.save();
  pen.beginPath();
  pen.rect(HOUSE.x, HOUSE.y, HOUSE.width, HOUSE.height);
  pen.clip();
  pen.globalCompositeOperation = 'soft-light';
  LAMPS.forEach(({ x, y }, i) => {
    const isFar = i < FAR;
    const bright = 0.85 + 0.15 * Math.sin(clock * 2.3 + i * 2.7);
    const sway = 7 * Math.sin(clock * 1.5 - i * 0.7);
    pen.save();
    pen.translate(isFar ? x + sway : HOUSE.width - 74, isFar ? HOUSE.y + 92 : y + sway);
    pen.scale(isFar ? 0.36 : 1, isFar ? 1 : 0.36);
    const glow = pen.createRadialGradient(0, 0, 4, 0, 0, 112);
    glow.addColorStop(0, `rgba(255,236,190,${0.95 * bright})`);
    glow.addColorStop(0.45, `rgba(255,214,150,${0.45 * bright})`);
    glow.addColorStop(1, 'rgba(255,200,130,0)');
    pen.fillStyle = glow;
    pen.fillRect(-112, -112, 224, 224);
    pen.restore();
  });
  pen.restore();
}

let flakes = null;

export function drawSnow(pen, clock) {
  if (flakes === null) {
    const luck = luckFromSeed(24);
    flakes = Array.from({ length: FLAKES }, () => ({ x: luck(), y: luck(), size: 1.2 + 1.9 * luck(), falls: 26 + 30 * luck(), drifts: luck() * 7 }));
  }
  pen.save();
  pen.beginPath();
  pen.rect(0, 0, PICTURE.width, HOUSE.y - 8);
  pen.clip();
  pen.fillStyle = 'rgba(255,255,255,.85)';
  for (const { x, y, size, falls, drifts } of flakes) {
    const across = (x * PICTURE.width + clock * 9 + 9 * Math.sin(clock * 0.9 + drifts)) % PICTURE.width;
    pen.beginPath();
    pen.arc(across, (y * HOUSE.y + clock * falls) % HOUSE.y, size, 0, 7);
    pen.fill();
  }
  pen.restore();
}
