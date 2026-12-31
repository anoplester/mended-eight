// The place, all of it from high above: a curling sheet laid on a snowy roof at dusk, the low wall round the roof, and the town
// far below it. The still parts are painted once and kept: the roof and the streets as they stand on screen, and the ice in
// metres with the evening light that lies on it. The ice is the brightest thing in the picture.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { HOUSE, PICTURE, PLANK, inHouse } from './where-things-go-on-screen.js';
import { LAMPS, drawLampShine, drawLamps } from './lamps-swing-over-the-boards.js';
import { drawCars, drawSnowOverTheDrop, paintStreets } from './streets-far-below.js';
import { drawSteam, paintRoof } from './what-stands-on-the-snowy-roof.js';
import { drawMendingBench } from './mending-bench-and-roof-cat.js';
import { drawNeighbours } from './neighbours-watch-from-the-roof.js';

const RING_COLORS = ['#2f67ad', '#f4f8fc', '#cf4436', '#f4f8fc'];
/** Sharper than the page on most screens, so it stays crisp when the picture is scaled up. */
const DETAIL = 1.5;
/** The painted ice, in metres round the button, and the pixels it has for each. */
const ICE = { fromX: -8.3, toX: 2.55, halfWidth: SHEET.halfWidth + 0.05, sharp: 190 };
let still = null;

/** `granite` is how many chips are missing from your eight: they lie in the tray on the mending bench. With `isLastStone` everyone leans in. */
export function drawRooftop(pen, clock = 0, mood = 'calm', granite = 0, isLastStone = false) {
  still ??= {
    roof: paintOnce(PICTURE.width, PICTURE.height, DETAIL, (own) => {
      paintStreets(own);
      paintRoof(own);
      paintPlank(own);
    }),
    ice: paintOnce(ICE.toX - ICE.fromX, 2 * ICE.halfWidth, ICE.sharp, (own) => {
      own.translate(-ICE.fromX, ICE.halfWidth);
      paintIce(own);
    }),
    shade: paintOnce(HOUSE.width, HOUSE.height, 1, paintLight),
  };
  pen.drawImage(still.roof, 0, 0, PICTURE.width, PICTURE.height);
  drawCars(pen, clock);
  drawSnowOverTheDrop(pen, clock);
  pen.save();
  pen.beginPath();
  pen.rect(HOUSE.x, HOUSE.y, HOUSE.width, HOUSE.height);
  pen.clip();
  const [left, top] = inHouse(ICE.fromX, -ICE.halfWidth);
  pen.drawImage(still.ice, left, top, (ICE.toX - ICE.fromX) * HOUSE.scale, 2 * ICE.halfWidth * HOUSE.scale);
  pen.globalCompositeOperation = 'multiply';
  pen.drawImage(still.shade, HOUSE.x, HOUSE.y);
  pen.restore();
  drawLampShine(pen, clock);
  drawMendingBench(pen, clock, mood, granite);
  drawNeighbours(pen, clock, mood, isLastStone);
  drawSteam(pen, clock);
  drawLamps(pen, clock);
}

function paintOnce(width, height, sharp, paint) {
  const canvas = new OffscreenCanvas(Math.round(width * sharp), Math.round(height * sharp));
  const pen = canvas.getContext('2d');
  pen.scale(sharp, sharp);
  paint(pen);
  return canvas;
}

/** The rings, lines and club mark under the ice, and its worn skin. Drawn in metres, with the button at 0, 0. */
function paintIce(pen) {
  const [left, wide, deep] = [ICE.fromX, ICE.toX - ICE.fromX, 2 * ICE.halfWidth];
  pen.fillStyle = '#f3f8fd';
  pen.fillRect(left, -ICE.halfWidth, wide, deep);
  SHEET.ringRadii.forEach((radius, i) => {
    pen.fillStyle = RING_COLORS[i];
    pen.beginPath();
    pen.arc(0, 0, radius, 0, 7);
    pen.fill();
  });
  const across = (x, color, width) => {
    pen.fillStyle = color;
    pen.fillRect(x - width / 2, -ICE.halfWidth, width, deep);
  };
  pen.fillStyle = 'rgba(30,34,70,.4)';
  pen.fillRect(left, -0.008, wide, 0.016);
  across(0, 'rgba(30,34,70,.4)', 0.016);
  across(SHEET.backLine, 'rgba(30,34,70,.4)', 0.016);
  across(SHEET.farHogLine, '#cf4436', 0.1);
  pen.save();
  pen.translate(-3.75, 0);
  pen.scale(1 / 125, 1 / 125);
  paintClubMark(pen);
  pen.restore();
  paintIceSkin(pen);
}

