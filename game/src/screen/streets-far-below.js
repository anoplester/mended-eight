// What lies beyond the roof's edge: a deep street at night, many floors down. Houses stand along it with rows of lit windows
// on the walls that face us and snow on their roofs, lamps line the kerbs, cars creep and a tram goes by. All of it is small,
// dim and blue with distance, so the roof is plainly high above it.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { CORNER, HOUSE, PICTURE, ROOF_EDGE } from './where-things-go-on-screen.js';

/** Where the drop begins: outside the low wall behind the house, and above the one along the far side. */
export const DROP = { x: ROOF_EDGE.right + ROOF_EDGE.thick, y: ROOF_EDGE.top };
/** The great street runs down the picture behind the house, a lesser one along the far side of the roof. `at` is its middle. */
const GREAT = { at: DROP.x + 41, wide: 44, isAlong: false, cars: 9, speed: 15 };
const LESSER = { at: 66, wide: 26, isAlong: true, cars: 12, speed: 13 };
/** Side streets that leave the great one between the houses. */
const SIDE_STREETS = [176, 372];
/** The drop is seen from over the middle of the ice, so everything tall leans away from there. */
const EYE = { x: 640, y: 420 };
const RAILS = 9;
const TRAM = { long: 74, wide: 11, every: 26, speed: 34 };

const inTheDrop = (pen) => {
  pen.beginPath();
  pen.rect(0, 0, PICTURE.width, DROP.y);
  pen.rect(DROP.x, 0, PICTURE.width - DROP.x, CORNER.y);
  pen.clip();
};

/** A point of the street, raised: `high` is a share of the way up to us. */
const raised = (x, y, high) => [x + (x - EYE.x) * high, y + (y - EYE.y) * high];

function face(pen, color, points) {
  pen.fillStyle = color;
  pen.beginPath();
  for (const point of points) pen.lineTo(...point);
  pen.closePath();
  pen.fill();
}

/** The still part, painted once. */
export function paintStreets(pen) {
  pen.save();
  inTheDrop(pen);
  pen.fillStyle = '#191840';
  pen.fillRect(0, 0, PICTURE.width, PICTURE.height);
  for (const y of SIDE_STREETS) paintStreet(pen, { at: y, wide: 17, isAlong: true, from: GREAT.at });
  paintStreet(pen, { ...LESSER, from: 0 });
  paintStreet(pen, { ...GREAT, from: 0 });
  paintRails(pen);
  const luck = luckFromSeed(58);
  const kerb = GREAT.at + GREAT.wide / 2 + 7;
  // The farthest from us first: a nearer house may stand before a farther one.
  for (let x = -30; x < GREAT.at - GREAT.wide / 2 - 40; x += 78) paintHouse(pen, { left: x, right: x + 70, top: -60, bottom: LESSER.at - LESSER.wide / 2 - 6, high: 0.075 + 0.03 * luck() }, luck);
  paintHouse(pen, { left: kerb, right: kerb + 160, top: -60, bottom: LESSER.at - LESSER.wide / 2 - 6, high: 0.09 }, luck);
  for (const [top, bottom] of [[93, 163], [190, 270], [275, 358], [388, 452], [457, 530], [535, 610]]) paintHouse(pen, { left: kerb, right: kerb + 160, top, bottom, high: 0.085 + 0.045 * luck() }, luck);
  paintLamps(pen);
  // Cold air lies between, and right under our own wall the drop is black.
  pen.fillStyle = 'rgba(24,26,84,.07)';
  pen.fillRect(0, 0, PICTURE.width, PICTURE.height);
  const [beside, under] = [pen.createLinearGradient(DROP.x, 0, DROP.x + 26, 0), pen.createLinearGradient(0, DROP.y, 0, DROP.y - 26)];
  for (const shade of [beside, under]) for (const [at, dark] of [[0, 0.96], [0.4, 0.62], [1, 0]]) shade.addColorStop(at, `rgba(5,4,20,${dark})`);
  pen.fillStyle = beside;
  pen.fillRect(DROP.x, DROP.y - 6, 26, PICTURE.height);
  pen.fillStyle = under;
  pen.fillRect(0, DROP.y - 26, DROP.x, 26);
  pen.restore();
}

function paintStreet(pen, { at, wide, isAlong, from }) {
  const long = (isAlong ? PICTURE.width : PICTURE.height) - from;
  const lay = (color, off, across) => {
    pen.fillStyle = color;
    if (isAlong) pen.fillRect(from, at + off - across / 2, long, across);
    else pen.fillRect(at + off - across / 2, from, across, long);
  };
  lay('#7a80bd', 0, wide + 12);
  lay('#45406f', 0, wide);
  // Slush between the wheel tracks, and light lying on the wet road.
  lay('rgba(160,168,220,.18)', -wide / 4, wide / 9);
  lay('rgba(160,168,220,.18)', wide / 4, wide / 9);
  lay('rgba(255,180,90,.3)', 0, wide * 0.8);
}

