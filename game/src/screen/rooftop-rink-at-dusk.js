// The place: a curling sheet laid on a snowy roof at dusk. The city and a burning sky stand behind the far wall,
// with the neighbours, a mended water tower and the mending bench along it, and strings of lamps light the ice.
// The still parts are painted once and kept: the roof as it stands on screen, the ice in metres, so the camera
// can move over it, and the evening light that lies on whatever ice is in view.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { HOUSE, PICTURE, PLANK, inHouse, snowAlong } from './where-things-go-on-screen.js';
import { LAMPS, drawLampShine, drawLamps, drawSnow } from './lamps-swing-and-snow-falls.js';
import { drawMendingBench } from './mending-bench-and-roof-cat.js';
import { drawNeighbours } from './neighbours-watch-from-the-roof.js';

const RING_COLORS = ['#2f67ad', '#f4f8fc', '#cf4436', '#f4f8fc'];
/** Where the top of the far wall is. */
export const PARAPET = 53;
/** The tower stands behind the wall, at the right edge. */
const TOWER = { x: 1238, size: 0.46 };
/** Sharper than the page on most screens, so it stays crisp when the picture is scaled up. */
const DETAIL = 1.5;
/** The painted ice, in metres round the button, and the pixels it has for each. */
const ICE = { fromX: -8, toX: 2.7, halfWidth: SHEET.halfWidth + 0.05, sharp: 210 };
let still = null;

/** `granite` is how many chips are missing from your eight: they lie in the jar on the mending bench. */
export function drawRooftop(pen, clock = 0, mood = 'calm', granite = 0) {
  still ??= {
    roof: paintOnce(PICTURE.width, PICTURE.height, DETAIL, (own) => {
      paintSky(own);
      paintCity(own);
      paintWaterTower(own);
      paintPlank(own);
    }),
    wall: paintOnce(PICTURE.width, PICTURE.height, DETAIL, paintWall),
    ice: paintOnce(ICE.toX - ICE.fromX, 2 * ICE.halfWidth, ICE.sharp, (own) => {
      own.translate(-ICE.fromX, ICE.halfWidth);
      paintIce(own);
    }),
    shade: paintOnce(HOUSE.width, HOUSE.height, 1, paintLight),
    shine: paintOnce(HOUSE.width, HOUSE.height, 1, (own) => {
      paintReflection(own);
      paintDrift(own);
    }),
  };
  pen.drawImage(still.roof, 0, 0, PICTURE.width, PICTURE.height);
  pen.save();
  pen.beginPath();
  pen.rect(HOUSE.x, HOUSE.y, HOUSE.width, HOUSE.height);
  pen.clip();
  const [left, top] = inHouse(ICE.fromX, -ICE.halfWidth);
  pen.drawImage(still.ice, left, top, (ICE.toX - ICE.fromX) * HOUSE.scale, 2 * ICE.halfWidth * HOUSE.scale);
  pen.globalCompositeOperation = 'multiply';
  pen.drawImage(still.shade, HOUSE.x, HOUSE.y);
  pen.globalCompositeOperation = 'source-over';
  pen.drawImage(still.shine, HOUSE.x, HOUSE.y);
  pen.restore();
  drawLampShine(pen, clock);
  drawSnow(pen, clock);
  drawNeighbours(pen, clock, mood);
  pen.drawImage(still.wall, 0, 0, PICTURE.width, PICTURE.height);
  drawMendingBench(pen, clock, mood, granite);
  drawLamps(pen, clock);
}

function paintOnce(width, height, sharp, paint) {
  const canvas = new OffscreenCanvas(Math.round(width * sharp), Math.round(height * sharp));
  const pen = canvas.getContext('2d');
  pen.scale(sharp, sharp);
  paint(pen);
  return canvas;
}

function paintSky(pen) {
  const sky = pen.createLinearGradient(0, 0, 0, 62);
  for (const [at, color] of [[0, '#1d1a45'], [0.4, '#5b2f6e'], [0.75, '#d8604f'], [1, '#ffb45e']]) sky.addColorStop(at, color);
  pen.fillStyle = sky;
  pen.fillRect(0, 0, PICTURE.width, 110);
  const sun = pen.createRadialGradient(120, 56, 4, 120, 56, 260);
  sun.addColorStop(0, 'rgba(255,240,170,.95)');
  sun.addColorStop(0.14, 'rgba(255,190,100,.6)');
  sun.addColorStop(1, 'rgba(255,140,90,0)');
  pen.fillStyle = sun;
  pen.fillRect(0, 0, 420, 110);
}

