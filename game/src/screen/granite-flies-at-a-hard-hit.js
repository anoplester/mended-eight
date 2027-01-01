// The moment a stone chips: a flash, sparks and dust. The pieces that stay are drawn by loose-chips-on-the-ice.js.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { HOUSE, inHouse } from './where-things-go-on-screen.js';
import { DRAWN_RADIUS, placeStones } from './bigger-stones-that-touch-truly.js';
import { inside } from './stones-show-their-number-and-chips.js';

const SPARKS_FOR = 0.5;
const DUST_FOR = 0.6;
const FLASH = 130;

/** The flash lies on the ice, so it is drawn under the stones. */
export function drawFlash(pen, { x, y, age }) {
  if (age >= SPARKS_FOR) return;
  const [cx, cy] = inHouse(x, y);
  inside(pen, HOUSE, () => {
    const left = 1 - age / SPARKS_FOR;
    const flash = pen.createRadialGradient(cx, cy, 2, cx, cy, FLASH);
    flash.addColorStop(0, `rgba(255,252,230,${left})`);
    flash.addColorStop(0.4, `rgba(255,200,90,${0.85 * left})`);
    flash.addColorStop(1, 'rgba(255,140,40,0)');
    pen.fillStyle = flash;
    pen.fillRect(cx - FLASH, cy - FLASH, 2 * FLASH, 2 * FLASH);
  });
}

/** The part of a drawn stone that holds its number, as a share of its radius. */
const NUMBER_TAKES = 0.7;

/** Everywhere but on the numbers, and on no part of the stone thrown: the way round the circles is the other way than round the edge, so they are left out. */
export function keepOffTheNumbers(pen, stones) {
  pen.beginPath();
  pen.rect(HOUSE.x, HOUSE.y, HOUSE.width, HOUSE.height);
  for (const { stone, x, y } of placeStones(stones)) {
    const [cx, cy] = inHouse(x, y);
    const hole = (stone.isThrown ? 1 : NUMBER_TAKES) * DRAWN_RADIUS * HOUSE.scale;
    pen.moveTo(cx + hole, cy);
    pen.arc(cx, cy, hole, 0, 2 * Math.PI, true);
  }
  pen.clip();
}

/** Sparks and dust, over everything but the stones' numbers. */
export function drawFlyingGranite(pen, { x, y, age, speed }, stones) {
  const [cx, cy] = inHouse(x, y);
  const luck = luckFromSeed(Math.round((x + 9) * 1000));
  inside(pen, HOUSE, () => {
    keepOffTheNumbers(pen, stones);
    for (let i = 0; i < 34; i += 1) {
      const around = luck() * 2 * Math.PI;
      const fast = 0.35 + luck() * 0.65;
      const long = 14 + luck() * 22;
      if (age >= SPARKS_FOR) continue;
      const out = 24 + 620 * fast * age * (speed / 2);
      pen.strokeStyle = i % 3 ? '#ffd070' : '#ff7a2a';
      pen.globalAlpha = 1 - age / SPARKS_FOR;
      pen.lineWidth = 3;
      pen.beginPath();
      pen.moveTo(cx + Math.cos(around) * out, cy + Math.sin(around) * out);
      pen.lineTo(cx + Math.cos(around) * (out + long), cy + Math.sin(around) * (out + long));
      pen.stroke();
      pen.globalAlpha = 1;
    }
    // Dust thrown out by the hit, gone in a moment: nothing stays on the ice but the pieces themselves.
    if (age >= DUST_FOR) return;
    // Fast at first: at the very moment of the hit it is already in the air.
    const slid = 1 - Math.exp(-age * 22);
    pen.globalAlpha = 1 - age / DUST_FOR;
    for (let i = 0; i < 26; i += 1) {
      const around = luck() * 2 * Math.PI;
      const out = 32 + (40 + luck() * 110) * slid;
      const size = 4 + luck() * 5;
      pen.fillStyle = i % 2 ? '#8b8391' : '#4f4a5c';
      // A splinter, each lying its own way.
      pen.beginPath();
      for (const [turn, far] of [[0, 1], [1.9, 0.6], [3.4, 0.9], [4.7, 0.5]]) pen.lineTo(cx + Math.cos(around) * out + Math.cos(turn + i) * far * size, cy + Math.sin(around) * out + Math.sin(turn + i) * far * size);
      pen.fill();
    }
    pen.globalAlpha = 1;
  });
}