function paintRails(pen) {
  pen.fillStyle = '#7d84b8';
  for (const side of [-RAILS, RAILS]) for (const rail of [-2.6, 2.6]) pen.fillRect(GREAT.at + side + rail - 0.5, 0, 1, PICTURE.height);
}

/** One house: the walls we can see, floor upon floor of windows, then its snowy roof. */
function paintHouse(pen, { left, right, top, bottom, high }, luck) {
  const corners = (h) => [raised(left, top, h), raised(right, top, h), raised(right, bottom, h), raised(left, bottom, h)];
  const [low, up] = [corners(0), corners(high)];
  const walls = [
    left > EYE.x && { from: [left, top], to: [left, bottom], base: [low[0], low[3]], roof: [up[0], up[3]], color: '#3d315f' },
    bottom < EYE.y && { from: [left, bottom], to: [right, bottom], base: [low[3], low[2]], roof: [up[3], up[2]], color: '#322850' },
    top > EYE.y && { from: [left, top], to: [right, top], base: [low[0], low[1]], roof: [up[0], up[1]], color: '#322850' },
  ].filter(Boolean);
  const floors = Math.round(high * 62);
  for (const { from, to, base, roof, color } of walls) {
    face(pen, color, [...base, ...roof.toReversed()]);
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const windows = Math.floor(long / 8);
    for (let floor = 0; floor < floors; floor += 1) for (let i = 0; i < windows; i += 1) {
      const isLit = luck() < 0.5;
      const spot = (along, level) => raised(from[0] + ((to[0] - from[0]) * along) / windows, from[1] + ((to[1] - from[1]) * along) / windows, (high * level) / floors);
      const color = isLit ? ['#ffd277', '#ffbe55', '#ffe3a0', '#f7a94a'][Math.floor(luck() * 4)] : '#221c42';
      face(pen, color, [spot(i + 0.25, floor + 0.28), spot(i + 0.78, floor + 0.28), spot(i + 0.78, floor + 0.78), spot(i + 0.25, floor + 0.78)]);
    }
  }
  const [a, b, c, d] = up;
  const snow = pen.createLinearGradient(a[0], a[1], b[0] - 60, c[1]);
  snow.addColorStop(0, '#a9a8cc');
  snow.addColorStop(0.35, '#7f88bd');
  snow.addColorStop(1, '#4f5690');
  face(pen, snow, [a, b, c, d]);
  pen.strokeStyle = '#d3c4c0';
  pen.lineWidth = 1.6;
  pen.beginPath();
  for (const point of left > EYE.x ? [a, d] : [d, c]) pen.lineTo(...point);
  pen.stroke();
  // A chimney or two, each with its shadow.
  for (let i = 0; i < 2; i += 1) {
    const [x, y] = [a[0] + 9 + luck() * Math.min(32, b[0] - a[0] - 16), a[1] + 8 + luck() * Math.max(4, d[1] - a[1] - 20)];
    pen.fillStyle = 'rgba(28,26,72,.6)';
    pen.fillRect(x + 2, y + 2, 7, 6);
    pen.fillStyle = '#54344a';
    pen.fillRect(x, y, 6, 5);
  }
}

/** Lamps on both kerbs, each with its small pool of light. */
function paintLamps(pen) {
  const lamp = (x, y, wide) => {
    const pool = pen.createRadialGradient(x, y, 0, x, y, wide);
    pool.addColorStop(0, 'rgba(255,214,130,.95)');
    pool.addColorStop(0.25, 'rgba(255,184,92,.6)');
    pool.addColorStop(1, 'rgba(255,160,70,0)');
    pen.fillStyle = pool;
    pen.fillRect(x - wide, y - wide, 2 * wide, 2 * wide);
    pen.fillStyle = '#fff0c4';
    pen.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
  };
  for (let y = 100, i = 0; y < CORNER.y; y += 31, i += 1) lamp(GREAT.at + (i % 2 ? 1 : -1) * (GREAT.wide / 2 + 2), y, 25);
  for (let x = 20, i = 0; x < PICTURE.width; x += 46, i += 1) lamp(x, LESSER.at + (i % 2 ? 1 : -1) * (LESSER.wide / 2 + 1), 15);
}

