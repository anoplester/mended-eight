// A granite stone from above: speckled rock with a shine and a shadow, a handle in its side's colour, its
// number, and one clear bite out of the rim for every chip it carries.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { DRAWN_RADIUS, placeStones } from './bigger-stones-that-touch-truly.js';
import { HOUSE, inHouse } from './where-things-go-on-screen.js';

const HANDLES = [
  { light: '#ffd27a', mid: '#ffab2e', dark: '#c96d08', ink: '#23160a' },
  { light: '#b98cff', mid: '#7434d6', dark: '#41158c', ink: '#ffffff' },
];
const GRANITE = [['#e6d9c3', '#a3937f', '#544a45'], ['#c9cede', '#79809a', '#383c54']];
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
  const rock = pen.createRadialGradient(-radius * 0.4, -radius * 0.45, radius * 0.1, 0, 0, radius);
  const [light, mid, dark] = GRANITE[team];
  rock.addColorStop(0, light);
  rock.addColorStop(0.6, mid);
  rock.addColorStop(1, dark);
  pen.fillStyle = rock;
  disc(pen, 0, 0, radius);
  const luck = luckFromSeed(400 + team);
  for (let i = 0; i < 420; i += 1) {
    const [around, out] = [luck() * 7, Math.sqrt(luck()) * radius * 0.97];
    pen.fillStyle = ['rgba(20,18,32,.5)', 'rgba(255,255,255,.5)', 'rgba(190,120,110,.45)'][Math.floor(luck() * 3)];
    pen.fillRect(Math.cos(around) * out, Math.sin(around) * out, 2 + luck() * 3, 2 + luck() * 2);
  }
  pen.strokeStyle = '#1b1626';
  pen.lineWidth = 7;
  pen.beginPath();
  pen.arc(0, 0, radius, 0, 7);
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
    pen.strokeStyle = '#1b1626';
    pen.lineWidth = 24;
    pen.stroke();
    pen.strokeStyle = '#fff4e2';
    pen.lineWidth = 13;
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

/** The rock as it lies now, with the low light on it from the upper left: however it turns, the lit side stays put. */
function litRock(stone, turned) {
  scratch.canvas ??= new OffscreenCanvas(PAINTED, PAINTED);
  const pen = scratch.canvas.getContext('2d');
  const middle = PAINTED / 2;
  pen.globalCompositeOperation = 'source-over';
  pen.clearRect(0, 0, PAINTED, PAINTED);
  pen.save();
  pen.translate(middle, middle);
  pen.rotate(turned);
  pen.drawImage(rockWithBites(stone.team, Math.min(6, stone.chips)), -middle, -middle);
  pen.restore();
  // Only on the rock itself: the bites stay open to the ice.
  pen.globalCompositeOperation = 'source-atop';
  const radius = PAINTED * 0.44;
  const across = pen.createLinearGradient(middle - radius * 0.75, middle - radius * 0.8, middle + radius * 0.75, middle + radius * 0.8);
  for (const [at, color] of [[0, 'rgba(255,244,214,.62)'], [0.36, 'rgba(255,236,200,.12)'], [0.55, 'rgba(24,18,66,0)'], [1, 'rgba(18,12,56,.66)']]) across.addColorStop(at, color);
  pen.fillStyle = across;
  pen.fillRect(0, 0, PAINTED, PAINTED);
  return scratch.canvas;
}

export function drawStone(pen, x, y, radius, stone, { faded = false, turned = 0, isNumbered = true } = {}) {
  pen.save();
  pen.globalAlpha = faded ? 0.38 : 1;
  pen.translate(x, y);
  // Dark where the stone meets the ice, then a long soft shadow away from the light.
  for (const [off, from, to, dark] of [[0.42, 0.45, 1.5, 0.4], [0.14, 0.8, 1.16, 0.55]]) {
    const shadow = pen.createRadialGradient(radius * off, radius * off, radius * from, radius * off, radius * off, radius * to);
    shadow.addColorStop(0, `rgba(26,20,72,${dark})`);
    shadow.addColorStop(1, 'rgba(26,20,72,0)');
    pen.fillStyle = shadow;
    disc(pen, radius * off, radius * off, radius * to);
  }
  const across = (radius * 2) / 0.88;
  pen.drawImage(litRock(stone, turned), -across / 2, -across / 2, across, across);
  const { light, mid, dark, ink } = HANDLES[stone.team];
  const cap = pen.createRadialGradient(-radius * 0.22, -radius * 0.28, radius * 0.05, 0, 0, radius * 0.62);
  cap.addColorStop(0, light);
  cap.addColorStop(0.55, mid);
  cap.addColorStop(1, dark);
  pen.fillStyle = 'rgba(16,10,30,.75)';
  disc(pen, radius * 0.03, radius * 0.05, radius * 0.69);
  pen.fillStyle = cap;
  disc(pen, 0, 0, radius * 0.62);
  pen.strokeStyle = 'rgba(255,255,255,.85)';
  pen.lineWidth = Math.max(1, radius * 0.07);
  pen.lineCap = 'round';
  pen.beginPath();
  pen.arc(0, 0, radius * 0.85, -2.6, -1.75);
  pen.stroke();
  // The handle is round too: a bright edge towards the light.
  pen.strokeStyle = 'rgba(255,255,255,.6)';
  pen.lineWidth = Math.max(1, radius * 0.06);
  pen.beginPath();
  pen.arc(0, 0, radius * 0.55, -2.75, -1.6);
  pen.stroke();
  pen.fillStyle = ink;
  pen.font = `900 ${Math.round(radius * 1.04)}px "Segoe UI", system-ui, sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  if (isNumbered) pen.fillText(stone.number, 0, radius * 0.06);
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
