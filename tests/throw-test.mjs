// The bare throwing page: the real physics with plain drawing, to judge stone feel by hand.
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { STEP_SECONDS, createIce, createStone, releaseStone, slideOneStep } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { STONE_RADIUS } from '../game/src/stones/struck-stones-take-the-weight.js';
import { MOST_CHIPS } from '../game/src/stones/hard-hits-chip-the-stone.js';
import { restSweepers } from '../game/src/sweeping/sweeping-bends-the-line.js';
import { angleToTee, previewPath, thrownSpeed, weightFromPull } from '../game/src/shots/drag-sets-line-and-weight.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const pen = canvas.getContext('2d');

/** Two views of one sheet: the full length on the left, the house end large on the right. */
const strip = { left: 20, width: 90, bottom: 780, scale: 760 / 31.5, x0: SHEET.releaseLine - 0.6, stretch: 90 / 4.75 };
const house = { left: 150, bottom: 780, scale: 88, x0: -6.75 };
const FULL_PULL_PIXELS = 420;
const REAL_TIME_FROM = -7.5;

let ice = createIce(SHEET);
let turn = 1;
let chips = 0;
let fast = true;
let drag = null;
let slide = null;
let sweeping = false;
let owed = 0;
let last = performance.now();
let notes = 'No throw yet.';
let big = 'Pull down on the ice to throw';

const inStrip = (x, y) => [strip.left + strip.width / 2 + y * strip.stretch, strip.bottom - (x - strip.x0) * strip.scale];
const toHouse = (x, y) => [house.left + 300 + y * house.scale, house.bottom - (x - house.x0) * house.scale];

function aimFrom(event) {
  const pull = Math.max(0, Math.min(1, (event.clientY - drag.startY) / FULL_PULL_PIXELS));
  const line = Math.max(-2.2, Math.min(2.2, drag.startLine + (event.clientX - drag.startX) / house.scale));
  return { pull, line };
}

canvas.addEventListener('pointerdown', (event) => {
  if (slide) return;
  canvas.setPointerCapture(event.pointerId);
  drag = { startX: event.clientX, startY: event.clientY, startLine: 0, pull: 0, line: 0, trail: [] };
});
canvas.addEventListener('pointermove', (event) => {
  if (!drag) return;
  Object.assign(drag, aimFrom(event));
  drag.trail.push({ at: performance.now(), pull: drag.pull });
});
canvas.addEventListener('pointercancel', () => (drag = null));
canvas.addEventListener('pointerup', (event) => {
  if (!drag) return;
  Object.assign(drag, aimFrom(event));
  const weight = weightFromPull(drag.pull);
  const { line, trail, pull } = drag;
  drag = null;
  if (weight === null) return;
  // How fast the hand was still pulling over the last tenth of a second.
  const now = performance.now();
  const recent = trail.filter((point) => now - point.at < 100);
  const pullPerSecond = recent.length > 1 ? (pull - recent[0].pull) / 0.1 : 0;
  const speed = thrownSpeed(weight, pullPerSecond, Math.random() * 2 - 1);
  ice.events = [];
  ice.stones = ice.stones.filter((stone) => stone.inPlay);
  const stone = releaseStone(ice, createStone({ chips }), { speed, angle: angleToTee(SHEET, line), turn });
  slide = { stone, called: weight, speed, line, hog: null, swept: 0, trail: [], chipsBefore: chips };
  big = `CALLED ${weight.speed.toFixed(2)}  THROWN ${speed.toFixed(2)}`;
});

addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    sweeping = true;
    event.preventDefault();
  } else if (event.repeat) return;
  else if (event.code === 'KeyT') $('turn').click();
  else if (event.code === 'KeyC') $('chips').click();
  else if (event.code === 'KeyR') $('clear').click();
});
addEventListener('keyup', (event) => {
  if (event.code === 'Space') sweeping = false;
});
addEventListener('blur', () => (sweeping = false));

const buttons = {
  turn: () => (turn = -turn),
  chips: () => (chips = (chips + 1) % (MOST_CHIPS + 1)),
  pace: () => (fast = !fast),
  target: () => {
    if (slide) return;
    const spots = [[0, 0], [-0.9, 0.5], [0.6, -0.7], [-3, 0], [-0.8, -0.9], [0.9, 0.8]];
    const free = spots.find(([x, y]) => ice.stones.every((stone) => !stone.inPlay || Math.hypot(stone.x - x, stone.y - y) > 2 * STONE_RADIUS));
    if (free) ice.stones.push(createStone({ team: 1, x: free[0], y: free[1] }));
  },
  clear: () => {
    slide = null;
    ice = createIce(SHEET, [], 1);
  },
};
for (const [id, act] of Object.entries(buttons)) {
  $(id).addEventListener('click', (event) => {
    act();
    event.currentTarget.blur();
    label();
  });
}
function label() {
  $('turn').textContent = turn === 1 ? 'Turn: curls right (T)' : 'Turn: curls left (T)';
  $('chips').textContent = `Chips: ${chips} (C)`;
  $('pace').textContent = fast ? 'Long slide: 2x' : 'Long slide: 1x';
}