/** Cars no longer than a fingernail, white lights in front and red behind, and now and then a tram with all its windows lit. */
export function drawCars(pen, clock) {
  pen.save();
  inTheDrop(pen);
  [LESSER, GREAT].forEach(({ at, wide, isAlong, cars, speed }, street) => {
    const run = (isAlong ? PICTURE.width : CORNER.y) + 60;
    const luck = luckFromSeed(street + 9);
    for (let i = 0; i < cars; i += 1) {
      const way = i % 2 ? -1 : 1;
      const gone = (((((i + 0.5 * luck()) * run) / cars + way * clock * speed) % run) + run) % run;
      place(pen, isAlong, gone - 30, at + (isAlong ? way : -way) * wide * 0.36, way, () => drawCar(pen, i));
    }
  });
  const run = CORNER.y + 2 * TRAM.long;
  for (const way of [1, -1]) {
    const gone = (clock * TRAM.speed + (way === 1 ? 0.62 : 0.2) * run) % (run + TRAM.every * TRAM.speed * 0.2);
    place(pen, false, way === 1 ? gone - TRAM.long : run - gone - TRAM.long, GREAT.at - way * RAILS, way, () => drawTram(pen));
  }
  pen.restore();
}

/** At `along` its street, `across` the picture, drawn facing +x and turned the way it goes. */
function place(pen, isAlong, along, across, way, draw) {
  pen.save();
  if (isAlong) pen.translate(along, across);
  else pen.translate(across, along);
  pen.rotate((isAlong ? 0 : Math.PI / 2) + (way === 1 ? 0 : Math.PI));
  draw();
  pen.restore();
}

function lightAhead(pen, from, long) {
  const beam = pen.createLinearGradient(from, 0, from + long, 0);
  beam.addColorStop(0, 'rgba(255,240,190,.6)');
  beam.addColorStop(1, 'rgba(255,240,190,0)');
  face(pen, beam, [[from, -2], [from + long, -5], [from + long, 5], [from, 2]]);
}

function drawCar(pen, i) {
  lightAhead(pen, 5, 17);
  pen.fillStyle = ['#17152f', '#7a3346', '#2b4f72', '#5a5f86'][i % 4];
  pen.fillRect(-6, -3, 12, 6);
  pen.fillStyle = 'rgba(190,200,240,.6)';
  pen.fillRect(-2.5, -2.2, 4, 4.4);
  for (const side of [-3, 1.2]) {
    pen.fillStyle = '#fff6d2';
    pen.fillRect(5, side, 2, 1.8);
    pen.fillStyle = '#ff4b3a';
    pen.fillRect(-7, side, 2, 1.8);
  }
}

function drawTram(pen) {
  const { long, wide } = TRAM;
  lightAhead(pen, long / 2, 24);
  const glow = pen.createRadialGradient(0, 0, 4, 0, 0, long * 0.62);
  glow.addColorStop(0, 'rgba(255,206,120,.4)');
  glow.addColorStop(1, 'rgba(255,190,100,0)');
  pen.fillStyle = glow;
  pen.fillRect(-long, -long / 2, 2 * long, long);
  for (const from of [-long / 2, 2]) {
    const car = long / 2 - 2;
    pen.fillStyle = '#8f2f3b';
    pen.beginPath();
    pen.roundRect(from, -wide / 2, car, wide, 3);
    pen.fill();
    pen.fillStyle = '#c9cfee';
    pen.fillRect(from + 4, -wide / 2 + 3, car - 8, wide - 6);
    pen.fillStyle = '#ffe08c';
    for (let x = from + 3; x < from + car - 4; x += 5.4) for (const side of [-wide / 2 + 0.4, wide / 2 - 2.4]) pen.fillRect(x, side, 3.6, 2);
  }
  pen.fillStyle = '#2a1f3a';
  pen.fillRect(-2, -2.5, 4, 5);
}

let flakes = null;

/** Snow that falls past the edge, smaller the deeper it is. It never comes over the roof. */
export function drawSnowOverTheDrop(pen, clock) {
  if (flakes === null) {
    const luck = luckFromSeed(24);
    flakes = Array.from({ length: 64 }, (_, i) => ({ x: i % 3 ? DROP.x + luck() * (PICTURE.width - DROP.x) : luck() * PICTURE.width, y: i % 3 ? luck() * CORNER.y : luck() * DROP.y, falls: 5 + 4 * luck(), late: luck() }));
  }
  pen.save();
  inTheDrop(pen);
  for (const { x, y, falls, late } of flakes) {
    const deep = (clock / falls + late) % 1;
    pen.fillStyle = `rgba(235,240,255,${0.8 * (1 - deep)})`;
    pen.beginPath();
    // Falling away from us it draws in towards the point straight below.
    pen.arc(x - (x - EYE.x) * 0.05 * deep + 3 * Math.sin(clock + late * 9), y - (y - EYE.y) * 0.05 * deep, 2.8 - 2.1 * deep, 0, 7);
    pen.fill();
  }
  pen.restore();
}

/** The part of the picture where the drop shows behind the house: for the tests. */
export const streetBehindTheHouse = () => ({ x: DROP.x, y: 0, width: PICTURE.width - DROP.x, height: CORNER.y, fromTheIce: PICTURE.width - HOUSE.x - HOUSE.width });
