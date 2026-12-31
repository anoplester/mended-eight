// The club scoreboard: painted number plates on a board hung from the roof railing. It says everything that must always be
// seen: the end, both scores, who has the hammer, and how many throws each side has left. Over every column hangs the number of
// its end, and the end being played is lit.
import { ENDS_IN_A_SHORT_MATCH, FIRST_STONE_THAT_MAY_REMOVE_A_GUARD, STONES_PER_SIDE } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { stonesThrownThisEnd } from '../match/five-of-eight-stones-each-end.js';
import { ball, cloth, tone } from './painted-in-warm-light.js';
import { COLORS, HOUSE, RIVAL_TEXT, TEAM_COLORS, YOUR_CLUB, sign, sizeToFit, write } from './where-things-go-on-screen.js';

export const BOARD = { x: 118, y: 1, height: 94 };
const WIDE = { end: 172, name: 200, left: 90, hammer: 142, plate: 43, total: 62 };
/** Longer matches hang narrower plates, and never more than eight ends and an extra one. */
const NARROW_PLATE = 35;
const MOST_PLATES = 9;
const ROW = 32;
/** The end numbers hang over the plates in a row this tall. */
const NUMBERS = 20;
const EDGE = 5;
/** The lamp behind the number of the end being played, and its plates. */
const LIT = '#ffd98a';
const PLATE = '#f4ead6';
/** The rival's purple, light enough for so small a stone on dark slate. */
const SMALL_STONES = [COLORS.you, '#a56bff'];

const plateWide = (match) => (match.endsToPlay > ENDS_IN_A_SHORT_MATCH ? NARROW_PLATE : WIDE.plate);

/** From the end's number to the totals, in pixels. */
export const boardWidth = (match) => WIDE.end + WIDE.name + WIDE.left + WIDE.hammer + platesShown(match).columns * plateWide(match) + WIDE.total + 14;

/** Where everything on the board stands, in pixels: `columns` left to right, the two `rows` by their tops. */
export function placesOnTheBoard(match) {
  const wide = plateWide(match);
  const { first, columns } = platesShown(match);
  const names = BOARD.x + WIDE.end + 4;
  const left = names + WIDE.name;
  const hammer = left + WIDE.left;
  const plates = hammer + WIDE.hammer;
  return {
    end: BOARD.x + WIDE.end / 2 + 1,
    names, left, hammer,
    columns: Array.from({ length: columns }, (_, i) => ({ endNumber: first + i + 1, x: plates + i * wide, width: wide - 4 })),
    total: { x: plates + columns * wide + 3, width: WIDE.total - 6 },
    numbers: { y: BOARD.y + EDGE, height: NUMBERS },
    rows: [0, 1].map((team) => BOARD.y + EDGE + NUMBERS + team * ROW),
  };
}

/** Throws a side still has in this end: five each, whatever else waits on the rack. */
export const throwsLeft = (match, team) => STONES_PER_SIDE - stonesThrownThisEnd(match, team);

export function drawScoreboard(pen, match, rivalName, isAiming) {
  const at = placesOnTheBoard(match);
  // No snow on this one: it would lie on the numbers.
  sign(pen, { x: BOARD.x, y: BOARD.y, width: boardWidth(match), height: BOARD.height }, { snow: false });
  const extra = match.endNumber > match.endsToPlay;
  // The rule about early guards only matters while you aim.
  const isSafe = isAiming && match.nth < FIRST_STONE_THAT_MAY_REMOVE_A_GUARD && !match.isOver;
  write(pen, extra ? 'EXTRA END' : `END ${match.endNumber} OF ${match.endsToPlay}`, at.end, BOARD.y + (isSafe ? 44 : 57), { size: 28, weight: 900, align: 'center' });
  if (isSafe) write(pen, 'GUARDS SAFE', at.end, BOARD.y + 74, { size: 22, weight: 800, align: 'center', color: COLORS.good });

  for (const { endNumber, x, width } of at.columns) {
    const isNow = endNumber === match.endNumber && !match.isOver;
    if (isNow) {
      pen.beginPath();
      pen.roundRect(x, at.numbers.y + 1, width, at.numbers.height, 4);
      cloth(pen, COLORS.warm, [x, at.numbers.y, width, at.numbers.height], { edge: 0 });
    }
    write(pen, String(endNumber), x + width / 2, at.numbers.y + 18, { size: 20, weight: 900, align: 'center', color: isNow ? COLORS.ink : '#c9c0dc' });
  }
  for (const team of [0, 1]) {
    const y = at.rows[team];
    pen.beginPath();
    pen.roundRect(at.names, y + 3, 9, ROW - 6, 3);
    cloth(pen, TEAM_COLORS[team], [at.names, y, 9, ROW], { edge: 0 });
    const name = team === 0 ? YOUR_CLUB : rivalName.toUpperCase();
    write(pen, name, at.names + 16, y + 25, { size: sizeToFit(pen, name, WIDE.name - 24, 24), weight: 800 });
    drawThrowsLeft(pen, at.left, y + ROW / 2, team, throwsLeft(match, team));
    if (match.hammer === team && !match.isOver) drawHammer(pen, at.hammer, y + 1, team);
    for (const { endNumber, x, width } of at.columns) {
      const end = match.ends[endNumber - 1];
      hangPlate(pen, x, y, width, end === undefined ? '' : String(end.team === team ? end.points : 0), endNumber === match.endNumber && !match.isOver ? LIT : PLATE);
    }
    hangPlate(pen, at.total.x, y, at.total.width, String(match.score[team]), TEAM_COLORS[team], team === 0 ? COLORS.ink : '#ffffff');
  }
}

