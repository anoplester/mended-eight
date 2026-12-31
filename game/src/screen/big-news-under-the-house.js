// When something big happens its headline is painted across the plank, so the house and the scoreboard stay
// clear. Always one huge line, and at most one plain fact below it.
import { COLORS, PLANK, sign, sizeToFit, write } from './where-things-go-on-screen.js';

const BAND = { x: 6, y: PLANK.y + 4, width: 1268, height: PLANK.height - 8 };

export function drawBigNews(pen, { headline, below = '', color = COLORS.warm }) {
  sign(pen, BAND, { slate: '#17111f', frame: color, snow: false });
  const size = sizeToFit(pen, headline, BAND.width - 40, below ? 46 : 66);
  write(pen, headline, BAND.x + BAND.width / 2, BAND.y + (below ? 39 : 64), { size, weight: 900, align: 'center', color });
  if (below) write(pen, below, BAND.x + BAND.width / 2, BAND.y + 71, { size: sizeToFit(pen, below, BAND.width - 40, 33), weight: 800, align: 'center' });
}

export function hardHitNews({ chipped, effect }) {
  const [first] = chipped;
  const names = chipped.map(({ team, number }) => `${team === 0 ? 'YOUR' : 'RIVAL'} ${number}`);
  return {
    headline: `HARD HIT: ${names.join(' AND ')} CHIPPED`,
    below: `${first.team === 0 ? 'Your' : 'Rival'} ${first.number} now curls more, stops ${effect.stopsShorter.toFixed(1)} m short`,
    color: COLORS.bad,
  };
}

export function endNews(grade) {
  return {
    headline: `${grade.made ? 'PLAN MADE' : 'PLAN FAILED'}: ${grade.plan}`,
    below: grade.measured.length > 0 ? '' : 'The hammer stays where it was.',
    color: grade.made ? COLORS.good : COLORS.bad,
  };
}
