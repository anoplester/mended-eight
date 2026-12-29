// The club scoreboard: painted number plates on a board hung from the roof railing. It says everything that
// must always be seen: the end, both scores, who has the hammer, and the plan you called.
import { ENDS_PER_MATCH, FIRST_STONE_THAT_MAY_REMOVE_A_GUARD } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { STONES_PER_END } from '../match/four-ends-five-of-eight-stones.js';
import { COLORS, RIVAL_TEXT, TEAM_COLORS, YOUR_CLUB, sign, write } from './where-things-go-on-screen.js';

const BOARD = { x: 132, y: 29, height: 76 };
const WIDE = { end: 178, name: 200, hammer: 142, plate: 40, total: 58 };
const ROW = 34;

export function drawScoreboard(pen, match, rivalName, plan) {
  const columns = Math.max(ENDS_PER_MATCH, match.endNumber);
  const width = WIDE.end + WIDE.name + WIDE.hammer + columns * WIDE.plate + WIDE.total + 18;
  pen.strokeStyle = '#1d1524';
  pen.lineWidth = 4;
  for (const x of [BOARD.x + 40, BOARD.x + width - 40]) {
    pen.beginPath();
    pen.moveTo(x, BOARD.y - 9);
    pen.lineTo(x, BOARD.y + 4);
    pen.stroke();
  }
  sign(pen, { x: BOARD.x, y: BOARD.y, width, height: BOARD.height });
  const extra = match.endNumber > ENDS_PER_MATCH;
  const middle = BOARD.x + WIDE.end / 2 + 2;
  write(pen, extra ? 'EXTRA END' : `END ${match.endNumber} OF ${ENDS_PER_MATCH}`, middle, BOARD.y + 38, { size: 28, weight: 800, align: 'center' });
  const safe = match.nth < FIRST_STONE_THAT_MAY_REMOVE_A_GUARD && !match.isOver;
  write(pen, safe ? `GUARDS SAFE TO ${FIRST_STONE_THAT_MAY_REMOVE_A_GUARD}TH` : `STONE ${Math.min(match.nth, STONES_PER_END)} OF ${STONES_PER_END}`, middle, BOARD.y + 63, { size: safe ? 17 : 19, align: 'center', color: safe ? COLORS.good : COLORS.quiet });

  const names = BOARD.x + WIDE.end + 8;
  const plates = names + WIDE.name + WIDE.hammer;
  for (const team of [0, 1]) {
    const y = BOARD.y + 5 + team * ROW;
    pen.fillStyle = TEAM_COLORS[team];
    pen.fillRect(names, y + 3, 9, ROW - 6);
    write(pen, team === 0 ? YOUR_CLUB : rivalName.toUpperCase(), names + 16, y + 25, { size: 22, weight: 800 });
    if (match.hammer === team) drawHammer(pen, names + WIDE.name + 2, y + 2, team);
    for (let i = 0; i < columns; i += 1) {
      const end = match.ends[i];
      const isNow = i + 1 === match.endNumber && end === undefined;
      hangPlate(pen, plates + i * WIDE.plate, y, WIDE.plate - 5, end === undefined ? '' : String(end.team === team ? end.points : 0), isNow ? '#ffd98a' : '#f4ead6');
    }
    hangPlate(pen, plates + columns * WIDE.plate + 3, y, WIDE.total - 6, String(match.score[team]), TEAM_COLORS[team], team === 0 ? COLORS.ink : '#fff');
  }
  if (plan) {
    const card = { x: BOARD.x + width + 10, y: BOARD.y + 6, width: 1072 - BOARD.x - width - 10, height: BOARD.height - 8 };
    if (card.width < 120) return;
    sign(pen, card);
    write(pen, 'YOUR PLAN', card.x + card.width / 2, card.y + 28, { size: 18, align: 'center', color: COLORS.quiet });
    write(pen, plan, card.x + card.width / 2, card.y + 54, { size: 21, weight: 800, align: 'center', color: COLORS.warm });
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
  if (text !== '') write(pen, text, x + width / 2, y + 27, { size: 27, weight: 900, align: 'center', color: ink });
}

/** A tag with a hammer beside the side that throws last. */
function drawHammer(pen, x, y, team) {
  const color = team === 0 ? COLORS.you : RIVAL_TEXT;
  pen.fillStyle = color;
  pen.beginPath();
  pen.roundRect(x, y, WIDE.hammer - 6, ROW - 5, 5);
  pen.fill();
  pen.save();
  pen.translate(x + 15, y + 16);
  pen.rotate(-0.5);
  pen.fillStyle = '#5a3a2c';
  pen.fillRect(-2, -6, 4.5, 17);
  pen.fillStyle = COLORS.ink;
  pen.fillRect(-9, -10, 18, 8.5);
  pen.restore();
  write(pen, 'HAMMER', x + 30, y + 22, { size: 20, weight: 900, color: COLORS.ink });
}

/** The one-line rule of the game, over the skyline, and which match of the winter this is. */
export function drawRuleLine(pen, whichMatch) {
  pen.fillStyle = 'rgba(18,14,40,.62)';
  pen.fillRect(0, 0, 1280, 26);
  write(pen, 'EVERY HARD HIT CHIPS A STONE, AND YOUR EIGHT MUST LAST THE WINTER', 560, 20, { size: 22, align: 'center', color: '#ffdf9e', weight: 800 });
  if (whichMatch) write(pen, whichMatch, 1142, 20, { size: 19, align: 'right', color: '#ffffff', weight: 900 });
}
