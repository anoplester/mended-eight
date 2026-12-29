// The place: a rooftop rink at dusk. Sky, city and railing behind, bright ice in front. Drawn once, then reused.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { COLORS, HOUSE, PICTURE, STRIP, inHouse, inStrip } from './where-things-go-on-screen.js';

const RING_COLORS = ['#4d78b3', '#f7fbfd', '#cf5a4c', '#f7fbfd'];
let backdrop = null;

export function drawRooftop(pen) {
  if (backdrop === null) {
    backdrop = new OffscreenCanvas(PICTURE.width, PICTURE.height);
    const own = backdrop.getContext('2d');
    drawSkyAndCity(own);
    drawDeck(own);
    drawIce(own, HOUSE, inHouse, HOUSE.scale, HOUSE.scale);
    const [x0, y0] = inStrip(0, 0);
    const [x1, y1] = inStrip(1, 1);
    drawIce(own, STRIP, inStrip, x1 - x0, y1 - y0);
  }
  pen.drawImage(backdrop, 0, 0);
}

function drawSkyAndCity(pen) {
  const sky = pen.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, '#2c2456');
  sky.addColorStop(0.55, '#8c4a78');
  sky.addColorStop(1, '#f39a5e');
  pen.fillStyle = sky;
  pen.fillRect(0, 0, PICTURE.width, 150);
  const luck = luckFromSeed(88);
  for (const [color, base, tall] of [['#5b3a6b', 62, 46], ['#33264f', 88, 50]]) {
    for (let x = -10; x < PICTURE.width; ) {
      const width = 34 + luck() * 62;
      const top = base - luck() * tall;
      pen.fillStyle = color;
      pen.fillRect(x, top, width, 150 - top);
      if (luck() < 0.18) waterTower(pen, x + width / 2, top, color);
      pen.fillStyle = '#ffce7a';
      for (let wy = top + 8; wy < 136; wy += 13) for (let wx = x + 6; wx < x + width - 6; wx += 12) if (luck() < 0.16) pen.fillRect(wx, wy, 4, 6);
      x += width + 3;
    }
  }
}

function waterTower(pen, x, top, color) {
  pen.fillStyle = color;
  pen.fillRect(x - 10, top - 24, 20, 16);
  pen.beginPath();
  pen.moveTo(x - 12, top - 24);
  pen.lineTo(x, top - 33);
  pen.lineTo(x + 12, top - 24);
  pen.fill();
  for (const leg of [-8, 6]) pen.fillRect(x + leg, top - 9, 2, 10);
}

function drawDeck(pen) {
  pen.fillStyle = '#1f1a30';
  pen.fillRect(0, 140, PICTURE.width, PICTURE.height - 140);
  pen.fillStyle = '#120f1f';
  pen.fillRect(0, 134, PICTURE.width, 6);
  for (let x = 20; x < PICTURE.width; x += 62) pen.fillRect(x, 134, 5, 18);
  // A string of small warm lamps along the railing.
  for (let x = 51; x < PICTURE.width; x += 124) {
    const glow = pen.createRadialGradient(x, 146, 1, x, 146, 22);
    glow.addColorStop(0, 'rgba(255,205,120,.85)');
    glow.addColorStop(1, 'rgba(255,205,120,0)');
    pen.fillStyle = glow;
    pen.fillRect(x - 22, 124, 44, 44);
  }
}

function drawIce(pen, area, place, scaleX, scaleY) {
  pen.save();
  pen.beginPath();
  pen.roundRect(area.x, area.y, area.width, area.height, 6);
  pen.clip();
  pen.fillStyle = COLORS.ice;
  pen.fillRect(area.x, area.y, area.width, area.height);
  const [cx, cy] = place(0, 0);
  SHEET.ringRadii.forEach((radius, i) => {
    pen.fillStyle = RING_COLORS[i];
    pen.beginPath();
    pen.ellipse(cx, cy, radius * scaleX, radius * scaleY, 0, 0, 7);
    pen.fill();
  });
  const across = (x, color, width) => {
    pen.fillStyle = color;
    pen.fillRect(place(x, 0)[0] - width / 2, area.y, width, area.height);
  };
  pen.fillStyle = 'rgba(40,40,70,.35)';
  pen.fillRect(area.x, cy - 1, area.width, 2);
  across(0, 'rgba(40,40,70,.35)', 2);
  across(SHEET.backLine, 'rgba(40,40,70,.35)', 2);
  across(SHEET.farHogLine, '#cf5a4c', Math.max(4, 0.1 * scaleX));
  across(SHEET.releaseLine, '#cf5a4c', 4);
  // The last of the sunset lies across the ice.
  const light = pen.createLinearGradient(area.x, area.y, area.x + area.width, area.y + area.height);
  light.addColorStop(0, 'rgba(255,170,110,.16)');
  light.addColorStop(0.5, 'rgba(255,255,255,0)');
  light.addColorStop(1, 'rgba(90,80,170,.12)');
  pen.fillStyle = light;
  pen.fillRect(area.x, area.y, area.width, area.height);
  pen.restore();
}
