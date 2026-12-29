// The place: a curling sheet laid on a snowy roof at dusk. The city and a burning sky stand behind the
// parapet, a mended water tower and a smoking chimney behind the house, and strings of lamps light the ice.
// The still parts are painted once and kept; smoke, lamps and the neighbours move.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { HOUSE, PICTURE, PLANK, STRIP, inHouse, inStrip, snowAlong } from './where-things-go-on-screen.js';

const RING_COLORS = ['#2f67ad', '#f4f8fc', '#cf4436', '#f4f8fc'];
const PARAPET = 84;
/** Sharper than the page on most screens, so it stays crisp when the picture is scaled up. */
const DETAIL = 1.5;
const LAMPS = [
  ...Array.from({ length: 12 }, (_, i) => ({ x: 34 + i * 96, y: 101 + 7 * Math.sin(i * 2.1) })),
  ...Array.from({ length: 5 }, (_, i) => ({ x: 1083 + 4 * Math.sin(i * 1.7), y: 186 + i * 116 })),
];
let still = null;

export function drawRooftop(pen, clock = 0, isCheering = false) {
  if (still === null) {
    still = new OffscreenCanvas(PICTURE.width * DETAIL, PICTURE.height * DETAIL);
    const own = still.getContext('2d');
    own.scale(DETAIL, DETAIL);
    paintSky(own);
    paintCity(own);
    paintRoof(own);
    paintIce(own);
    paintBoards(own);
    paintDrift(own);
    paintWaterTower(own, 1176, 236);
    paintChimney(own, 1206, 470);
    paintPlank(own);
  }
  pen.drawImage(still, 0, 0, PICTURE.width, PICTURE.height);
  drawSmoke(pen, clock);
  drawNeighbours(pen, clock, isCheering);
  drawLamps(pen, clock);
}

function paintSky(pen) {
  const sky = pen.createLinearGradient(0, 0, 0, 100);
  for (const [at, color] of [[0, '#1d1a45'], [0.4, '#5b2f6e'], [0.75, '#d8604f'], [1, '#ffb45e']]) sky.addColorStop(at, color);
  pen.fillStyle = sky;
  pen.fillRect(0, 0, PICTURE.width, 110);
  const sun = pen.createRadialGradient(120, 92, 4, 120, 92, 260);
  sun.addColorStop(0, 'rgba(255,240,170,.95)');
  sun.addColorStop(0.14, 'rgba(255,190,100,.6)');
  sun.addColorStop(1, 'rgba(255,140,90,0)');
  pen.fillStyle = sun;
  pen.fillRect(0, 0, 420, 110);
}

function paintCity(pen) {
  const luck = luckFromSeed(31);
  for (const [color, edge, low, tall, lit] of [['#8a4668', 'rgba(255,170,110,.35)', 78, 34, 0.05], ['#3d2650', 'rgba(255,150,100,.5)', 88, 44, 0.2]]) {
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
      for (let wy = top + 6; wy < 96; wy += 9) for (let wx = x + 7; wx < x + width - 5; wx += 8) if (luck() < lit) pen.fillRect(wx, wy, 3, 4.5);
      x += width + 2;
    }
  }
}

