// The roof round the ice, from above: old snow with footprints and drifts, pipes, vents that steam, the low wall along the
// edge and the club's own water tower. Darker and softer than the ice, and all of it off the ice, the steam too.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { CORNER, HOUSE, PICTURE, PLANK, ROOF_EDGE } from './where-things-go-on-screen.js';

const ICE_RIGHT = HOUSE.x + HOUSE.width;
const ICE_BOTTOM = HOUSE.y + HOUSE.height;
const TOWER = { x: 1222, y: 644, radius: 48 };
/** Each vent: where, how large, and which way its steam drifts: over the corner, or out over the street. */
const VENTS = [
  { x: 1138, y: 612, size: 15, drift: 0 },
  { x: 1091, y: 470, size: 9, drift: 1 },
  { x: 1091, y: 230, size: 9, drift: 1 },
];

/** Everything but the ice: `draw` only reaches the roof and what lies beyond it. */
export function offTheIce(pen, draw) {
  pen.save();
  pen.beginPath();
  pen.rect(0, 0, PICTURE.width, HOUSE.y - 7);
  pen.rect(ICE_RIGHT + 7, 0, PICTURE.width - ICE_RIGHT - 7, PLANK.y);
  pen.rect(0, ICE_BOTTOM + 7, PICTURE.width, PLANK.y - ICE_BOTTOM - 7);
  pen.clip();
  draw();
  pen.restore();
}

/** The still part, painted once over the streets. */
export function paintRoof(pen) {
  const { top, right, thick } = ROOF_EDGE;
  const snow = pen.createLinearGradient(0, top, 0, PLANK.y);
  snow.addColorStop(0, '#626a9d');
  snow.addColorStop(1, '#565d92');
  pen.fillStyle = snow;
  const areas = [[0, top, right, PLANK.y - top], [right, CORNER.y, PICTURE.width - right, PLANK.y - CORNER.y]];
  for (const area of areas) pen.fillRect(...area);
  const luck = luckFromSeed(90);
  offTheIce(pen, () => {
    pen.beginPath();
    for (const area of areas) pen.rect(...area);
    pen.clip();
    // Soft hollows and drifts in the snow.
    const shade = () => (luck() < 0.5 ? 'rgba(176,186,226,.32)' : 'rgba(54,56,104,.28)');
    for (let i = 0; i < 60; i += 1) blob(pen, luck() * right, top + 10 + luck() * 40, 26 + luck() * 60, 4 + luck() * 6, shade());
    for (let i = 0; i < 24; i += 1) blob(pen, ICE_RIGHT + 8 + luck() * 22, top + luck() * 600, 5 + luck() * 8, 20 + luck() * 30, shade());
    for (let i = 0; i < 26; i += 1) blob(pen, right + luck() * 190, CORNER.y + 14 + luck() * 130, 16 + luck() * 34, 6 + luck() * 10, shade());
    paintFootprints(pen);
    paintPipes(pen);
    for (const [x, y, wide, deep] of [[60, PLANK.y + 2, 130, 10], [610, PLANK.y + 3, 170, 10], [1000, PLANK.y + 2, 110, 9], [1262, 588, 40, 14], [1150, PLANK.y, 70, 15]]) {
      blob(pen, x + 4, y + 3, wide, deep, 'rgba(40,40,90,.45)');
      blob(pen, x, y, wide, deep, '#98a1cd');
    }
    for (const vent of VENTS) paintVent(pen, vent);
  });
  paintLowWall(pen, 0, top, right + thick, thick, true);
  paintLowWall(pen, right, top, thick, CORNER.y - top + thick, false);
  paintLowWall(pen, right, CORNER.y, PICTURE.width - right, thick, true);
  paintBoards(pen);
  paintTower(pen);
}

function blob(pen, x, y, wide, deep, color) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.ellipse(x, y, wide, deep, 0, 0, 7);
  pen.fill();
}