function advance(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!slide) return;
  const pace = fast && slide.stone.inPlay && slide.stone.x < REAL_TIME_FROM && !slide.stone.hasTouched ? 2 : 1;
  owed += elapsed * pace;
  while (owed >= STEP_SECONDS && slide) {
    owed -= STEP_SECONDS;
    const moving = slideOneStep(ice, sweeping);
    if (ice.sweepStrength > 0) {
      slide.swept += STEP_SECONDS;
      slide.trail.push({ x: slide.stone.x, y: slide.stone.y });
    }
    if (slide.hog === null && slide.stone.x >= SHEET.farHogLine) slide.hog = ice.seconds;
    for (const event of ice.events.splice(0)) {
      if (event.type === 'out' && event.stone === slide.stone) big = `${big.startsWith('HARD HIT') ? `${big}, then ` : ''}OUT: ${event.reason.toUpperCase()}`;
      if (event.type === 'hit' && event.chipped.length > 0) big = `HARD HIT ${event.speed.toFixed(1)} m/s: ${event.chipped.length === 2 ? 'BOTH STONES CHIPPED' : 'STONE CHIPPED'}`;
    }
    if (!moving) finish();
  }
}

function finish() {
  const { stone, line, called, speed, hog, swept, chipsBefore } = slide;
  const aimedY = (line * (stone.x - SHEET.releaseLine)) / -SHEET.releaseLine;
  notes = [
    `${called.zone.name}, ${chipsBefore} chips`,
    `called ${called.speed.toFixed(3)} m/s, thrown ${speed.toFixed(3)} (${(100 * (speed / called.speed - 1)).toFixed(1)}%)`,
    `hog to hog   ${hog === null ? 'never got there' : `${hog.toFixed(1)} s`}`,
    `curl         ${Math.abs(stone.y - aimedY).toFixed(2)} m${stone.hasTouched ? ' (after a hit)' : ''}`,
    `swept        ${swept.toFixed(1)} s, sweepers at ${(100 * ice.sweeperEnergy).toFixed(0)}%`,
    stone.inPlay ? `from button  ${Math.hypot(stone.x, stone.y).toFixed(2)} m` : 'out of play',
  ].join('\n');
  ice.sweeperEnergy = restSweepers(ice.sweeperEnergy, 0.15);
  slide = null;
}

function line(points, color, width, dash = []) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.setLineDash(dash);
  pen.beginPath();
  points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.stroke();
  pen.setLineDash([]);
}

function drawSheet(place, scale, wide) {
  const [left, top] = place(3, -SHEET.halfWidth);
  const [right, bottom] = place(wide, SHEET.halfWidth);
  pen.fillStyle = '#eaf2f7';
  pen.fillRect(left, top, right - left, bottom - top);
  const [cx, cy] = place(0, 0);
  for (const [i, color] of ['#2f6fb5', '#ffffff', '#c8373b', '#ffffff'].entries()) {
    pen.fillStyle = color;
    pen.beginPath();
    pen.ellipse(cx, cy, SHEET.ringRadii[i] * scale[0], SHEET.ringRadii[i] * scale[1], 0, 0, 7);
    pen.fill();
  }
  const across = (x, color, width) => line([place(x, -SHEET.halfWidth), place(x, SHEET.halfWidth)], color, width);
  across(0, '#777', 1);
  across(SHEET.backLine, '#777', 1);
  across(SHEET.farHogLine, '#c8373b', 5);
  line([place(3, 0), place(wide, 0)], '#999', 1);
}

function drawStones(place, scale) {
  for (const stone of ice.stones) {
    if (!stone.inPlay) continue;
    const [x, y] = place(stone.x, stone.y);
    pen.fillStyle = stone.team === 0 ? '#e0a526' : '#3a4152';
    pen.strokeStyle = '#111';
    pen.lineWidth = 2;
    pen.beginPath();
    pen.arc(x, y, Math.max(4, STONE_RADIUS * scale), 0, 7);
    pen.fill();
    pen.stroke();
    if (scale > 50) {
      pen.fillStyle = stone.team === 0 ? '#111' : '#fff';
      pen.font = 'bold 13px system-ui';
      pen.textAlign = 'center';
      pen.fillText(stone.chips || '', x, y + 5);
    }
  }
}

function draw() {
  pen.fillStyle = '#1c2230';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  for (const [place, scale, from] of [[inStrip, [strip.stretch, strip.scale], strip.x0], [toHouse, [house.scale, house.scale], house.x0]]) {
    pen.save();
    drawSheet(place, scale, from);
    if (slide) for (const point of slide.trail) {
      const [x, y] = place(point.x, point.y);
      pen.fillStyle = 'rgba(70,140,190,.25)';
      pen.fillRect(x - 0.14 * scale[0], y - 1, 0.28 * scale[0], 3);
    }
    if (drag) {
      const weight = weightFromPull(drag.pull);
      if (weight) {
        const path = previewPath(ice, { chips, speed: weight.speed, angle: angleToTee(SHEET, drag.line), turn });
        const fadeEnd = SHEET.farHogLine + 2.2;
        for (let i = 1; i < path.length; i += 1) {
          const seen = Math.min(1, (fadeEnd - path[i].x) / 2.2);
          if (seen > 0) line([place(path[i - 1].x, path[i - 1].y), place(path[i].x, path[i].y)], `rgba(190,60,20,${seen})`, 3);
        }
      }
      const [bx, by] = place(0, drag.line);
      line([[bx - 9, by], [bx + 9, by]], '#111', 3);
      line([[bx, by - 9], [bx, by + 9]], '#111', 3);
    }
    drawStones(place, scale[0]);
    pen.restore();
  }
  if (drag) {
    const weight = weightFromPull(drag.pull);
    big = weight ? `${weight.zone.name}  ${weight.speed.toFixed(2)} m/s` : 'Pull down for weight';
  }
  $('big').textContent = big;
  $('read').textContent = notes;
}

function frame(now) {
  advance(now);
  draw();
  requestAnimationFrame(frame);
}
label();
requestAnimationFrame(frame);
