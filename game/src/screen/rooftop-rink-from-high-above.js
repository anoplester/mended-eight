// The place, all of it from high above: a curling sheet laid on a snowy roof at dusk, the low wall round the roof, and the town
// far below it. The still parts are painted once and kept: the roof and the streets as they stand on screen, and the ice in
// metres with the evening light that lies on it. The ice is the brightest thing in the picture.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { HOUSE, PICTURE, PLANK, inHouse } from './where-things-go-on-screen.js';
import { drawLampShine, drawLamps } from './lamps-swing-over-the-boards.js';
import { drawCars, drawSnowOverTheDrop, paintStreets } from './streets-far-below.js';
import { drawSteam, paintRoof } from './what-stands-on-the-snowy-roof.js';
import { drawMendingBench } from './mending-bench-and-roof-cat.js';
import { drawNeighbours } from './neighbours-watch-from-the-roof.js';

/** Stronger than they should look: the evening light over them takes a little away. */
const RING_COLORS = ['#1c60c4', '#fbfdff', '#e2341f', '#fbfdff'];
/** Sharper than the page on most screens, so it stays crisp when the picture is scaled up. */
const DETAIL = 1.5;
/** The painted ice, in metres round the button, and the pixels it has for each. */
const ICE = { fromX: -8.3, toX: 2.55, halfWidth: SHEET.halfWidth + 0.05, sharp: 190 };
let still = null;

/** `granite` is how many chips are missing from your eight: they lie in the tray on the mending bench. With `isLastStone` everyone on the roof bears it in their own way. `watched` is where the stone they look at is, in pixels along the picture. */
export function drawRooftop(pen, clock = 0, mood = 'calm', granite = 0, isLastStone = false, watched = null) {
  still ??= paintOnce(PICTURE.width, PICTURE.height, DETAIL, paintEverythingStill);
  pen.drawImage(still, 0, 0, PICTURE.width, PICTURE.height);
  drawCars(pen, clock);
  drawSnowOverTheDrop(pen, clock);
  drawLampShine(pen, clock);
  drawMendingBench(pen, clock, mood, granite);
  drawNeighbours(pen, clock, mood, isLastStone, watched);
  drawSteam(pen, clock);
  drawLamps(pen, clock);
}

/**
 * The painted ice in small inside `box`, light and all: the very same picture as the big one. `toX` is the metres from the button at the
 * box's right edge, `scale` the pixels a metre.
 */
export function drawIceInSmall(pen, box, toX, scale) {
  still ??= paintOnce(PICTURE.width, PICTURE.height, DETAIL, paintEverythingStill);
  const [right, middle] = inHouse(toX, 0);
  const [wide, tall] = [(box.width / scale) * HOUSE.scale, (box.height / scale) * HOUSE.scale];
  pen.drawImage(still, (right - wide) * DETAIL, (middle - tall / 2) * DETAIL, wide * DETAIL, tall * DETAIL, box.x, box.y, box.width, box.height);
}