/** Boots have gone from the bench along the ice and back. */
function paintFootprints(pen) {
  const step = (x, y, turn, i) => {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.fillStyle = 'rgba(44,46,96,.6)';
    for (const [dx, dy, wide, deep] of [[2.4, i % 2 ? 4 : -4, 4, 2.5], [-3.4, i % 2 ? 4 : -4, 2.3, 2.1]]) {
      pen.beginPath();
      pen.ellipse(dx, dy, wide, deep, 0, 0, 7);
      pen.fill();
    }
    pen.restore();
  };
  for (let i = 0; i < 24; i += 1) if (Math.abs(i - 13) > 1) step(ICE_RIGHT + 18 + 2 * Math.sin(i), 252 + i * 16, Math.PI / 2, i);
  for (let i = 0; i < 5; i += 1) step(ICE_RIGHT + 34 + i * 15, 684 + 2 * Math.sin(i), 0, i);
}

function paintPipes(pen) {
  const [from, long] = [CORNER.y + 26, 104];
  for (const [at, thick] of [[1164, 7], [1175, 5]]) {
    pen.fillStyle = 'rgba(30,28,72,.5)';
    pen.fillRect(at + 4, from + 3, thick, long);
    const metal = pen.createLinearGradient(at, 0, at + thick, 0);
    for (const [stop, color] of [[0, '#c3c9e6'], [0.35, '#8a7f98'], [1, '#4b4263']]) metal.addColorStop(stop, color);
    pen.fillStyle = metal;
    pen.fillRect(at, from, thick, long);
    pen.fillStyle = '#4b4263';
    for (let y = from; y <= from + long; y += 34) pen.fillRect(at - 1.5, y, thick + 3, 5);
  }
}

function paintVent(pen, { x, y, size }) {
  blob(pen, x + 4, y + 5, size + 2, size, 'rgba(28,26,70,.55)');
  for (const [part, color] of [[1.12, '#3a3355'], [1, '#9a93b4'], [0.72, '#1d1935']]) blob(pen, x, y, size * part, size * part, color);
  pen.strokeStyle = '#8d86aa';
  pen.lineWidth = 1.6;
  pen.beginPath();
  for (const turn of [0, 1.05, 2.1]) {
    pen.moveTo(x - Math.cos(turn) * size * 0.7, y - Math.sin(turn) * size * 0.7);
    pen.lineTo(x + Math.cos(turn) * size * 0.7, y + Math.sin(turn) * size * 0.7);
  }
  pen.stroke();
}

/** Brick seen from above, snow on its cap, a bright lip where the roof ends and a hard shadow on the roof side. */
function paintLowWall(pen, x, y, wide, deep, isAlong) {
  pen.fillStyle = 'rgba(26,24,66,.42)';
  if (isAlong) pen.fillRect(x, y + deep, wide - deep, 7);
  else pen.fillRect(x - 5, y + wide, 5, deep - wide);
  pen.fillStyle = '#8f5248';
  pen.fillRect(x, y, wide, deep);
  pen.fillStyle = '#3c2436';
  if (isAlong) for (let at = x; at < x + wide; at += 13) pen.fillRect(at, y, 1.5, deep);
  else for (let at = y; at < y + deep; at += 13) pen.fillRect(x, at, wide, 1.5);
  // Snow lies along the middle of the cap, worn through here and there.
  pen.fillStyle = '#dde2f7';
  const luck = luckFromSeed(isAlong ? 5 : 6);
  const long = isAlong ? wide : deep;
  for (let at = 0; at < long; ) {
    const piece = 40 + luck() * 90;
    pen.beginPath();
    if (isAlong) pen.roundRect(x + at, y + 2.4, Math.min(piece, long - at), deep - 4.8, 3);
    else pen.roundRect(x + 2.4, y + at, wide - 4.8, Math.min(piece, long - at), 3);
    pen.fill();
    at += piece + 6 + luck() * 12;
  }
  pen.fillStyle = '#ffce8a';
  if (isAlong) pen.fillRect(x, y, wide, 1.4);
  else pen.fillRect(x + wide - 1.4, y, 1.4, deep);
}

