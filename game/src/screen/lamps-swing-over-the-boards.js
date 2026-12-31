// What the wind moves: strings of lamps along the boards round the ice, seen from above, and their light on it.
import { HOUSE } from './where-things-go-on-screen.js';

const FAR = 11;
const RIGHT = HOUSE.x + HOUSE.width;
/** Where each lamp hangs in still air: along the far boards, then down the end of the sheet. */
export const LAMPS = [
  ...Array.from({ length: FAR }, (_, i) => ({ x: 24 + i * 100, y: HOUSE.y - 4 + 2 * Math.sin(i * 2.1) })),
  ...Array.from({ length: 5 }, (_, i) => ({ x: RIGHT + 4 + Math.sin(i * 1.7), y: HOUSE.y + 58 + i * 110 })),
];

export function drawLamps(pen, clock) {
  // A gust runs along the string, so each lamp swings a little after the one before.
  const now = LAMPS.map(({ x, y }, i) => {
    const swing = Math.sin(clock * 1.5 - i * 0.7) + 0.5 * Math.sin(clock * 0.63 - i * 0.4);
    return { x: x + (i < FAR ? 4 : 1.5) * swing, y: y + (i < FAR ? 1.5 : 4) * Math.cos(clock * 1.5 - i * 0.7) };
  });
  pen.strokeStyle = '#1d1524';
  pen.lineWidth = 2;
  pen.beginPath();
  now.forEach((lamp, i) => {
    if (i === 0 || i === FAR) pen.moveTo(...(i === 0 ? [-20, HOUSE.y - 4] : [RIGHT + 4, HOUSE.y - 4]));
    pen.lineTo(lamp.x, lamp.y);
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
    pen.arc(x, y, 4.5, 0, 7);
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
    pen.translate(isFar ? x + sway : RIGHT, isFar ? HOUSE.y : y + sway);
    const glow = pen.createRadialGradient(0, 0, 4, 0, 0, 112);
    glow.addColorStop(0, `rgba(255,236,190,${0.6 * bright})`);
    glow.addColorStop(0.45, `rgba(255,214,150,${0.25 * bright})`);
    glow.addColorStop(1, 'rgba(255,200,130,0)');
    pen.fillStyle = glow;
    pen.fillRect(-112, -112, 224, 224);
    pen.restore();
  });
  pen.restore();
}
