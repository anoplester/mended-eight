// What lies beyond the roof's edge: the town at night, many floors down. Lower houses with snow on their roofs and small
// lit windows down the walls that face us, streets with lamps along them, and cars that creep. All of it small, dim and
// blue with distance, so the roof is plainly high above it.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { PICTURE, PLANK, ROOF_EDGE } from './where-things-go-on-screen.js';

/** Streets that run along the picture (`y`) and across it (`x`), with the lanes of the cars on them. */
const STREETS = [
  { y: 58, wide: 17, cars: 13, speed: 17 },
  { y: 9, wide: 10, cars: 8, speed: 11 },
  { x: 1266, wide: 17, cars: 9, speed: 15 },
  { x: 1112, wide: 13, cars: 2, speed: 9 },
  { x: 62, wide: 12, cars: 2, speed: 10 },
];
/** The drop is drawn as if seen from over the middle of the ice, so walls lean away from there. */
const EYE = { x: 640, y: 420 };

const inTheDrop = (pen) => {
  pen.beginPath();
  pen.rect(0, 0, PICTURE.width, ROOF_EDGE.top);
  pen.rect(ROOF_EDGE.right, 0, PICTURE.width - ROOF_EDGE.right, PLANK.y);
  pen.clip();
};

/** The still part, painted once. */
export function paintStreets(pen) {
  pen.save();
  inTheDrop(pen);
  pen.fillStyle = '#141334';
  pen.fillRect(0, 0, PICTURE.width, PICTURE.height);
  const luck = luckFromSeed(58);
  // Blocks of houses between the streets, the far ones first.
  for (let x = -20; x < PICTURE.width; x += 46) for (const y of [-14, 31]) paintHouse(pen, x + luck() * 5, y, 36 + luck() * 8, y < 0 ? 17 : 15, 5 + luck() * 6, luck);
  for (let y = 84; y < PICTURE.height; y += 42) for (const x of [1247, 1278]) paintHouse(pen, x, y + luck() * 4, 12, 32 + luck() * 6, 4 + luck() * 4, luck);
  for (const { x, y, wide } of STREETS) {
    const [left, top, long, deep] = y === undefined ? [x - wide / 2, 0, wide, PICTURE.height] : [0, y - wide / 2, PICTURE.width, wide];
    pen.fillStyle = '#232350';
    pen.fillRect(left - 2, top - 2, long + 4, deep + 4);
    pen.fillStyle = '#2e2b55';
    pen.fillRect(left, top, long, deep);
    // Slush down the middle.
    pen.fillStyle = 'rgba(150,160,215,.16)';
    if (y === undefined) pen.fillRect(x - 1, 0, 2, PICTURE.height);
    else pen.fillRect(0, y - 1, PICTURE.width, 2);
    // Lamps on both kerbs, each with its small pool of light.
    const run = y === undefined ? PICTURE.height : PICTURE.width;
    for (let at = 14; at < run; at += 38) {
      const side = Math.round(at / 38) % 2 ? -1 : 1;
      const [lx, ly] = y === undefined ? [x + side * (wide / 2), at] : [at, y + side * (wide / 2)];
      const pool = pen.createRadialGradient(lx, ly, 0, lx, ly, 13);
      pool.addColorStop(0, 'rgba(255,200,110,.85)');
      pool.addColorStop(0.3, 'rgba(255,170,80,.34)');
      pool.addColorStop(1, 'rgba(255,160,70,0)');
      pen.fillStyle = pool;
      pen.fillRect(lx - 13, ly - 13, 26, 26);
      pen.fillStyle = '#ffe9b8';
      pen.fillRect(lx - 1, ly - 1, 2, 2);
    }
  }
  // The air between: bluer and darker close under our own wall, where the drop is sheer.
  const under = pen.createLinearGradient(0, ROOF_EDGE.top - 34, 0, ROOF_EDGE.top);
  const beside = pen.createLinearGradient(ROOF_EDGE.right + 24, 0, ROOF_EDGE.right, 0);
  for (const shade of [under, beside]) for (const [at, dark] of [[0, 0], [0.55, 0.35], [1, 0.94]]) shade.addColorStop(at, `rgba(7,6,26,${dark})`);
  pen.fillStyle = under;
  pen.fillRect(0, ROOF_EDGE.top - 34, ROOF_EDGE.right, 34);
  pen.fillStyle = beside;
  pen.fillRect(ROOF_EDGE.right, ROOF_EDGE.top, 24, PICTURE.height);
  pen.restore();
}