function paintCity(pen) {
  const luck = luckFromSeed(31);
  for (const [color, edge, low, tall, lit] of [['#8a4668', 'rgba(255,170,110,.35)', 46, 30, 0.05], ['#3d2650', 'rgba(255,150,100,.5)', 54, 36, 0.2]]) {
    for (let x = -12; x < PICTURE.width; ) {
      const width = 26 + luck() * 50;
      const top = low - luck() * tall;
      pen.fillStyle = color;
      pen.fillRect(x, top, width, 110 - top);
      // The low sun catches every wall that faces it.
      pen.fillStyle = edge;
      pen.fillRect(x, top, 3, 110 - top);
      pen.fillStyle = 'rgba(240,235,255,.7)';
      pen.fillRect(x, top - 1.5, width, 2);
      pen.fillStyle = '#ffd98a';
      for (let wy = top + 6; wy < 56; wy += 9) for (let wx = x + 7; wx < x + width - 5; wx += 8) if (luck() < lit) pen.fillRect(wx, wy, 3, 4.5);
      x += width + 2;
    }
  }
}

/** The far wall, brick in shadow, with snow on top, and the wooden board that holds the ice. The neighbours lean on it. */
function paintWall(pen) {
  bricks(pen, 0, PARAPET, PICTURE.width, HOUSE.y - PARAPET, '#4b2f3d', '#5f3b44');
  snowAlong(pen, -4, PARAPET + 3, PICTURE.width + 8, 9);
  pen.fillStyle = '#5a3a2c';
  pen.fillRect(0, HOUSE.y - 6, PICTURE.width, 6);
  pen.fillStyle = 'rgba(255,200,140,.35)';
  pen.fillRect(0, HOUSE.y - 6, PICTURE.width, 2);
}