/** The club's mark under the ice: an 8 made of two rings, broken and pinned together again. */
function paintClubMark(pen) {
  pen.rotate(-0.12);
  // Only just there: it must never be taken for a stone or a path.
  pen.globalAlpha = 0.075;
  pen.lineWidth = 34;
  for (const [cy, radius] of [[-72, 62], [66, 78]]) {
    pen.strokeStyle = '#e8912a';
    pen.beginPath();
    pen.arc(0, cy, radius, 0, 7);
    pen.stroke();
  }
  // The crack, and the steel staples that hold it.
  pen.globalAlpha = 0.5;
  pen.strokeStyle = '#f3f8fd';
  pen.lineWidth = 7;
  pen.beginPath();
  for (const [i, [cx, cy]] of [[-96, -122], [-52, -84], [-22, -40], [18, -8], [26, 44], [66, 84], [98, 132]].entries()) i === 0 ? pen.moveTo(cx, cy) : pen.lineTo(cx, cy);
  pen.stroke();
  pen.globalAlpha = 0.11;
  pen.strokeStyle = '#4c5878';
  pen.lineWidth = 6;
  for (const [cx, cy, lean] of [[-60, -92, 0.8], [20, 0, 0.3], [74, 96, 0.8]]) {
    pen.save();
    pen.translate(cx, cy);
    pen.rotate(lean + Math.PI / 2);
    pen.strokeRect(-20, -5, 40, 10);
    pen.restore();
  }
}

/** Pebble, old scratches and frost, in metres. */
function paintIceSkin(pen) {
  const luck = luckFromSeed(12);
  const spot = () => [ICE.fromX + luck() * (ICE.toX - ICE.fromX), ICE.halfWidth * (2 * luck() - 1)];
  for (let i = 0; i < 5200; i += 1) {
    pen.fillStyle = luck() < 0.6 ? 'rgba(255,255,255,.3)' : 'rgba(40,60,110,.1)';
    pen.fillRect(...spot(), 0.013, 0.011);
  }
  for (let i = 0; i < 70; i += 1) {
    const [[x, y], long, lean] = [spot(), 0.3 + luck() * 1.6, (luck() - 0.5) * 0.22];
    pen.strokeStyle = luck() < 0.7 ? 'rgba(255,255,255,.4)' : 'rgba(60,80,130,.16)';
    pen.lineWidth = 0.007 + 0.008 * luck();
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x + long / 2, y + lean, x + long, y + lean * 0.4);
    pen.stroke();
  }
}

/** The evening light on the ice, to be multiplied over it: a breath of dusk blue, warm under every lamp, deeper along the boards. */
function paintLight(own) {
  own.fillStyle = '#d3dcf8';
  own.fillRect(0, 0, HOUSE.width, HOUSE.height);
  const pool = (x, y, wide, color, strength) => {
    const glow = own.createRadialGradient(x, y, 0, x, y, wide);
    glow.addColorStop(0, `rgba(${color},${strength})`);
    glow.addColorStop(0.5, `rgba(${color},${strength * 0.55})`);
    glow.addColorStop(1, `rgba(${color},0)`);
    own.fillStyle = glow;
    own.fillRect(0, 0, HOUSE.width, HOUSE.height);
  };
  const [button, middle] = inHouse(0, 0);
  pool(button, middle - HOUSE.y, 560, '255,253,248', 1);
  pool(210, HOUSE.height / 2, 480, '255,253,250', 0.95);
  for (const lamp of LAMPS) pool(lamp.x - HOUSE.x, lamp.y - HOUSE.y, 95, '255,236,204', 0.5);
  // Ice lies lower than the boards round it, so its edges are in shade.
  own.strokeStyle = 'rgba(60,60,130,.6)';
  own.lineWidth = 9;
  own.strokeRect(-20, 0, HOUSE.width + 20, HOUSE.height);
}

/** The near edge of the roof: one thick plank. Your stones stand here. */
function paintPlank(pen) {
  const wood = pen.createLinearGradient(0, PLANK.y, 0, PLANK.y + PLANK.height);
  wood.addColorStop(0, '#5b3b2d');
  wood.addColorStop(0.12, '#43291f');
  wood.addColorStop(1, '#22151a');
  pen.fillStyle = wood;
  pen.fillRect(PLANK.x, PLANK.y, PLANK.width, PLANK.height);
  const luck = luckFromSeed(77);
  for (let i = 0; i < 46; i += 1) {
    pen.strokeStyle = luck() < 0.5 ? 'rgba(255,200,140,.07)' : 'rgba(10,4,10,.3)';
    pen.lineWidth = 1 + luck();
    const [x, y, long] = [luck() * 1200 - 60, PLANK.y + 8 + luck() * 98, 120 + luck() * 400];
    pen.beginPath();
    pen.moveTo(x, y);
    pen.bezierCurveTo(x + long / 3, y + 3 - luck() * 6, x + long / 1.5, y + 3 - luck() * 6, x + long, y);
    pen.stroke();
  }
}