/** One house from above: the walls towards us with their windows, then its snowy roof, pushed outwards by its height. */
function paintHouse(pen, x, y, wide, deep, high, luck) {
  const [awayX, awayY] = [(x + wide / 2 - EYE.x) / EYE.x, (y + deep / 2 - EYE.y) / EYE.y];
  const [dx, dy] = [awayX * high, awayY * high];
  pen.fillStyle = '#2a2450';
  pen.beginPath();
  for (const [px, py] of [[x, y + deep], [x + wide, y + deep], [x + wide + dx, y + deep + dy], [x + dx, y + deep + dy]]) pen.lineTo(px, py);
  pen.fill();
  pen.fillStyle = '#221d44';
  const side = dx > 0 ? x : x + wide;
  pen.beginPath();
  for (const [px, py] of [[side, y], [side, y + deep], [side + dx, y + deep + dy], [side + dx, y + dy]]) pen.lineTo(px, py);
  pen.fill();
  const [left, top] = [x + dx, y + dy];
  const snow = pen.createLinearGradient(left, top, left + wide, top + deep);
  snow.addColorStop(0, '#5a5f94');
  snow.addColorStop(1, '#3d3f70');
  pen.fillStyle = snow;
  pen.fillRect(left, top, wide, deep);
  pen.fillStyle = 'rgba(20,16,50,.55)';
  pen.fillRect(left + wide * (0.2 + 0.5 * luck()), top + deep * 0.3, 4, 3.5);
  pen.fillStyle = '#ffc766';
  for (let wx = x + 3; wx < x + wide - 3; wx += 4.5) if (luck() < 0.6) pen.fillRect(wx + dx * 0.5, y + deep + dy * 0.55 - 0.8, 2, 2.2);
  for (let wy = y + 3; wy < y + deep - 3; wy += 4.5) if (luck() < 0.6) pen.fillRect(side + dx * 0.5 - 1, wy + dy * 0.5, 2, 2);
}

/** Cars, no longer than a fingernail: white lights in front, red behind, both ways along each street. */
export function drawCars(pen, clock) {
  pen.save();
  inTheDrop(pen);
  STREETS.forEach(({ x, y, wide, cars, speed }, street) => {
    const run = (y === undefined ? PICTURE.height : PICTURE.width) + 60;
    const luck = luckFromSeed(street + 9);
    for (let i = 0; i < cars; i += 1) {
      const way = i % 2 ? -1 : 1;
      const gone = (((luck() * run + way * clock * speed * (0.7 + 0.5 * luck())) % run) + run) % run;
      const [along, aside] = [gone - 30, (way * wide) / 4];
      pen.save();
      if (y === undefined) {
        pen.translate(x - aside, along);
        pen.rotate((way * Math.PI) / 2);
      } else {
        pen.translate(along, y + aside);
        pen.scale(way, 1);
      }
      pen.fillStyle = 'rgba(255,240,190,.3)';
      pen.beginPath();
      pen.moveTo(3, -1);
      pen.lineTo(15, -4);
      pen.lineTo(15, 4);
      pen.lineTo(3, 1);
      pen.fill();
      pen.fillStyle = ['#17152f', '#4a2f55', '#2b4260'][i % 3];
      pen.fillRect(-4, -2, 8, 4);
      pen.fillStyle = '#fff6d2';
      pen.fillRect(3, -2, 1.8, 1.5);
      pen.fillRect(3, 0.6, 1.8, 1.5);
      pen.fillStyle = '#ff4b3a';
      pen.fillRect(-5, -2, 1.6, 1.5);
      pen.fillRect(-5, 0.6, 1.6, 1.5);
      pen.restore();
    }
  });
  pen.restore();
}

let flakes = null;

/** Snow that falls past the edge, smaller the deeper it is. It never comes over the roof. */
export function drawSnowOverTheDrop(pen, clock) {
  if (flakes === null) {
    const luck = luckFromSeed(24);
    flakes = Array.from({ length: 70 }, () => ({ x: luck(), y: luck(), falls: 5 + 4 * luck(), late: luck() }));
  }
  pen.save();
  inTheDrop(pen);
  for (const { x, y, falls, late } of flakes) {
    const deep = (clock / falls + late) % 1;
    const [sx, sy] = [x * PICTURE.width, y < 0.7 ? (y / 0.7) * ROOF_EDGE.top : y * PICTURE.height];
    pen.fillStyle = `rgba(235,240,255,${0.75 * (1 - deep)})`;
    pen.beginPath();
    pen.arc(sx + 14 * deep + 3 * Math.sin(clock + late * 9), sy + (EYE.y - sy) * 0.05 * deep, 2.4 - 1.8 * deep, 0, 7);
    pen.fill();
  }
  pen.restore();
}
