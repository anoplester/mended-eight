// When something big happens its headline is painted across the plank, so the house and the scoreboard stay
// clear. Always one huge line, with the measured facts small below it.
import { COLORS, PLANK, sign, write } from './where-things-go-on-screen.js';

const BAND = { x: 6, y: PLANK.y + 4, width: 1268, height: PLANK.height - 8 };

export function drawBigNews(pen, { headline, below, color = COLORS.warm }) {
  sign(pen, BAND, { slate: '#17111f', frame: color });
  const biggest = 68;
  pen.font = `900 ${biggest}px "Segoe UI", system-ui, sans-serif`;
  const size = Math.min(biggest, Math.floor((biggest * (BAND.width - 40)) / pen.measureText(headline).width));
  write(pen, headline, BAND.x + BAND.width / 2, BAND.y + 64, { size, weight: 900, align: 'center', color });
  write(pen, below, BAND.x + BAND.width / 2, BAND.y + 91, { size: 25, align: 'center' });
}

export function hardHitNews({ speed, chipped, effect }, { called, thrown }) {
  const [first] = chipped;
  const names = chipped.map(({ team, number }) => `${team === 0 ? 'YOUR' : 'RIVAL'} ${number}`);
  return {
    headline: `HARD HIT: ${names.join(' AND ')} CHIPPED`,
    below: `Called ${called.toFixed(2)}, thrown ${thrown.toFixed(2)}, hit at ${speed.toFixed(1)} m/s. ${first.team === 0 ? 'Your' : 'Rival'} ${first.number} now curls ${Math.round(100 * effect.curlsMore)} cm more and stops ${Math.round(100 * effect.stopsShorter)} cm short.`,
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