function paintRoof(pen) {
  // The far parapet, brick in shadow, with snow on top.
  bricks(pen, 0, PARAPET, PICTURE.width, 30, '#4b2f3d', '#5f3b44');
  snowAlong(pen, -4, PARAPET + 2, PICTURE.width + 8, 9);
  const roof = pen.createLinearGradient(1060, 0, 1280, 0);
  roof.addColorStop(0, '#a9b3dc');
  roof.addColorStop(1, '#5d6296');
  pen.fillStyle = roof;
  pen.fillRect(1060, 112, 220, 590);
  // Trodden snow: drifts lit from the left, hollows in blue.
  const luck = luckFromSeed(5);
  for (let i = 0; i < 70; i += 1) {
    const [x, y, wide] = [1075 + luck() * 215, 120 + luck() * 575, 14 + luck() * 42];
    pen.fillStyle = luck() < 0.5 ? 'rgba(238,241,255,.28)' : 'rgba(52,50,110,.13)';
    pen.beginPath();
    pen.ellipse(x, y, wide, wide * 0.32, -0.12, 0, 7);
    pen.fill();
  }
  pen.fillStyle = 'rgba(48,46,100,.4)';
  for (let i = 0; i < 16; i += 1) {
    pen.beginPath();
    pen.ellipse(1112 + 9 * (i % 2) + i * 5.5, 318 + i * 21, 4, 6.5, 0.4, 0, 7);
    pen.fill();
  }
  // The right-hand parapet, seen from above.
  bricks(pen, 1262, 100, 18, 600, '#4b2f3d', '#6b4248');
  pen.fillStyle = '#eef2ff';
  pen.beginPath();
  pen.moveTo(1256, 98);
  for (let y = 98; y <= 700; y += 14) pen.quadraticCurveTo(1254 + 4 * Math.sin(y * 0.3), y - 7, 1258 + 3 * Math.sin(y * 0.11), y);
  pen.lineTo(1270, 700);
  pen.lineTo(1270, 98);
  pen.fill();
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

/** Painted rings under ice, then one layer of light laid over them: dusk blue, warm under every lamp. */
function paintIce(pen) {
  pen.save();
  pen.beginPath();
  pen.rect(HOUSE.x, HOUSE.y, HOUSE.width, HOUSE.height);
  pen.clip();
  pen.fillStyle = '#f3f8fd';
  pen.fillRect(HOUSE.x, HOUSE.y, HOUSE.width, HOUSE.height);
  const [cx, cy] = inHouse(0, 0);
  SHEET.ringRadii.forEach((radius, i) => {
    pen.fillStyle = RING_COLORS[i];
    pen.beginPath();
    pen.arc(cx, cy, radius * HOUSE.scale, 0, 7);
    pen.fill();
  });
  const across = (x, color, width) => {
    pen.fillStyle = color;
    pen.fillRect(inHouse(x, 0)[0] - width / 2, HOUSE.y, width, HOUSE.height);
  };
  pen.fillStyle = 'rgba(30,34,70,.4)';
  pen.fillRect(HOUSE.x, cy - 1, HOUSE.width, 2);
  across(0, 'rgba(30,34,70,.4)', 2);
  across(SHEET.backLine, 'rgba(30,34,70,.4)', 2);
  across(SHEET.farHogLine, '#cf4436', 12);
  paintClubMark(pen, ...inHouse(-4.35, 0));
  paintIceSkin(pen);
  paintReflection(pen);
  paintLight(pen);
  // The parapet lamps shine back out of the ice in long soft streaks.
  pen.globalCompositeOperation = 'screen';
  for (const lamp of LAMPS.slice(0, 12)) {
    const streak = pen.createLinearGradient(0, HOUSE.y, 0, HOUSE.y + 190);
    streak.addColorStop(0, 'rgba(255,196,110,.36)');
    streak.addColorStop(1, 'rgba(255,196,110,0)');
    pen.fillStyle = streak;
    pen.beginPath();
    pen.moveTo(lamp.x - 4, HOUSE.y);
    pen.lineTo(lamp.x + 4, HOUSE.y);
    pen.lineTo(lamp.x + 15, HOUSE.y + 190);
    pen.lineTo(lamp.x - 15, HOUSE.y + 190);
    pen.fill();
  }
  pen.restore();
}

/** The club's mark under the ice: an 8 made of two rings, broken and pinned together again. */
function paintClubMark(pen, x, y) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(-0.12);
  pen.globalAlpha = 0.3;
  pen.lineWidth = 34;
  for (const [cy, radius] of [[-72, 62], [66, 78]]) {
    pen.strokeStyle = '#e8912a';
    pen.beginPath();
    pen.arc(0, cy, radius, 0, 7);
    pen.stroke();
  }
  // The crack, and the steel staples that hold it.
  pen.globalAlpha = 0.75;
  pen.strokeStyle = '#f3f8fd';
  pen.lineWidth = 7;
  pen.beginPath();
  for (const [i, [cx, cy]] of [[-96, -122], [-52, -84], [-22, -40], [18, -8], [26, 44], [66, 84], [98, 132]].entries()) i === 0 ? pen.moveTo(cx, cy) : pen.lineTo(cx, cy);
  pen.stroke();
  pen.globalAlpha = 0.42;
  pen.strokeStyle = '#4c5878';
  pen.lineWidth = 6;
  for (const [cx, cy, lean] of [[-60, -92, 0.8], [20, 0, 0.3], [74, 96, 0.8]]) {
    pen.save();
    pen.translate(cx, cy);
    pen.rotate(lean + Math.PI / 2);
    pen.strokeRect(-20, -5, 40, 10);
    pen.restore();
  }
  pen.restore();
}

