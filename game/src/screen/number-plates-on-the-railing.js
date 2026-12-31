// The club scoreboard: painted number plates on a board hung from the roof railing. It says everything that
// must always be seen: the end, both scores and who has the hammer.
import { ENDS_IN_A_SHORT_MATCH, FIRST_STONE_THAT_MAY_REMOVE_A_GUARD, teamToThrow } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { STONES_PER_END } from '../match/five-of-eight-stones-each-end.js';
import { COLORS, HOUSE, RIVAL_TEXT, TEAM_COLORS, YOUR_CLUB, sign, sizeToFit, write } from './where-things-go-on-screen.js';

export const BOARD = { x: 118, y: 2, height: 84 };
const WIDE = { end: 190, name: 212, hammer: 162, plate: 43, total: 62 };
/** Longer matches hang narrower plates, and never more than eight ends and an extra one. */
const NARROW_PLATE = 37;
const MOST_PLATES = 9;
const ROW = 36;

/** From the end's number to the totals, in pixels. */
export const boardWidth = (match) => WIDE.end + WIDE.name + WIDE.hammer + platesShown(match).columns * (match.endsToPlay > ENDS_IN_A_SHORT_MATCH ? NARROW_PLATE : WIDE.plate) + WIDE.total + 18;

export function drawScoreboard(pen, match, rivalName, isAiming) {
  const isLong = match.endsToPlay > ENDS_IN_A_SHORT_MATCH;
  const plateWide = isLong ? NARROW_PLATE : WIDE.plate;
  const { first, columns } = platesShown(match);
  const width = boardWidth(match);
  // No snow on this one: it would lie on the numbers.
  sign(pen, { x: BOARD.x, y: BOARD.y, width, height: BOARD.height }, { snow: false });
  const extra = match.endNumber > match.endsToPlay;
  const middle = BOARD.x + WIDE.end / 2 + 2;
  write(pen, extra ? 'EXTRA END' : `END ${match.endNumber} OF ${match.endsToPlay}`, middle, BOARD.y + 41, { size: 31, weight: 900, align: 'center' });
  // The rule about early guards only matters while you aim.
  const safe = isAiming && match.nth < FIRST_STONE_THAT_MAY_REMOVE_A_GUARD && !match.isOver;
  if (safe) write(pen, 'GUARDS SAFE', middle, BOARD.y + 70, { size: 24, weight: 800, align: 'center', color: COLORS.good });
  else if (match.nth < STONES_PER_END) drawStonesToCome(pen, match, middle, BOARD.y + 62);

  const names = BOARD.x + WIDE.end + 8;
  const plates = names + WIDE.name + WIDE.hammer;
  for (const team of [0, 1]) {
    const y = BOARD.y + 7 + team * ROW;
    pen.fillStyle = TEAM_COLORS[team];
    pen.fillRect(names, y + 3, 9, ROW - 6);
    write(pen, team === 0 ? YOUR_CLUB : rivalName.toUpperCase(), names + 17, y + 26, { size: 24, weight: 800 });
    if (match.hammer === team) drawHammer(pen, names + WIDE.name + 2, y + 2, team);
    for (let i = 0; i < columns; i += 1) {
      const end = match.ends[first + i];
      const isNow = first + i + 1 === match.endNumber && end === undefined;
      hangPlate(pen, plates + i * plateWide, y, plateWide - 5, end === undefined ? '' : String(end.team === team ? end.points : 0), isNow ? '#ffd98a' : '#f4ead6');
    }
    hangPlate(pen, plates + columns * plateWide + 3, y, WIDE.total - 6, String(match.score[team]), TEAM_COLORS[team], team === 0 ? COLORS.ink : '#fff');
  }
}

/** Which ends hang on the board. After many extra ends the first ones come down; the total keeps their points. */
export function platesShown({ endsToPlay, endNumber }) {
  const all = Math.max(endsToPlay, endNumber);
  const columns = Math.min(MOST_PLATES, all);
  return { first: all - columns, columns };
}

/** One dot for each stone of the end, in its side's colour, small and grey once it is thrown. */
function drawStonesToCome(pen, match, middle, y) {
  for (let nth = 1; nth <= STONES_PER_END; nth += 1) {
    const color = [TEAM_COLORS[0], RIVAL_TEXT][teamToThrow(match.hammer, nth)];
    const isThrown = nth < match.nth || (match.before !== null && nth === match.nth);
    pen.beginPath();
    pen.arc(middle + (nth - (STONES_PER_END + 1) / 2) * 16.2, y, isThrown ? 3.6 : 6.6, 0, 7);
    pen.fillStyle = isThrown ? '#6f6685' : color;
    pen.fill();
  }
}

function hangPlate(pen, x, y, width, text, color, ink = COLORS.ink) {
  pen.fillStyle = 'rgba(0,0,0,.45)';
  pen.fillRect(x + 2, y + 4, width, ROW - 5);
  const paint = pen.createLinearGradient(0, y, 0, y + ROW);
  paint.addColorStop(0, color);
  paint.addColorStop(1, `color-mix(in srgb, ${color} 78%, #503050)`);
  pen.fillStyle = paint;
  pen.fillRect(x, y + 2, width, ROW - 5);
  pen.fillStyle = 'rgba(20,14,36,.6)';
  for (const hole of [6, width - 6]) pen.fillRect(x + hole - 1.5, y + 4, 3, 3);
  if (text !== '') write(pen, text, x + width / 2, y + 28, { size: 30, weight: 900, align: 'center', color: ink });
}

/** A tag with a hammer beside the side that throws last. */
function drawHammer(pen, x, y, team) {
  const color = team === 0 ? COLORS.you : RIVAL_TEXT;
  pen.fillStyle = color;
  pen.beginPath();
  pen.roundRect(x, y, WIDE.hammer - 6, ROW - 5, 5);
  pen.fill();
  pen.save();
  pen.translate(x + 17, y + 17);
  pen.scale(1.2, 1.2);
  pen.rotate(-0.5);
  pen.fillStyle = '#5a3a2c';
  pen.fillRect(-2, -6, 4.5, 17);
  pen.fillStyle = COLORS.ink;
  pen.fillRect(-9, -10, 18, 8.5);
  pen.restore();
  write(pen, 'HAMMER', x + 33, y + 24, { size: 24, weight: 900, color: COLORS.ink });
}

/** The one-line rule of the game, across the empty ice, before the first stone of a match. */
export function drawRuleLine(pen) {
  pen.fillStyle = 'rgba(18,14,40,.72)';
  pen.fillRect(HOUSE.x, HOUSE.y, HOUSE.width, 42);
  const rule = 'EVERY HARD HIT CHIPS A STONE. YOUR EIGHT MUST LAST THE WINTER';
  write(pen, rule, HOUSE.x + HOUSE.width / 2, HOUSE.y + 31, { size: sizeToFit(pen, rule, HOUSE.width - 40, 28), align: 'center', color: '#ffdf9e', weight: 800 });
}
