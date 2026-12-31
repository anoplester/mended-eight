// A granite stone from above: polished rock, round in the light, with a soft shadow, a handle in its side's colour, its
// number, and one clear bite out of the rim for every chip it carries.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { DRAWN_RADIUS, placeStones } from './bigger-stones-that-touch-truly.js';
import { HOUSE, inHouse } from './where-things-go-on-screen.js';
import { ball, softShadow, tone, tube } from './painted-in-warm-light.js';

const HANDLES = [{ color: '#f79a1c', ink: '#2a1408' }, { color: '#7434d6', ink: '#ffffff' }];
/** Yours are warm grey granite, the rival's blue. */
const GRANITE = ['#b9aa9c', '#8c97b6'];
/** Stones are painted once this many pixels across, then drawn at any size. */
const PAINTED = 168;
const painted = new Map();

/** Where the bites go round the rim. The first is at the upper right, clear of the shadow. */
const biteAngle = (chip) => -0.8 + chip * ((2 * Math.PI) / 6);

function rockWithBites(team, chips) {
  const key = team * 10 + chips;
  if (painted.has(key)) return painted.get(key);
  const canvas = new OffscreenCanvas(PAINTED, PAINTED);
  const pen = canvas.getContext('2d');
  const radius = PAINTED * 0.44;
  pen.translate(PAINTED / 2, PAINTED / 2);
  pen.fillStyle = GRANITE[team];
  disc(pen, 0, 0, radius);
  // Fine grain, and larger crystals, some rusty: polished, so they lie in the stone, not on it.
  const luck = luckFromSeed(400 + team);
  for (let i = 0; i < 1500; i += 1) {
    const [around, out] = [luck() * 7, Math.sqrt(luck()) * radius * 0.985];
    pen.fillStyle = ['rgba(30,26,48,.2)', 'rgba(255,250,240,.24)', 'rgba(170,96,84,.2)', 'rgba(30,26,48,.16)'][Math.floor(luck() * 4)];
    const size = i < 160 ? 2.2 + luck() * 3 : 0.9 + luck() * 1.4;
    pen.beginPath();
    pen.ellipse(Math.cos(around) * out, Math.sin(around) * out, size, size * (0.5 + 0.5 * luck()), luck() * 3, 0, 7);
    pen.fill();
  }
  // The running band round the side: a little rougher and darker than the polished top.
  pen.strokeStyle = 'rgba(40,30,52,.3)';
  pen.lineWidth = radius * 0.12;
  pen.beginPath();
  pen.arc(0, 0, radius * 0.94, 0, 7);
  pen.stroke();
  for (let chip = 0; chip < chips; chip += 1) {
    const [x, y] = [Math.cos(biteAngle(chip)) * radius * 1.1, Math.sin(biteAngle(chip)) * radius * 1.1];
    const bite = () => {
      pen.beginPath();
      for (let i = 0; i <= 9; i += 1) {
        const rough = radius * (0.45 + 0.07 * Math.sin(i * 2.6 + chip * 1.3));
        pen.lineTo(x + Math.cos((i / 9) * 2 * Math.PI) * rough, y + Math.sin((i / 9) * 2 * Math.PI) * rough);
      }
      pen.closePath();
    };
    // Bare broken rock round the bite, then the bite itself, right through to the ice.
    pen.save();
    pen.globalCompositeOperation = 'source-atop';
    bite();
    pen.strokeStyle = 'rgba(38,28,46,.85)';
    pen.lineWidth = 20;
    pen.stroke();
    pen.strokeStyle = '#fff4e2';
    pen.lineWidth = 12;
    pen.stroke();
    pen.globalCompositeOperation = 'destination-out';
    bite();
    pen.fill();
    pen.restore();
  }
  painted.set(key, canvas);
  return canvas;
}

const scratch = { canvas: null };
/** A stone that does not turn looks the same in every frame. */
const lit = new Map();