/** Polished ice mirrors the burning sky and the roofs along its far edge. */
function paintReflection(pen) {
  const sky = pen.createLinearGradient(0, HOUSE.y, 0, HOUSE.y + 150);
  sky.addColorStop(0, 'rgba(255,150,90,.42)');
  sky.addColorStop(0.5, 'rgba(214,110,140,.16)');
  sky.addColorStop(1, 'rgba(120,90,190,0)');
  pen.fillStyle = sky;
  pen.fillRect(0, HOUSE.y, HOUSE.width, 150);
  const luck = luckFromSeed(31);
  for (let x = -10; x < HOUSE.width; ) {
    const [wide, deep] = [26 + luck() * 60, 14 + luck() * 52];
    const roof = pen.createLinearGradient(0, HOUSE.y, 0, HOUSE.y + deep);
    roof.addColorStop(0, 'rgba(70,46,110,.3)');
    roof.addColorStop(1, 'rgba(70,46,110,.05)');
    pen.fillStyle = roof;
    pen.fillRect(x, HOUSE.y, wide, deep);
    x += wide + 3;
  }
}

/** Pebble, old scratches and frost. */
function paintIceSkin(pen) {
  const luck = luckFromSeed(12);
  for (let i = 0; i < 5200; i += 1) {
    pen.fillStyle = luck() < 0.6 ? 'rgba(255,255,255,.3)' : 'rgba(40,60,110,.1)';
    pen.fillRect(luck() * HOUSE.width, HOUSE.y + luck() * HOUSE.height, 1.6, 1.3);
  }
  for (let i = 0; i < 70; i += 1) {
    const [x, y, long, lean] = [luck() * HOUSE.width, HOUSE.y + luck() * HOUSE.height, 40 + luck() * 190, (luck() - 0.5) * 26];
    pen.strokeStyle = luck() < 0.7 ? 'rgba(255,255,255,.4)' : 'rgba(60,80,130,.16)';
    pen.lineWidth = 0.8 + luck();
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x + long / 2, y + lean, x + long, y + lean * 0.4);
    pen.stroke();
  }
}

function paintLight(pen) {
  const light = new OffscreenCanvas(HOUSE.width, HOUSE.height);
  const own = light.getContext('2d');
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
  const [hx, hy] = inHouse(0, 0);
  pool(hx - 40, hy - HOUSE.y, 520, '255,250,240', 1);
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
  own.filter = 'none';
  pen.globalCompositeOperation = 'multiply';
  pen.drawImage(light, HOUSE.x, HOUSE.y);
  pen.globalCompositeOperation = 'source-over';
}

/** Wind-blown snow over the near boards and into the corners of the ice, clear of play. */
function paintDrift(pen) {
  for (const [x, wide, deep] of [[-30, 250, 30], [420, 210, 15], [860, 240, 22]]) {
    for (const [color, drop] of [['rgba(120,132,190,.55)', 5], ['#f4f7ff', 0]]) {
      pen.fillStyle = color;
      pen.beginPath();
      pen.moveTo(x, HOUSE.y + HOUSE.height + 4);
      pen.bezierCurveTo(x + wide * 0.25, HOUSE.y + HOUSE.height - deep + drop, x + wide * 0.55, HOUSE.y + HOUSE.height - deep * 1.25 + drop, x + wide, HOUSE.y + HOUSE.height + 4);
      pen.fill();
    }
  }
}

