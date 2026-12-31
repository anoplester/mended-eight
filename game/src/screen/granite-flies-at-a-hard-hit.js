// The moment a stone chips: a flash, sparks, and broken granite skidding away over the ice.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { HOUSE, inHouse } from './where-things-go-on-screen.js';
import { DRAWN_RADIUS, placeStones } from './bigger-stones-that-touch-truly.js';
import { inside } from './stones-show-their-number-and-chips.js';

const SPARKS_FOR = 0.5;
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

/** Sparks and shards, over everything but the stones' numbers. */
export function drawFlyingGranite(pen, { x, y, age, speed }, stones) {
  const [cx, cy] = inHouse(x, y);
  const luck = luckFromSeed(Math.round((x + 9) * 1000));
  inside(pen, HOUSE, () => {
    keepOffTheNumbers(pen, stones);
    for (let i = 0; i < 34; i += 1) {
      const around = luck() * 2 * Math.PI;
      const fast = 0.35 + luck() * 0.65;
      const long = 10 + luck() * 18;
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
    // Shards slow down on the ice and lie where they stop.
    const slid = 1 - Math.exp(-age * 5);
    for (let i = 0; i < 26; i += 1) {
      const around = luck() * 2 * Math.PI;
      const out = 30 + (62 + luck() * 150) * slid;
      const size = 4 + luck() * 8;
      const spin = luck() * 6 + slid * 9;
      pen.save();
      pen.translate(cx + Math.cos(around) * out, cy + Math.sin(around) * out);
      pen.rotate(spin);
      pen.fillStyle = 'rgba(26,20,60,.35)';
      shard(pen, size, 3);
      pen.fillStyle = i % 3 === 0 ? '#fff4e2' : i % 3 === 1 ? '#8b8391' : '#4f4a5c';
      shard(pen, size, 0);
      pen.restore();
    }
  });
}

function shard(pen, size, drop) {
  pen.beginPath();
  pen.moveTo(-size + drop, -size * 0.4 + drop);
  pen.lineTo(size * 0.3 + drop, -size * 0.8 + drop);
  pen.lineTo(size + drop, size * 0.2 + drop);
  pen.lineTo(-size * 0.2 + drop, size * 0.8 + drop);
  pen.closePath();
  pen.fill();
}
