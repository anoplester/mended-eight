// What the wind moves: strings of lamps along the boards round the ice, seen from above, and their light on it.
import { ball, softRound } from './painted-in-warm-light.js';
import { HOUSE } from './where-things-go-on-screen.js';

const FAR = 11;
const RIGHT = HOUSE.x + HOUSE.width;
/** Where each lamp hangs in still air: along the far boards, then down the end of the sheet. */
export const LAMPS = [
  ...Array.from({ length: FAR }, (_, i) => ({ x: 24 + i * 100, y: HOUSE.y - 8 + 1.5 * Math.sin(i * 2.1) })),
  ...Array.from({ length: 5 }, (_, i) => ({ x: RIGHT + 6 + Math.sin(i * 1.7), y: HOUSE.y + 58 + i * 110 })),
];

export function drawLamps(pen, clock) {
  // A gust runs along the string, so each lamp swings a little after the one before.
  const now = LAMPS.map(({ x, y }, i) => {
    const swing = Math.sin(clock * 1.5 - i * 0.7) + 0.5 * Math.sin(clock * 0.63 - i * 0.4);
    return { x: x + (i < FAR ? 4 : 1.5) * swing, y: y + (i < FAR ? 1.5 : 4) * Math.cos(clock * 1.5 - i * 0.7) };
  });
  pen.strokeStyle = 'rgba(64,30,28,.75)';
  pen.lineWidth = 1.6;
  pen.beginPath();
  now.forEach((lamp, i) => {
    if (i === 0 || i === FAR) pen.moveTo(...(i === 0 ? [-20, HOUSE.y - 8] : [RIGHT + 6, HOUSE.y - 8]));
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
    ball(pen, x, y, 5, 5.4, '#ffe6a0', { edge: 0 });
    pen.fillStyle = '#fffdf2';
    pen.beginPath();
    pen.arc(x - 0.6, y - 0.8, 2.8, 0, 7);
    pen.fill();
  });
}

/** Wet light on polished ice: a soft glow under each lamp that sways and flickers with it. Under everything that slides. */
export function drawLampShine(pen, clock) {
  pen.save();
  pen.beginPath();
  pen.rect(HOUSE.x, HOUSE.y, HOUSE.width, HOUSE.height);
  pen.clip();
  LAMPS.forEach(({ x, y }, i) => {
    const isFar = i < FAR;
    const bright = 0.85 + 0.15 * Math.sin(clock * 2.3 + i * 2.7);
    const sway = 7 * Math.sin(clock * 1.5 - i * 0.7);
    pen.save();
    pen.translate(isFar ? x + sway : RIGHT, isFar ? HOUSE.y : y + sway);
    pen.globalAlpha = 0.3 * bright;
    pen.drawImage(softRound('glow', 4 / 112, [[0, 'rgba(255,236,190,.6)'], [0.45, 'rgba(255,214,150,.25)'], [1, 'rgba(255,200,130,0)']]), -112, -112, 224, 224);
    pen.restore();
    // The lamp itself in the polish: a long soft smear towards us that breaks up as it goes.
    pen.save();
    pen.translate((isFar ? x : RIGHT - 26) + 0.4 * sway, isFar ? HOUSE.y + 58 : y + 24);
    pen.scale(isFar ? 11 : 8, isFar ? 50 : 38);
    pen.globalAlpha = bright;
    pen.drawImage(softRound('smear', 0, [[0, 'rgba(255,226,160,.6)'], [0.5, 'rgba(255,220,160,.24)'], [1, 'rgba(255,220,160,0)']]), -1, -1, 2, 2);
    pen.restore();
  });
  pen.restore();
}