/** Wooden boards round the ice, snow heaped against them, and the whole sheet in small in the near one. */
function paintBoards(pen) {
  const wood = (x, y, width, height) => {
    pen.fillStyle = '#5a3a2c';
    pen.fillRect(x, y, width, height);
    pen.fillStyle = 'rgba(255,200,140,.35)';
    pen.fillRect(x, y, width, 2);
  };
  wood(0, HOUSE.y - 7, HOUSE.width + 8, 7);
  wood(HOUSE.width, HOUSE.y - 7, 9, HOUSE.height + 14);
  wood(0, HOUSE.y + HOUSE.height, HOUSE.width + 9, 25);
  snowAlong(pen, -4, HOUSE.y - 4, HOUSE.width + 14, 7);
  pen.fillStyle = '#eef2ff';
  pen.beginPath();
  pen.moveTo(1086, 104);
  for (let y = 104; y <= 692; y += 16) pen.quadraticCurveTo(1096 + 5 * Math.sin(y * 0.2), y - 8, 1090 + 4 * Math.sin(y * 0.07), y);
  pen.lineTo(1086, 692);
  pen.fill();
  pen.fillStyle = '#dfe9f6';
  pen.fillRect(STRIP.x, STRIP.y, STRIP.width, STRIP.height);
  const [bx, by] = inStrip(0, 0);
  const scale = (STRIP.width / (STRIP.toX - STRIP.fromX));
  SHEET.ringRadii.slice(0, 3).forEach((radius, i) => {
    pen.fillStyle = RING_COLORS[i];
    pen.beginPath();
    pen.ellipse(bx, by, radius * scale, Math.min(STRIP.height / 2, (radius * STRIP.height) / (2 * SHEET.halfWidth)), 0, 0, 7);
    pen.fill();
  });
  pen.fillStyle = '#cf4436';
  for (const line of [SHEET.releaseLine, SHEET.farHogLine]) pen.fillRect(inStrip(line, 0)[0] - 1.5, STRIP.y, 3, STRIP.height);
}

