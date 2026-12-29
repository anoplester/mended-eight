// The end of a match, on a board standing in front of the house, which stays in view with its last stones: who won,
// the score by end, how each plan went, the chips taken, and the one throw that decided it.
import { COLORS, RIVAL_TEXT, TEAM_COLORS, YOUR_CLUB, sign, write, writeWrapped } from './where-things-go-on-screen.js';
import { drawStone } from './stones-show-their-number-and-chips.js';

export const BOARD = { x: 22, y: 120, width: 744, height: 652 };
const LEFT = BOARD.x + 24;
const RIGHT = BOARD.x + BOARD.width - 24;
export const playAgainButton = () => ({ x: RIGHT - 226, y: 700, width: 226, height: 54 });

export function drawMatchResult(pen, { match, grades, decided, rivalName, onward }) {
  const won = match.score[0] > match.score[1];
  sign(pen, BOARD, { frame: won ? COLORS.warm : COLORS.panelEdge });
  write(pen, `${won ? 'YOU WIN' : 'YOU LOSE'} ${match.score[0]}-${match.score[1]}`, BOARD.x + BOARD.width / 2, 222, { size: 104, weight: 900, align: 'center', color: won ? COLORS.good : COLORS.bad });

  const step = 420 / match.ends.length;
  match.ends.forEach((end, i) => {
    const x = LEFT + 216 + step * (i + 0.5);
    const grade = grades[i];
    write(pen, end.endNumber > 4 ? 'EXTRA' : `END ${end.endNumber}`, x, 262, { size: 20, align: 'center', color: COLORS.quiet });
    for (const team of [0, 1]) {
      const points = end.team === team ? end.points : 0;
      const y = 306 + team * 46;
      write(pen, String(points), x, y, { size: 42, weight: 900, align: 'center', color: points > 0 ? [TEAM_COLORS[0], RIVAL_TEXT][team] : '#6f6685' });
      if (end.hammer === team) write(pen, 'H', x + 26, y - 2, { size: 19, align: 'center', color: COLORS.warm });
    }
    write(pen, grade.plan, x, 390, { size: step > 100 ? 16 : 14, align: 'center' });
    write(pen, grade.made ? 'MADE' : 'FAILED', x, 419, { size: step > 100 ? 26 : 21, weight: 900, align: 'center', color: grade.made ? COLORS.good : COLORS.bad });
  });
  for (const team of [0, 1]) {
    pen.fillStyle = TEAM_COLORS[team];
    pen.fillRect(LEFT, 276 + team * 46, 9, 34);
    write(pen, team === 0 ? YOUR_CLUB : rivalName.toUpperCase(), LEFT + 17, 303 + team * 46, { size: 25, weight: 800 });
    write(pen, String(match.score[team]), RIGHT, 308 + team * 46, { size: 48, weight: 900, align: 'right' });
  }
  write(pen, 'YOUR PLANS', LEFT + 17, 410, { size: 25, weight: 800 });

  rule(pen, 440);
  const taken = match.sets[0].map((stone) => stone.chips - stone.chipsBefore);
  const total = taken.reduce((a, b) => a + b, 0);
  write(pen, 'NEW CHIPS', LEFT, 482, { size: 25, weight: 800 });
  write(pen, String(total), LEFT, 532, { size: 50, weight: 900, color: total > 0 ? COLORS.bad : COLORS.good });
  match.sets[0].forEach((stone, i) => {
    const x = LEFT + 188 + i * 69;
    drawStone(pen, x, 488, 30, { ...stone, team: 0 });
    if (taken[i] > 0) write(pen, `+${taken[i]}`, x, 546, { size: 25, weight: 900, align: 'center', color: COLORS.bad });
  });

  rule(pen, 562);
  write(pen, 'WHAT DECIDED IT', LEFT, 600, { size: 25, weight: 800, color: COLORS.warm });
  writeWrapped(pen, decided, LEFT, 640, BOARD.width - 48, { size: 28, line: 36 });
  const again = playAgainButton();
  sign(pen, again, { slate: COLORS.warm, frame: '#ffffff', snow: false });
  write(pen, onward, again.x + again.width / 2, again.y + 37, { size: 26, weight: 800, align: 'center', color: COLORS.ink });
}

function rule(pen, y) {
  pen.fillStyle = 'rgba(255,220,170,.22)';
  pen.fillRect(BOARD.x + 20, y, BOARD.width - 40, 2);
}
