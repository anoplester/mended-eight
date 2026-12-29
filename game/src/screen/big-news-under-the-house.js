// When something big happens its headline takes the place of the strip and the bottom row, so the house and
// the scoreboard stay clear. Always one huge line, with the measured facts small below it.
import { COLORS, panel, write } from './where-things-go-on-screen.js';

const BAND = { x: 12, y: 632, width: 1256, height: 158 };

export function drawBigNews(pen, { headline, below, color = COLORS.warm }) {
  panel(pen, BAND, '#1a1430', color);
  let size = 96;
  pen.font = `800 ${size}px "Segoe UI", system-ui, sans-serif`;
  const wide = pen.measureText(headline).width;
  if (wide > BAND.width - 40) size = Math.floor((size * (BAND.width - 40)) / wide);
  write(pen, headline, BAND.x + BAND.width / 2, BAND.y + 92, { size, weight: 800, align: 'center', color });
  write(pen, below, BAND.x + BAND.width / 2, BAND.y + 138, { size: 29, align: 'center' });
}

export function hardHitNews({ speed, chipped, effect }, { called, thrown }) {
  const [first] = chipped;
  const names = chipped.map(({ team, number }) => `${team === 0 ? 'YOUR' : 'RIVAL'} ${number}`);
  return {
    headline: `HARD HIT: ${names.join(' AND ')} CHIPPED`,
    below: `Called ${called.toFixed(2)}, thrown ${thrown.toFixed(2)}, hit at ${speed.toFixed(1)} m/s. ${first.team === 0 ? 'Your' : 'Rival'} ${first.number} curls ${Math.round(100 * effect.curlsMore)} cm more, stops ${Math.round(100 * effect.stopsShorter)} cm short.`,
    color: COLORS.bad,
  };
}

export function endNews(end, grade) {
  const stones = grade.measured.map(({ team, number, metres }) => `${team === 0 ? 'your' : 'rival'} ${number} at ${metres.toFixed(2)} m`);
  return {
    headline: `${grade.plan}: ${grade.made ? 'PLAN MADE' : 'PLAN FAILED'}`,
    below: stones.length > 0 ? `Measured from the button: ${stones.join(', ')}` : 'Nobody is in the house. The hammer stays where it was.',
    color: grade.made ? COLORS.good : COLORS.bad,
  };
}