/** The club's own water tower, patched like its stones, with a big 8. `ground` is where its feet stand. */
function paintWaterTower(pen, x, ground) {
  pen.save();
  pen.fillStyle = 'rgba(40,36,90,.42)';
  pen.beginPath();
  pen.ellipse(x + 34, ground + 6, 74, 15, 0.12, 0, 7);
  pen.fill();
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

function paintChimney(pen, x, y) {
  pen.fillStyle = 'rgba(40,36,90,.42)';
  pen.beginPath();
  pen.moveTo(x - 30, y + 92);
  pen.lineTo(x + 30, y + 92);
  pen.lineTo(x + 74, y + 112);
  pen.lineTo(x + 16, y + 112);
  pen.fill();
  bricks(pen, x - 32, y, 64, 92, '#4a2a30', '#9a4f3e');
  const shade = pen.createLinearGradient(x - 32, 0, x + 32, 0);
  shade.addColorStop(0, 'rgba(255,170,90,.35)');
  shade.addColorStop(0.4, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(20,10,40,.55)');
  pen.fillStyle = shade;
  pen.fillRect(x - 32, y, 64, 92);
  pen.fillStyle = '#2a1a22';
  pen.beginPath();
  pen.ellipse(x, y - 2, 34, 11, 0, 0, 7);
  pen.fill();
  pen.fillStyle = '#ff9a4a';
  pen.beginPath();
  pen.ellipse(x, y - 1, 17, 5, 0, 0, 7);
  pen.fill();
  snowAlong(pen, x - 36, y + 3, 22, 9);
  snowAlong(pen, x + 14, y + 3, 22, 9);
}

/** The near edge of the roof: one thick plank with snow behind it. Your stones stand here. */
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
  snowAlong(pen, 1072, PLANK.y + 3, 214, 11);
}

function drawSmoke(pen, clock) {
  for (let i = 0; i < 7; i += 1) {
    const age = (clock * 0.16 + i / 7) % 1;
    pen.fillStyle = `rgba(214,204,232,${0.34 * (1 - age) * Math.min(1, age * 8)})`;
    pen.beginPath();
    pen.arc(1206 + age * 46 + 9 * Math.sin(i * 2 + clock * 0.7), 462 - age * 150, 9 + age * 24, 0, 7);
    pen.fill();
  }
}

const NEIGHBOURS = [
  ...[[20, '#c65b46', '#f0d7a0'], [58, '#3f6f8f', '#e9e2f5'], [104, '#7a5a9a', '#ffb347'], [1010, '#4a5f96', '#ffd98a'], [1052, '#a34a58', '#e9e2f5']].map(([x, coat, hat]) => ({ x, y: 92, coat, hat, size: 1 })),
  ...[[1128, 356, '#3f6f8f', '#ffb347'], [1164, 398, '#a34a58', '#e9e2f5'], [1122, 600, '#4d8064', '#f0d7a0'], [1160, 632, '#7a5a9a', '#d96a55'], [1222, 618, '#c08a3e', '#4a5f96']].map(([x, y, coat, hat]) => ({ x, y, coat, hat, size: 1.45 })),
];

/** The people of the house, come up to watch. They throw their arms up at a hard hit. */
function drawNeighbours(pen, clock, isCheering) {
  NEIGHBOURS.forEach(({ x, y, coat, hat, size }, i) => {
    const bob = Math.sin(clock * (isCheering ? 14 : 1.6) + i * 1.9) * (isCheering ? 3 : 0.8);
    pen.save();
    pen.translate(x, y + bob);
    pen.scale(size, size);
    if (size > 1) {
      pen.fillStyle = 'rgba(40,36,90,.4)';
      pen.beginPath();
      pen.ellipse(9, 23 - bob, 17, 5, 0.1, 0, 7);
      pen.fill();
    }
    if (isCheering) {
      pen.strokeStyle = coat;
      pen.lineWidth = 5;
      pen.lineCap = 'round';
      pen.beginPath();
      pen.moveTo(-8, 4);
      pen.lineTo(-14, -14);
      pen.moveTo(8, 4);
      pen.lineTo(14, -14);
      pen.stroke();
    }
    pen.fillStyle = coat;
    pen.beginPath();
    pen.roundRect(-11, 0, 22, size > 1 ? 24 : 12, [9, 9, 3, 3]);
    pen.fill();
    pen.fillStyle = 'rgba(255,180,100,.45)';
    pen.fillRect(-11, 5, 3, size > 1 ? 17 : 7);
    pen.fillStyle = '#e8b48e';
    pen.beginPath();
    pen.arc(0, -4, 7, 0, 7);
    pen.fill();
    pen.fillStyle = hat;
    pen.beginPath();
    pen.arc(0, -6, 7.6, Math.PI, 0);
    pen.fill();
    pen.beginPath();
    pen.arc(0, -14, 2.6, 0, 7);
    pen.fill();
    pen.fillRect(-9, 0, 18, 4);
    pen.restore();
  });
}

function drawLamps(pen, clock) {
  pen.strokeStyle = '#1d1524';
  pen.lineWidth = 2;
  pen.beginPath();
  LAMPS.forEach((lamp, i) => {
    if (i === 0 || i === 12) return pen.moveTo(i === 0 ? -20 : 1090, i === 0 ? 92 : 112);
    const last = LAMPS[i - 1];
    pen.lineTo(i === 13 ? 1086 : last.x, last.y - 6);
    pen.quadraticCurveTo((last.x + lamp.x) / 2, (last.y + lamp.y) / 2 + (i < 12 ? 7 : 0), lamp.x, lamp.y - 6);
  });
  pen.stroke();
  LAMPS.forEach(({ x, y }, i) => {
    const bright = 0.85 + 0.15 * Math.sin(clock * 2.3 + i * 2.7);
    const glow = pen.createRadialGradient(x, y, 1, x, y, 30);
    glow.addColorStop(0, `rgba(255,214,130,${0.85 * bright})`);
    glow.addColorStop(0.35, `rgba(255,180,90,${0.32 * bright})`);
    glow.addColorStop(1, 'rgba(255,170,80,0)');
    pen.fillStyle = glow;
    pen.fillRect(x - 30, y - 30, 60, 60);
    pen.fillStyle = '#fff6d8';
    pen.beginPath();
    pen.arc(x, y, 4.6, 0, 7);
    pen.fill();
  });
}
