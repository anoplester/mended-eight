// What lies beyond the roof's edge: a deep street at night, many floors down. Tall houses and low ones stand along it, with snow on
// their ledges and roofs, water tanks up there, lit windows, and shop fronts that throw their light on the street. Lamps line the
// kerbs, cars creep and a tram goes by. All of it is small, dim, soft and blue with distance, so the ice stays the brightest thing.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { ball, tone } from './painted-in-warm-light.js';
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
/** The houses behind our own: from where to where down the picture, how high (a share of the way up to us) and what stands on the roof. Tall and low by turns. */
export const HOUSES = [
  { top: 114, bottom: 163, high: 0.052, has: ['tank'] },
  { top: 190, bottom: 268, high: 0.135, has: [] },
  { top: 273, bottom: 356, high: 0.042, has: ['tank', 'block'] },
  { top: 388, bottom: 450, high: 0.102, has: ['tank'] },
  { top: 455, bottom: 528, high: 0.034, has: ['block', 'tank'] },
  { top: 534, bottom: 612, high: 0.118, has: [] },
];
/** A floor, and the taller one with the shop in it, as shares of the way up to us. */
const FLOOR = 0.0145;
const SHOP = 0.021;
const AWNINGS = ['#a8434a', '#3f7f7a', '#c09a4a', '#6a4f9a'];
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

/** The still part, painted once, then laid down a little out of focus, for it is far away. */
export function paintStreets(pen) {
  const { a: sharp } = pen.getTransform();
  const far = new OffscreenCanvas(PICTURE.width * sharp, PICTURE.height * sharp);
  const own = far.getContext('2d');
  own.scale(sharp, sharp);
  paintFarBelow(own);
  pen.save();
  inTheDrop(pen);
  pen.filter = `blur(${0.55 * sharp}px)`;
  pen.drawImage(far, 0, 0, PICTURE.width, PICTURE.height);
  pen.restore();
}

function paintFarBelow(pen) {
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
  for (let x = -30, i = 0; x < GREAT.at - GREAT.wide / 2 - 40; x += 78, i += 1) paintHouse(pen, { left: x, right: x + 70, top: -60, bottom: LESSER.at - LESSER.wide / 2 - 6, high: [0.06, 0.11, 0.045, 0.085][i % 4], has: [] }, luck);
  paintHouse(pen, { left: kerb, right: kerb + 160, top: -60, bottom: LESSER.at - LESSER.wide / 2 - 6, high: 0.075, has: [] }, luck);
  const fromUs = ({ top, bottom }) => Math.abs((top + bottom) / 2 - EYE.y);
  for (const house of [...HOUSES].sort((a, b) => fromUs(b) - fromUs(a))) paintHouse(pen, { left: kerb, right: kerb + 160, ...house }, luck);
  paintLamps(pen);
  // Cold air lies between, and right under our own wall the drop is black.
  pen.fillStyle = 'rgba(20,20,70,.2)';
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
  lay('rgba(255,180,90,.2)', 0, wide * 0.8);
}

function paintRails(pen) {
  pen.fillStyle = '#7d84b8';
  for (const side of [-RAILS, RAILS]) for (const rail of [-2.6, 2.6]) pen.fillRect(GREAT.at + side + rail - 0.5, 0, 1, PICTURE.height);
}

