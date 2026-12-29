// A granite stone from above: grey body, a handle in its side's colour, its number, and one bite out of
// the rim for every chip it carries.
import { STONE_RADIUS } from '../stones/struck-stones-take-the-weight.js';
import { COLORS, HOUSE, STRIP, TEAM_COLORS, inHouse, inStrip } from './where-things-go-on-screen.js';

export function drawStone(pen, x, y, radius, stone, { behind = COLORS.ice, faded = false, turned = 0 } = {}) {
  pen.save();
  pen.globalAlpha = faded ? 0.3 : 1;
  pen.translate(x, y);
  pen.fillStyle = 'rgba(20,16,40,.3)';
  disc(pen, radius * 0.12, radius * 0.16, radius * 1.04);
  pen.fillStyle = '#6f7683';
  disc(pen, 0, 0, radius);
  pen.lineWidth = Math.max(1.5, radius * 0.1);
  pen.strokeStyle = COLORS.ink;
  pen.stroke();
  pen.rotate(turned);
  for (let chip = 0; chip < stone.chips; chip += 1) {
    const around = -Math.PI / 2 + (chip * Math.PI) / 3 + 0.35;
    pen.fillStyle = behind;
    disc(pen, Math.cos(around) * radius * 1.04, Math.sin(around) * radius * 1.04, radius * 0.3);
    pen.strokeStyle = COLORS.chip;
    pen.lineWidth = Math.max(1.5, radius * 0.09);
    pen.beginPath();
    pen.arc(Math.cos(around) * radius * 1.04, Math.sin(around) * radius * 1.04, radius * 0.3, around + 1.75, around + Math.PI * 2 - 1.75);
    pen.stroke();
  }
  pen.rotate(-turned);
  pen.fillStyle = TEAM_COLORS[stone.team];
  disc(pen, 0, 0, radius * 0.66);
  pen.fillStyle = stone.team === 0 ? COLORS.ink : '#fff';
  pen.font = `800 ${Math.round(radius * 1.02)}px "Segoe UI", system-ui, sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(stone.number, 0, radius * 0.06);
  pen.restore();
}

function disc(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}

/** Every stone in play, on the big house view and on the strip. `turned` spins the one being thrown. */
export function drawStonesInPlay(pen, stones, turned) {
  inside(pen, HOUSE, () => {
    for (const stone of stones) if (stone.inPlay) drawStone(pen, ...inHouse(stone.x, stone.y), STONE_RADIUS * HOUSE.scale, stone, { turned: stone.isThrown ? turned : 0 });
  });
  inside(pen, STRIP, () => {
    for (const stone of stones) {
      if (!stone.inPlay) continue;
      const [x, y] = inStrip(stone.x, stone.y);
      pen.fillStyle = TEAM_COLORS[stone.team];
      pen.strokeStyle = COLORS.ink;
      pen.lineWidth = 1.5;
      disc(pen, x, y, 5.5);
      pen.stroke();
    }
  });
}

/** Draw only within `area`, so nothing on the ice spills over the panels. */
export function inside(pen, area, draw) {
  pen.save();
  pen.beginPath();
  pen.rect(area.x, area.y, area.width, area.height);
  pen.clip();
  draw();
  pen.restore();
}