/** The roof and the streets, then the ice, the evening light on it and its sheen, all in one picture: one is quicker to lay down than four. */
function paintEverythingStill(own) {
  paintStreets(own);
  paintRoof(own);
  paintPlank(own);
  const ice = paintOnce(ICE.toX - ICE.fromX, 2 * ICE.halfWidth, ICE.sharp, (inMetres) => {
    inMetres.translate(-ICE.fromX, ICE.halfWidth);
    paintIce(inMetres);
  });
  own.beginPath();
  own.rect(HOUSE.x, HOUSE.y, HOUSE.width, HOUSE.height);
  own.clip();
  const [left, top] = inHouse(ICE.fromX, -ICE.halfWidth);
  own.drawImage(ice, left, top, (ICE.toX - ICE.fromX) * HOUSE.scale, 2 * ICE.halfWidth * HOUSE.scale);
  own.globalCompositeOperation = 'multiply';
  own.drawImage(paintOnce(HOUSE.width, HOUSE.height, 1, paintLight), HOUSE.x, HOUSE.y);
  own.globalCompositeOperation = 'source-over';
  own.drawImage(paintOnce(HOUSE.width, HOUSE.height, 1, paintSheen), HOUSE.x, HOUSE.y);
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
    // Painted under the ice by hand: a little deeper along the rim, and its edge is soft through the ice.
    pen.strokeStyle = i % 2 ? 'rgba(90,110,170,.16)' : 'rgba(20,16,70,.2)';
    for (const wide of [0.09, 0.05, 0.02]) {
      pen.lineWidth = wide;
      pen.beginPath();
      pen.arc(0, 0, radius - wide / 2, 0, 7);
      pen.stroke();
    }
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
  // Pebble: frozen drops, each with a bright side and a dark one.
  for (let i = 0; i < 15000; i += 1) {
    const [[x, y], size] = [spot(), 0.0045 + 0.0045 * luck()];
    pen.fillStyle = 'rgba(48,66,130,.15)';
    pen.fillRect(x, y, size * 1.7, size * 1.5);
    pen.fillStyle = 'rgba(255,255,255,.42)';
    pen.fillRect(x - size * 0.7, y - size * 0.7, size * 1.5, size * 1.3);
  }
  for (let i = 0; i < 34; i += 1) {
    const [[x, y], long, lean] = [spot(), 0.3 + luck() * 1.6, (luck() - 0.5) * 0.22];
    pen.strokeStyle = luck() < 0.7 ? 'rgba(255,255,255,.4)' : 'rgba(60,80,130,.16)';
    pen.lineWidth = 0.007 + 0.008 * luck();
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x + long / 2, y + lean, x + long, y + lean * 0.4);
    pen.stroke();
  }
}

/** The evening light on the ice, to be multiplied over it: warm from the upper left, bluer towards the lower right, and the shadow of the far boards. */
function paintLight(own) {
  const { width, height } = HOUSE;
  const evening = own.createLinearGradient(0, 0, width, height);
  for (const [at, color] of [[0, '#fff7e8'], [0.4, '#f7f7fb'], [1, '#d6def6']]) evening.addColorStop(at, color);
  own.fillStyle = evening;
  own.fillRect(0, 0, width, height);
  // The far boards stand between the light and the ice.
  const shade = own.createLinearGradient(0, 0, 0, 26);
  for (const [at, dark] of [[0, 0.62], [0.35, 0.4], [1, 0]]) shade.addColorStop(at, `rgba(66,64,140,${dark})`);
  own.fillStyle = shade;
  own.fillRect(0, 0, width, 26);
  for (const [x, y, wide, tall] of [[width - 9, 0, 9, height], [0, height - 7, width, 7]]) {
    own.fillStyle = 'rgba(70,70,150,.16)';
    own.fillRect(x, y, wide, tall);
    own.fillRect(x + (wide < tall ? 4 : 0), y + (wide < tall ? 0 : 3), wide, tall);
  }
}

/** The polish on the ice: long soft bands of sky that lie across it from the upper left, and no hard edge anywhere. */
function paintSheen(own) {
  const { width, height } = HOUSE;
  // Hardly any of it over the rings: their colours stay clean.
  const [bx, by] = inHouse(0, 0);
  const clear = own.createRadialGradient(bx - HOUSE.x, by - HOUSE.y, 0, bx - HOUSE.x, by - HOUSE.y, SHEET.houseRadius * HOUSE.scale * 1.02);
  for (const [at, strength] of [[0, 0.78], [0.97, 0.78], [1, 0]]) clear.addColorStop(at, `rgba(0,0,0,${strength})`);
  own.save();
  own.translate(width / 2, height / 2);
  own.rotate(-0.52);
  for (const [at, wide, strength] of [[-430, 150, 0.4], [-250, 46, 0.26], [40, 190, 0.3], [235, 40, 0.24], [470, 120, 0.22]]) {
    const band = own.createLinearGradient(at - wide, 0, at + wide, 0);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.5, `rgba(255,255,255,${strength})`);
    band.addColorStop(1, 'rgba(255,255,255,0)');
    own.fillStyle = band;
    own.fillRect(at - wide, -width, 2 * wide, 2 * width);
  }
  own.restore();
  own.globalCompositeOperation = 'destination-out';
  own.fillStyle = clear;
  own.fillRect(0, 0, width, height);
}

/** The near edge of the roof: one thick plank. Your stones stand here. */
function paintPlank(pen) {
  const wood = pen.createLinearGradient(0, PLANK.y, 0, PLANK.y + PLANK.height);
  wood.addColorStop(0, '#a56a42');
  wood.addColorStop(0.05, '#6d4531');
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