/** The stone as it lies now, with the light on it from the upper left: however it turns, the lit side stays put. */
function litStone(stone, turned) {
  const chips = Math.min(6, stone.chips);
  const key = stone.team * 10 + chips;
  if (turned === 0 && lit.has(key)) return lit.get(key);
  const canvas = turned === 0 ? new OffscreenCanvas(PAINTED, PAINTED) : (scratch.canvas ??= new OffscreenCanvas(PAINTED, PAINTED));
  if (turned === 0) lit.set(key, canvas);
  const pen = canvas.getContext('2d');
  const radius = PAINTED * 0.44;
  pen.setTransform(1, 0, 0, 1, PAINTED / 2, PAINTED / 2);
  pen.globalCompositeOperation = 'source-over';
  pen.clearRect(-PAINTED / 2, -PAINTED / 2, PAINTED, PAINTED);
  pen.save();
  pen.rotate(turned);
  pen.drawImage(rockWithBites(stone.team, chips), -PAINTED / 2, -PAINTED / 2);
  pen.restore();
  // Only on the rock itself: the bites stay open to the ice.
  pen.globalCompositeOperation = 'source-atop';
  const round = pen.createRadialGradient(-radius * 0.36, -radius * 0.4, radius * 0.1, -radius * 0.12, -radius * 0.14, radius * 1.16);
  for (const [at, color] of [[0, 'rgba(255,246,222,.58)'], [0.34, 'rgba(255,240,214,.14)'], [0.58, 'rgba(28,20,66,.04)'], [0.84, 'rgba(28,20,66,.42)'], [1, 'rgba(18,12,52,.84)']]) round.addColorStop(at, color);
  pen.fillStyle = round;
  pen.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  // Light thrown back up from the ice, just inside the dark lower edge.
  pen.strokeStyle = 'rgba(166,196,255,.42)';
  pen.lineWidth = radius * 0.05;
  pen.beginPath();
  pen.arc(0, 0, radius * 0.955, 0.1, 1.5);
  pen.stroke();
  // The polish: one long bright gleam and a small hot one.
  pen.lineCap = 'round';
  for (const [wide, strength] of [[0.17, 0.28], [0.1, 0.4], [0.045, 0.95]]) {
    pen.strokeStyle = `rgba(255,252,240,${strength})`;
    pen.lineWidth = radius * wide;
    pen.beginPath();
    pen.arc(0, 0, radius * 0.825, -2.72, -1.86);
    pen.stroke();
  }
  drawHandle(pen, HANDLES[stone.team].color, radius, turned);
  pen.globalCompositeOperation = 'source-over';
  return canvas;
}

/** The handle from straight above: a round cap in the side's colour, wide enough for the number, and the grip that reaches out from under it. */
function drawHandle(pen, color, radius, turned) {
  const cap = radius * 0.6;
  // It stands above the rock, so it throws a shadow on it.
  softShadow(pen, radius * 0.13, radius * 0.16, cap * 1.32, cap * 1.32, 0.95);
  const [gx, gy] = [Math.cos(turned + GRIP_AT) * radius * 0.84, Math.sin(turned + GRIP_AT) * radius * 0.84];
  tube(pen, [[gx * 0.6 + 4, gy * 0.6 + 6], [gx + 3, gy + 5]], '#2a2038', radius * 0.2);
  tube(pen, [[gx * 0.4, gy * 0.4], [gx, gy]], color, radius * 0.22);
  ball(pen, 0, 0, cap, cap, color, { edge: 0.8 });
  // A turned lip round the cap, bright towards the light and dark away from it.
  for (const [from, to, paint] of [[-2.9, -1.4, 'rgba(255,250,226,.9)'], [0.2, 1.75, tone(color, -0.6, 0.6)]]) {
    pen.strokeStyle = paint;
    pen.lineWidth = radius * 0.05;
    pen.beginPath();
    pen.arc(0, 0, cap * 0.9, from, to);
    pen.stroke();
  }
}
/** Which way the grip points while the stone lies still: clear of the first bites out of the rim. */
const GRIP_AT = 2.86;