/** The wooden boards that hold the ice in. */
function paintBoards(pen) {
  pen.fillStyle = 'rgba(26,24,66,.4)';
  pen.fillRect(0, ICE_BOTTOM + 6, ICE_RIGHT + 10, 4);
  pen.fillRect(ICE_RIGHT + 6, HOUSE.y - 2, 4, HOUSE.height + 10);
  for (const [color, out] of [['#4a2c22', 7], ['#a8693f', 5.4], ['#6d412c', 2.6]]) {
    pen.fillStyle = color;
    pen.fillRect(0, HOUSE.y - out, ICE_RIGHT + out, out);
    pen.fillRect(0, ICE_BOTTOM, ICE_RIGHT + out, out);
    pen.fillRect(ICE_RIGHT, HOUSE.y - out, out, HOUSE.height + 2 * out);
  }
}

/** The water tower from straight above: a round patched lid with a big 8, on legs that stand on the corner of the roof. */
function paintTower(pen) {
  const { x, y, radius } = TOWER;
  pen.save();
  pen.beginPath();
  pen.rect(ICE_RIGHT + 7, 0, PICTURE.width, PLANK.y);
  pen.clip();
  blob(pen, x + 9, y + 12, radius, radius, 'rgba(14,12,44,.55)');
  blob(pen, x, y, radius, radius, '#2b1c2a');
  const lid = pen.createRadialGradient(x - 12, y - 14, 3, x, y, radius);
  for (const [at, color] of [[0, '#d98f58'], [0.6, '#8f5138'], [1, '#54302f']]) lid.addColorStop(at, color);
  blob(pen, x, y, radius - 2.5, radius - 2.5, lid);
  pen.strokeStyle = 'rgba(40,20,30,.55)';
  pen.lineWidth = 1.5;
  pen.beginPath();
  for (let i = 0; i < 10; i += 1) {
    pen.moveTo(x, y);
    pen.lineTo(x + Math.cos((i * Math.PI) / 5) * (radius - 3), y + Math.sin((i * Math.PI) / 5) * (radius - 3));
  }
  pen.stroke();
  // Snow left on the side the wind does not reach.
  pen.strokeStyle = '#b9c1e4';
  pen.lineWidth = 6;
  pen.lineCap = 'round';
  pen.beginPath();
  pen.arc(x, y, radius - 6, 0.5, 2.3);
  pen.stroke();
  pen.fillStyle = '#fff1d2';
  pen.strokeStyle = '#3a1f22';
  pen.lineWidth = 5;
  pen.lineJoin = 'round';
  pen.font = '900 56px "Segoe UI", system-ui, sans-serif';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.strokeText('8', x, y + 2);
  pen.fillText('8', x, y + 2);
  pen.restore();
}

/** Steam from each vent, thinning as it drifts. Cut off at the boards, so it never comes over the ice. */
export function drawSteam(pen, clock) {
  offTheIce(pen, () => {
    for (const [i, { x, y, size, drift }] of VENTS.entries()) {
      for (let puff = 0; puff < 7; puff += 1) {
        const age = (clock * 0.16 + puff / 7 + i * 0.21) % 1;
        const sway = 5 * Math.sin(clock * 0.8 + puff * 1.7 + i);
        const [px, py] = drift === 1 ? [x + 92 * age, y - 26 * age + sway * 0.4] : [x + 40 * age + sway * 0.6, y - 84 * age];
        const wide = size * (1 + 2 * age);
        const cloud = pen.createRadialGradient(px, py, 0, px, py, wide);
        cloud.addColorStop(0, `rgba(236,239,255,${0.85 * (1 - age) ** 1.4})`);
        cloud.addColorStop(1, 'rgba(226,230,255,0)');
        pen.fillStyle = cloud;
        pen.fillRect(px - wide, py - wide, 2 * wide, 2 * wide);
      }
    }
  });
}