/** One house: a lit shop on the street, floor upon floor of windows with snow on the ledges between, and what stands on its snowy roof. */
function paintHouse(pen, { left, right, top, bottom, high, has }, luck) {
  const corners = (h) => [raised(left, top, h), raised(right, top, h), raised(right, bottom, h), raised(left, bottom, h)];
  const up = corners(high);
  const isBesideUs = left > EYE.x;
  const walls = [
    isBesideUs && { from: [left, top], to: [left, bottom], color: '#3d315f', isOnTheStreet: true },
    bottom < EYE.y && { from: [left, bottom], to: [right, bottom], color: '#2e2550', isOnTheStreet: !isBesideUs },
    top > EYE.y && { from: [left, top], to: [right, top], color: '#2e2550', isOnTheStreet: false },
  ].filter(Boolean);
  for (const wall of walls) paintWall(pen, wall, high, luck);
  const [a, b, c, d] = up;
  const snow = pen.createLinearGradient(a[0], a[1], a[0] + 100, d[1]);
  for (const [at, color] of [[0, '#a7a6cb'], [0.4, '#7780b6'], [1, '#4a5189']]) snow.addColorStop(at, color);
  face(pen, snow, [a, b, c, d]);
  // The rim round the roof: lit where it faces the evening, a dark gutter of shade inside it.
  pen.lineWidth = 2.6;
  for (const [color, off] of [['rgba(30,26,78,.55)', 3], ['#c9c4d8', 0]]) {
    pen.strokeStyle = color;
    pen.beginPath();
    for (const [x, y] of [b, a, d]) pen.lineTo(x + off, y + off);
    pen.stroke();
  }
  const room = d[1] - a[1];
  has.forEach((what, i) => {
    const [x, y] = [left + 17 + i * 34 + 5 * luck(), top + room * (i % 2 ? 0.68 : 0.36)];
    if (what === 'tank') paintTank(pen, x, y, high);
    else paintBlock(pen, x, y, high, luck);
  });
  // A chimney or two, each with its shadow.
  for (let i = 0; i < 2; i += 1) {
    const [x, y] = [a[0] + 9 + luck() * Math.min(60, b[0] - a[0] - 16), a[1] + room - 14 + luck() * 4];
    pen.fillStyle = 'rgba(28,26,72,.6)';
    pen.fillRect(x + 2, y + 2, 8, 6);
    pen.fillStyle = '#54344a';
    pen.fillRect(x, y, 6, 5);
    pen.fillStyle = '#b9b8d6';
    pen.fillRect(x, y, 6, 1.6);
  }
}

/** One wall that faces us, `high` tall, along the ground from `from` to `to`. */
function paintWall(pen, { from, to, color, isOnTheStreet }, high, luck) {
  const spot = (along, level) => raised(from[0] + (to[0] - from[0]) * along, from[1] + (to[1] - from[1]) * along, level);
  const [low, tall] = [spot(0, 0), spot(0, high)];
  const paint = pen.createLinearGradient(...low, ...tall);
  // Warm from the street below, blue towards the roof.
  for (const [at, share] of [[0, 0.16], [0.3, 0], [1, -0.16]]) paint.addColorStop(at, tone(color, share));
  face(pen, paint, [spot(0, 0), spot(1, 0), spot(1, high), spot(0, high)]);
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const windows = Math.floor(long / 8);
  const floors = Math.max(1, Math.floor((high - SHOP) / FLOOR));
  const rise = (high - SHOP) / floors;
  for (let floor = 0; floor < floors; floor += 1) {
    const at = SHOP + floor * rise;
    for (let i = 0; i < windows; i += 1) {
      const isLit = luck() < 0.4;
      const glass = isLit ? ['#e8b866', '#dba04a', '#efcd8a', '#c98a40'][Math.floor(luck() * 4)] : '#1f1a3e';
      face(pen, glass, [spot((i + 0.25) / windows, at + 0.24 * rise), spot((i + 0.78) / windows, at + 0.24 * rise), spot((i + 0.78) / windows, at + 0.78 * rise), spot((i + 0.25) / windows, at + 0.78 * rise)]);
    }
    if (floor % 2 === 0) ledge(pen, spot(0, at), spot(1, at));
  }
  if (isOnTheStreet) paintShops(pen, spot, long, luck);
}

/** Snow along a ledge, with the shade under it. */
function ledge(pen, a, b) {
  for (const [color, off, wide] of [['rgba(18,14,50,.6)', -1.4, 1.6], ['#b3b8de', 0, 1.9]]) {
    pen.strokeStyle = color;
    pen.lineWidth = wide;
    pen.beginPath();
    pen.moveTo(a[0] + off, a[1]);
    pen.lineTo(b[0] + off, b[1]);
    pen.stroke();
  }
}

