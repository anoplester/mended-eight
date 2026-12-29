// The club scoreboard: painted number plates hung on the roof railing, one for each end, and the totals.
import { ENDS_PER_MATCH } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { COLORS, TEAM_COLORS, TEAM_NAMES, write } from './where-things-go-on-screen.js';

const BOARD = { x: 374, y: 38, name: 236, plate: 50, total: 72, row: 45 };

export function drawScoreboard(pen, match) {
  const columns = Math.max(ENDS_PER_MATCH, match.endNumber);
  const width = BOARD.name + columns * BOARD.plate + BOARD.total + 20;
  darkBoard(pen, BOARD.x - 8, width);
  for (const team of [0, 1]) {
    const y = BOARD.y + team * BOARD.row;
    pen.fillStyle = TEAM_COLORS[team];
    pen.fillRect(BOARD.x, y + 2, 10, BOARD.row - 6);
    write(pen, TEAM_NAMES[team], BOARD.x + 18, y + 31, { size: 25, weight: 800 });
    for (let i = 0; i < columns; i += 1) {
      const end = match.ends[i];
      const shown = end === undefined ? '' : String(end.team === team ? end.points : 0);
      hangPlate(pen, BOARD.x + BOARD.name + i * BOARD.plate, y, BOARD.plate - 6, shown, i + 1 === match.endNumber && end === undefined ? '#ffe2a8' : '#f4ead6');
    }
    hangPlate(pen, BOARD.x + BOARD.name + columns * BOARD.plate + 6, y, BOARD.total - 8, String(match.score[team]), TEAM_COLORS[team], team === 0 ? COLORS.ink : '#fff');
  }
  const extra = match.endNumber > ENDS_PER_MATCH;
  darkBoard(pen, 12, 236);
  write(pen, extra ? 'EXTRA END' : `END ${match.endNumber} OF ${ENDS_PER_MATCH}`, 130, 92, { size: 38, weight: 800, align: 'center' });
  drawHammer(pen, match);
}

function hangPlate(pen, x, y, width, text, color, ink = COLORS.ink) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.roundRect(x, y + 2, width, BOARD.row - 7, 4);
  pen.fill();
  pen.fillStyle = 'rgba(20,14,36,.55)';
  for (const hole of [9, width - 9]) pen.fillRect(x + hole - 2, y + 4, 4, 4);
  if (text !== '') write(pen, text, x + width / 2, y + 33, { size: 31, weight: 800, align: 'center', color: ink });
}

function darkBoard(pen, x, width) {
  pen.fillStyle = 'rgba(24,18,42,.86)';
  pen.beginPath();
  pen.roundRect(x, BOARD.y - 4, width, 2 * BOARD.row + 8, 6);
  pen.fill();
}

/** Who has the hammer, in words and in that side's colour. */
function drawHammer(pen, match) {
  const mine = match.hammer === 0;
  const right = 1258;
  darkBoard(pen, 1006, 262);
  write(pen, mine ? 'YOU HAVE' : 'RIVAL HAS', right, 69, { size: 27, align: 'right', weight: 800 });
  write(pen, 'HAMMER', right, 111, { size: 40, align: 'right', weight: 800, color: mine ? COLORS.you : '#d2a8ff' });
  pen.save();
  pen.translate(right - 218, 88);
  pen.rotate(-0.5);
  pen.fillStyle = COLORS.warm;
  pen.fillRect(-4, -6, 8, 34);
  pen.fillStyle = mine ? COLORS.you : '#d2a8ff';
  pen.fillRect(-17, -20, 34, 16);
  pen.restore();
}

/** The one-line rule of the game, above the board. */
export function drawRuleLine(pen) {
  pen.fillStyle = 'rgba(24,18,42,.72)';
  pen.fillRect(0, 0, 1280, 31);
  write(pen, 'EVERY HARD HIT CHIPS A STONE, AND YOUR EIGHT MUST LAST THE WINTER', 640, 24, { size: 24, align: 'center', color: COLORS.warm, weight: 800 });
}