function bricks(pen, x, y, width, height, mortar, brick) {
  pen.fillStyle = mortar;
  pen.fillRect(x, y, width, height);
  pen.fillStyle = brick;
  for (let row = 0; row * 8 < height; row += 1) for (let bx = x - (row % 2) * 9; bx < x + width; bx += 18) {
    const from = Math.max(x, bx);
    pen.fillRect(from, y + row * 8, Math.min(16.5, x + width - from, bx + 16.5 - from), 6.6);
  }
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

/** Polished ice mirrors the burning sky, the roofs along its far edge, and the lamps in long soft streaks. */
function paintReflection(pen) {
  const down = (deep, stops) => {
    const paint = pen.createLinearGradient(0, 0, 0, deep);
    for (const [at, color] of stops) paint.addColorStop(at, color);
    return paint;
  };
  pen.fillStyle = down(150, [[0, 'rgba(255,150,90,.42)'], [0.5, 'rgba(214,110,140,.16)'], [1, 'rgba(120,90,190,0)']]);
  pen.fillRect(0, 0, HOUSE.width, 150);
  const luck = luckFromSeed(31);
  for (let x = -10; x < HOUSE.width; ) {
    const [wide, deep] = [26 + luck() * 60, 14 + luck() * 52];
    pen.fillStyle = down(deep, [[0, 'rgba(70,46,110,.3)'], [1, 'rgba(70,46,110,.05)']]);
    pen.fillRect(x, 0, wide, deep);
    x += wide + 3;
  }
  for (const { x } of LAMPS.slice(0, 12)) {
    pen.fillStyle = down(190, [[0, 'rgba(255,222,170,.36)'], [1, 'rgba(255,222,170,0)']]);
    pen.beginPath();
    pen.moveTo(x - 4, 0);
    pen.lineTo(x + 4, 0);
    pen.lineTo(x + 15, 190);
    pen.lineTo(x - 15, 190);
    pen.fill();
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

/** The evening light on the ice, to be multiplied over it: dusk blue, warm under every lamp. */
function paintLight(own) {
  own.fillStyle = '#b3c0ef';
  own.fillRect(0, 0, HOUSE.width, HOUSE.height);
  const pool = (x, y, wide, color, strength) => {
    const glow = own.createRadialGradient(x, y, 0, x, y, wide);
    glow.addColorStop(0, `rgba(${color},${strength})`);
    glow.addColorStop(0.5, `rgba(${color},${strength * 0.55})`);
    glow.addColorStop(1, `rgba(${color},0)`);
    own.fillStyle = glow;
    own.fillRect(0, 0, HOUSE.width, HOUSE.height);
  };
  pool(HOUSE.width - 300, HOUSE.height / 2, 540, '255,250,240', 1);
  pool(290, 290, 470, '255,250,242', 0.95);
  for (const lamp of LAMPS) pool(lamp.x, lamp.y - HOUSE.y + 34, 125, '255,226,172', 0.7);
  // The last sun comes in low from the left, between the shadows of the railing.
  own.globalCompositeOperation = 'multiply';
  const evening = own.createLinearGradient(0, 0, 900, 0);
  evening.addColorStop(0, '#ffd6b4');
  evening.addColorStop(0.5, '#ffffff');
  own.fillStyle = evening;
  own.fillRect(0, 0, HOUSE.width, HOUSE.height);
  own.filter = 'blur(5px)';
  own.fillStyle = 'rgba(110,108,186,.3)';
  for (const [x, wide] of [[-60, 34], [90, 20], [210, 46]]) {
    own.beginPath();
    own.moveTo(x, HOUSE.height);
    own.lineTo(x + wide, HOUSE.height);
    own.lineTo(x + wide + 250, 0);
    own.lineTo(x + 250, 0);
    own.fill();
  }
  // Ice lies lower than the boards round it, so its edges are in shade.
  own.strokeStyle = 'rgba(60,60,130,.75)';
  own.lineWidth = 16;
  own.strokeRect(-20, 0, HOUSE.width + 20, HOUSE.height);
}

/** Wind-blown snow in the near corner of the ice, under everything that slides. */
function paintDrift(pen) {
  for (const [x, wide, deep] of [[-30, 230, 20], [430, 190, 9]]) {
    for (const [color, drop] of [['rgba(120,132,190,.55)', 4], ['#f4f7ff', 0]]) {
      pen.fillStyle = color;
      pen.beginPath();
      pen.moveTo(x, HOUSE.height + 4);
      pen.bezierCurveTo(x + wide * 0.25, HOUSE.height - deep + drop, x + wide * 0.55, HOUSE.height - deep * 1.25 + drop, x + wide, HOUSE.height + 4);
      pen.fill();
    }
  }
}

/** The club's own water tower, patched like its stones, with a big 8. The wall hides its feet. */
function paintWaterTower(pen) {
  const [x, ground] = [0, 236];
  pen.save();
  pen.translate(TOWER.x, -3);
  pen.scale(TOWER.size, TOWER.size);
  pen.strokeStyle = '#2b1c2a';
  pen.lineWidth = 7;
  pen.beginPath();
  for (const [top, foot] of [[-42, -52], [42, 52], [-16, -20], [16, 20]]) {
    pen.moveTo(x + top, 150);
    pen.lineTo(x + foot, ground);
  }
  pen.moveTo(x - 46, 176);
  pen.lineTo(x + 50, 220);
  pen.moveTo(x + 46, 176);
  pen.lineTo(x - 50, 220);
  pen.stroke();
  const tank = pen.createLinearGradient(x - 58, 0, x + 58, 0);
  for (const [at, color] of [[0, '#ffb070'], [0.12, '#b8653f'], [0.55, '#6b3b32'], [1, '#35202e']]) tank.addColorStop(at, color);
  pen.fillStyle = tank;
  pen.fillRect(x - 58, 58, 116, 98);
  pen.strokeStyle = 'rgba(30,14,24,.4)';
  pen.lineWidth = 1.5;
  for (let sx = -46; sx < 58; sx += 12) {
    pen.beginPath();
    pen.moveTo(x + sx, 58);
    pen.lineTo(x + sx, 156);
    pen.stroke();
  }
  pen.fillStyle = '#2b1c2a';
  for (const y of [70, 108, 146]) pen.fillRect(x - 59, y, 118, 3.5);
  pen.fillStyle = '#fff1d2';
  pen.font = '900 74px "Segoe UI", system-ui, sans-serif';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText('8', x - 4, 109);
  pen.fillStyle = '#9aa3b5';
  pen.save();
  pen.translate(x + 36, 128);
  pen.rotate(0.16);
  pen.fillRect(-13, -9, 27, 19);
  pen.fillStyle = '#3a3f52';
  for (const [rx, ry] of [[-10, -6], [10, -6], [-10, 6], [10, 6]]) pen.fillRect(rx - 1, ry - 1, 3, 3);
  pen.restore();
  const cone = pen.createLinearGradient(x - 66, 0, x + 66, 0);
  for (const [at, color] of [[0, '#fff2e0'], [0.45, '#dfe5ff'], [1, '#7f86bd']]) cone.addColorStop(at, color);
  pen.fillStyle = cone;
  pen.beginPath();
  pen.moveTo(x - 68, 62);
  pen.quadraticCurveTo(x - 20, 34, x, 13);
  pen.quadraticCurveTo(x + 20, 34, x + 68, 62);
  pen.quadraticCurveTo(x, 76, x - 68, 62);
  pen.fill();
  pen.restore();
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