/** Shop after shop along the street: bright glass, an awning over it, and its light lying on the pavement and the road. */
function paintShops(pen, spot, long, luck) {
  const shops = Math.max(1, Math.round(long / 27));
  for (let i = 0; i < shops; i += 1) {
    const [a, b] = [(i + 0.1) / shops, (i + 0.9) / shops];
    const isOpen = luck() < 0.8;
    const awning = AWNINGS[Math.floor(luck() * AWNINGS.length)];
    face(pen, isOpen ? '#ffd68c' : '#2a2246', [spot(a, 0.002), spot(b, 0.002), spot(b, 0.6 * SHOP), spot(a, 0.6 * SHOP)]);
    pen.strokeStyle = 'rgba(70,34,40,.8)';
    pen.lineWidth = 1;
    for (const share of [0.34, 0.67]) {
      pen.beginPath();
      pen.moveTo(...spot(a + (b - a) * share, 0));
      pen.lineTo(...spot(a + (b - a) * share, 0.6 * SHOP));
      pen.stroke();
    }
    face(pen, awning, [spot(a, 0.55 * SHOP), spot(b, 0.55 * SHOP), spot(b, 0.95 * SHOP), spot(a, 0.95 * SHOP)]);
    if (!isOpen) continue;
    const [x, y] = spot((a + b) / 2, 0);
    const light = pen.createRadialGradient(x, y, 1, x, y, 30);
    for (const [at, strength] of [[0, 0.72], [0.35, 0.36], [1, 0]]) light.addColorStop(at, `rgba(255,186,96,${strength})`);
    pen.save();
    // Only on the street's side of the wall.
    pen.beginPath();
    const [first, last] = [spot(0, 0), spot(1, 0)];
    if (first[0] === last[0]) pen.rect(x - 32, y - 32, 32, 64);
    else pen.rect(x - 32, y, 64, 32);
    pen.clip();
    pen.fillStyle = light;
    pen.fillRect(x - 32, y - 32, 64, 64);
    pen.restore();
  }
}

/** A wooden water tank on its legs, with a snowy lid. */
function paintTank(pen, x, y, high) {
  const [low, top] = [raised(x, y, high), raised(x, y, high + 0.026)];
  pen.fillStyle = 'rgba(24,20,66,.5)';
  pen.beginPath();
  pen.ellipse(low[0] + 6, low[1] + 7, 13, 10, 0.4, 0, 7);
  pen.fill();
  for (let i = 0; i <= 6; i += 1) ball(pen, low[0] + ((top[0] - low[0]) * i) / 6, low[1] + ((top[1] - low[1]) * i) / 6, 9.5, 9.5, '#6b4238', { edge: 0 });
  ball(pen, ...top, 10, 10, '#8d95c4', { edge: 0.5 });
  ball(pen, top[0] - 0.6, top[1] - 0.6, 3, 3, '#d5d4e6', { edge: 0 });
}

/** A smaller house of two floors on top of the roof. */
function paintBlock(pen, x, y, high, luck) {
  const box = (h) => [raised(x - 11, y - 10, h), raised(x + 15, y - 10, h), raised(x + 15, y + 10, h), raised(x - 11, y + 10, h)];
  const [low, top] = [box(high), box(high + 0.03)];
  pen.fillStyle = 'rgba(24,20,66,.45)';
  pen.fillRect(low[0][0] + 5, low[0][1] + 6, 30, 22);
  face(pen, '#4a3a6a', [low[0], low[3], top[3], top[0]]);
  for (const side of [0.16, 0.6]) face(pen, luck() < 0.7 ? '#e8b866' : '#1f1a3e', [[side, 0.3], [side + 0.24, 0.3], [side + 0.24, 0.72], [side, 0.72]].map(([along, up]) => raised(x - 11, y - 10 + 20 * along, high + 0.03 * up)));
  face(pen, '#959cc9', top);
  pen.strokeStyle = '#c9c4d8';
  pen.lineWidth = 1.6;
  pen.beginPath();
  for (const point of [top[1], top[0], top[3]]) pen.lineTo(...point);
  pen.stroke();
}

/** Lamps on both kerbs, each with its small pool of light. */
function paintLamps(pen) {
  const lamp = (x, y, wide) => {
    const pool = pen.createRadialGradient(x, y, 0, x, y, wide);
    pool.addColorStop(0, 'rgba(255,214,130,.8)');
    pool.addColorStop(0.25, 'rgba(255,184,92,.42)');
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
