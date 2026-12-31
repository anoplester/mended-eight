// What the wind moves: strings of lamps along two sides of the ice, light snow over the city and the roof,
// and smoke from the chimney. The snow never falls across the ice, so nothing hides a stone.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { HOUSE, PICTURE, PLANK } from './where-things-go-on-screen.js';

/** Where each lamp hangs in still air: twelve along the far side, then five behind the house. */
export const LAMPS = [
  ...Array.from({ length: 12 }, (_, i) => ({ x: 34 + i * 96, y: 100 + 7 * Math.sin(i * 2.1) })),
  ...Array.from({ length: 5 }, (_, i) => ({ x: HOUSE.width + 3 + 4 * Math.sin(i * 1.7), y: 186 + i * 116 })),
];
const FLAKES = 90;

export function drawLamps(pen, clock) {
  // A gust runs along the string, so each lamp swings a little after the one before.
  const now = LAMPS.map(({ x, y }, i) => {
    const swing = Math.sin(clock * 1.5 - i * 0.7) + 0.5 * Math.sin(clock * 0.63 - i * 0.4);
    return { x: x + (i < 12 ? 6 : 2.5) * swing, y: y + (i < 12 ? 1.5 : 3) * Math.cos(clock * 1.5 - i * 0.7) };
  });
  pen.strokeStyle = '#1d1524';
  pen.lineWidth = 2;
  pen.beginPath();
  now.forEach((lamp, i) => {
    if (i === 0 || i === 12) return pen.moveTo(i === 0 ? -20 : HOUSE.width + 10, i === 0 ? 92 : 112);
    const last = now[i - 1];
    pen.lineTo(i === 13 ? HOUSE.width + 6 : last.x, last.y - 6);
    pen.quadraticCurveTo((last.x + lamp.x) / 2, (last.y + lamp.y) / 2 + (i < 12 ? 7 : 0), lamp.x, lamp.y - 6);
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
    const isFar = i < 12;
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
  const roofFrom = HOUSE.x + HOUSE.width + 12;
  pen.save();
  pen.beginPath();
  pen.rect(0, 0, PICTURE.width, HOUSE.y - 8);
  pen.rect(roofFrom, 0, PICTURE.width - roofFrom, PLANK.y);
  pen.clip();
  pen.fillStyle = 'rgba(255,255,255,.85)';
  for (const [i, { x, y, size, falls, drifts }] of flakes.entries()) {
    // Two thirds over the roof, the rest over the city.
    const [left, wide, high] = i % 3 ? [roofFrom, PICTURE.width - roofFrom, PLANK.y] : [0, PICTURE.width, HOUSE.y];
    const across = (x * wide + clock * 9 + 9 * Math.sin(clock * 0.9 + drifts)) % wide;
    pen.beginPath();
    pen.arc(left + across, (y * high + clock * falls) % high, size, 0, 7);
    pen.fill();
  }
  pen.restore();
}

export function drawSmoke(pen, clock) {
  for (let i = 0; i < 7; i += 1) {
    const age = (clock * 0.16 + i / 7) % 1;
    pen.fillStyle = `rgba(214,204,232,${0.34 * (1 - age) * Math.min(1, age * 8)})`;
    pen.beginPath();
    pen.arc(1206 + age * 46 + 9 * Math.sin(i * 2 + clock * 0.7), 412 - age * 150, 9 + age * 24, 0, 7);
    pen.fill();
  }
}