/** Which ends hang on the board. After many extra ends the first ones come down; the total keeps their points. */
export function platesShown({ endsToPlay, endNumber }) {
  const all = Math.max(endsToPlay, endNumber);
  const columns = Math.min(MOST_PLATES, all);
  return { first: all - columns, columns };
}

/** A small stone for each throw a side still has, and an empty place for each one gone. */
function drawThrowsLeft(pen, x, y, team, left) {
  for (let i = 0; i < STONES_PER_SIDE; i += 1) {
    const middle = x + 9 + i * 16.6;
    if (i >= left) {
      pen.fillStyle = 'rgba(170,158,200,.5)';
      pen.beginPath();
      pen.arc(middle, y, 3, 0, 7);
      pen.fill();
      continue;
    }
    ball(pen, middle, y, 7.6, 7.6, '#a9a3b4', { edge: 0 });
    ball(pen, middle, y, 5.4, 5.4, SMALL_STONES[team], { edge: 0 });
  }
}

function hangPlate(pen, x, y, width, text, color, ink = COLORS.ink) {
  pen.fillStyle = 'rgba(0,0,0,.45)';
  pen.fillRect(x + 2, y + 3, width, ROW - 4);
  const paint = pen.createLinearGradient(x, y, x + width * 0.6, y + ROW);
  for (const [at, share] of [[0, 0.3], [0.4, 0], [1, -0.2]]) paint.addColorStop(at, tone(color, share));
  pen.fillStyle = paint;
  pen.fillRect(x, y + 1, width, ROW - 4);
  if (text !== '') write(pen, text, x + width / 2, y + 26, { size: 29, weight: 900, align: 'center', color: ink });
}

/** A tag with a hammer beside the side that throws last. */
function drawHammer(pen, x, y, team) {
  pen.beginPath();
  pen.roundRect(x, y, WIDE.hammer - 8, ROW - 3, 5);
  cloth(pen, team === 0 ? COLORS.you : RIVAL_TEXT, [x, y, WIDE.hammer, ROW], { edge: 0 });
  pen.save();
  pen.translate(x + 14, y + 15);
  pen.rotate(-0.5);
  pen.fillStyle = '#5a3a2c';
  pen.fillRect(-2, -6, 4.5, 17);
  pen.fillStyle = COLORS.ink;
  pen.fillRect(-8, -9, 16, 8);
  pen.restore();
  write(pen, 'HAMMER', x + 28, y + 22, { size: 21, weight: 900, color: COLORS.ink });
}

/** The one-line rule of the game, on a board across the far end of the ice, before the first stone of a match. */
export function drawRuleLine(pen) {
  const board = { x: HOUSE.x + 40, y: HOUSE.y + 4, width: HOUSE.width - 80, height: 48 };
  sign(pen, board, { snow: false });
  const rule = 'EVERY HARD HIT CHIPS A STONE. YOUR EIGHT MUST LAST THE WINTER';
  write(pen, rule, board.x + board.width / 2, board.y + 34, { size: sizeToFit(pen, rule, board.width - 40, 28), align: 'center', color: '#ffdf9e', weight: 800 });
}