export function drawStone(pen, x, y, radius, stone, { faded = false, turned = 0, isNumbered = true } = {}) {
  pen.save();
  pen.globalAlpha = faded ? 0.38 : 1;
  pen.translate(x, y);
  // Dark where the stone meets the ice, then a long soft shadow away from the light.
  softShadow(pen, radius * 0.5, radius * 0.58, radius * 1.5, radius * 1.42, 0.5);
  softShadow(pen, radius * 0.16, radius * 0.2, radius * 1.17, radius * 1.17, 0.95);
  const across = (radius * 2) / 0.88;
  pen.drawImage(litStone(stone, turned), -across / 2, -across / 2, across, across);
  const { ink, color } = HANDLES[stone.team];
  pen.font = `900 ${Math.round(radius * 1.06)}px "Segoe UI", system-ui, sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  if (isNumbered) {
    pen.strokeStyle = tone(color, stone.team === 0 ? 0.45 : -0.5, 0.75);
    pen.lineWidth = radius * 0.13;
    pen.lineJoin = 'round';
    pen.strokeText(stone.number, 0, radius * 0.06);
    pen.fillStyle = ink;
    pen.fillText(stone.number, 0, radius * 0.06);
  }
  pen.restore();
}

function disc(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}

/** Metres a second below which a struck stone leaves no streaks, and the seconds of its way they show. */
const STREAKS_FROM = 0.35;
const STREAKS_LAST = 0.42;

/** The way a struck stone runs, told by short streaks behind it, longer the faster it goes: `stone` as three lines in metres, or none. */
export function streaksBehind({ x, y, vx, vy, isThrown, inPlay }) {
  const speed = Math.hypot(vx, vy);
  if (isThrown || !inPlay || speed < STREAKS_FROM) return [];
  const [hx, hy] = [vx / speed, vy / speed];
  return [-0.62, 0, 0.62].map((aside) => {
    const [from, long] = [DRAWN_RADIUS * (aside === 0 ? 1.1 : 0.9), speed * STREAKS_LAST * (aside === 0 ? 1 : 0.7)];
    const at = (back) => ({ x: x - hx * back - hy * aside * DRAWN_RADIUS, y: y - hy * back + hx * aside * DRAWN_RADIUS });
    return [at(from), at(from + long)];
  });
}

/** Under the stones, over the ice and what lies on it. */
export function drawStreaks(pen, stones) {
  inside(pen, HOUSE, () => {
    pen.lineCap = 'round';
    for (const [from, to] of stones.flatMap(streaksBehind)) {
      const [[ax, ay], [bx, by]] = [inHouse(from.x, from.y), inHouse(to.x, to.y)];
      for (const [color, wide] of [['52,62,150', 8], ['255,255,255', 3.5]]) {
        const fading = pen.createLinearGradient(ax, ay, bx, by);
        fading.addColorStop(0, `rgba(${color},.85)`);
        fading.addColorStop(1, `rgba(${color},0)`);
        pen.strokeStyle = fading;
        pen.lineWidth = wide;
        pen.beginPath();
        pen.moveTo(ax, ay);
        pen.lineTo(bx, by);
        pen.stroke();
      }
    }
  });
}

/** The soft light round the running stone. It lies on the ice itself, under loose granite and brooms. */
export function drawLightOnTheIce(pen, stones) {
  inside(pen, HOUSE, () => {
    for (const { stone, x, y } of placeStones(stones)) if (stone.isThrown) drawSoftLight(pen, ...inHouse(x, y), DRAWN_RADIUS * HOUSE.scale);
  });
}

/** Every stone in play. `turned` spins the one being thrown, which lies over all the others. */
export function drawStonesInPlay(pen, stones, turned) {
  const placed = placeStones(stones).sort((a, b) => Boolean(a.stone.isThrown) - Boolean(b.stone.isThrown));
  inside(pen, HOUSE, () => {
    for (const { stone, x, y } of placed) drawStone(pen, ...inHouse(x, y), DRAWN_RADIUS * HOUSE.scale, stone, { turned: stone.isThrown ? turned : 0 });
  });
}

function drawSoftLight(pen, x, y, radius) {
  const light = pen.createRadialGradient(x, y, radius * 0.9, x, y, radius * 2.3);
  for (const [at, strength] of [[0, 0.95], [0.25, 0.6], [0.6, 0.2], [1, 0]]) light.addColorStop(at, `rgba(255,205,84,${strength})`);
  pen.fillStyle = light;
  disc(pen, x, y, radius * 2.3);
}

/** Draw only within `area`, so nothing on the ice spills over its edge. */
export function inside(pen, area, draw) {
  pen.save();
  pen.beginPath();
  pen.rect(area.x, area.y, area.width, area.height);
  pen.clip();
  draw();
  pen.restore();
}
