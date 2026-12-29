// The last screen of a match: who won, the score by end, how each plan went, the chips taken, and the
// one throw that decided it.
import { COLORS, PICTURE, TEAM_COLORS, TEAM_NAMES, panel, write, writeWrapped } from './where-things-go-on-screen.js';
import { drawStone } from './stones-show-their-number-and-chips.js';

export const playAgainButton = () => ({ x: 984, y: 716, width: 264, height: 62 });

export function drawMatchResult(pen, match, grades, decided) {
  pen.fillStyle = 'rgba(22,17,38,.93)';
  pen.fillRect(0, 0, PICTURE.width, PICTURE.height);
  const won = match.score[0] > match.score[1];
  write(pen, `${won ? 'YOU WIN' : 'YOU LOSE'} ${match.score[0]}-${match.score[1]}`, 640, 124, { size: 122, weight: 800, align: 'center', color: won ? COLORS.good : COLORS.bad });

  const board = { x: 32, y: 158, width: 1216, height: 268 };
  panel(pen, board);
  const columns = match.ends.length;
  const first = 372;
  const step = Math.min(196, 780 / columns);
  match.ends.forEach((end, i) => {
    const x = first + step * (i + 0.5);
    const grade = grades[i];
    write(pen, end.endNumber > 4 ? 'EXTRA' : `END ${end.endNumber}`, x, board.y + 34, { size: 26, align: 'center', color: COLORS.quiet });
    for (const team of [0, 1]) {
      const points = end.team === team ? end.points : 0;
      write(pen, String(points), x, board.y + 92 + team * 58, { size: 50, weight: 800, align: 'center', color: points > 0 ? (team === 0 ? TEAM_COLORS[0] : '#d2a8ff') : COLORS.quiet });
      if (end.hammer === team) write(pen, 'H', x + 36, board.y + 88 + team * 58, { size: 24, align: 'center', color: COLORS.warm });
    }
    write(pen, grade.plan, x, board.y + 204, { size: 24, align: 'center' });
    write(pen, grade.made ? 'MADE' : 'FAILED', x, board.y + 242, { size: 33, weight: 800, align: 'center', color: grade.made ? COLORS.good : COLORS.bad });
  });
  for (const team of [0, 1]) {
    pen.fillStyle = TEAM_COLORS[team];
    pen.fillRect(board.x + 16, board.y + 56 + team * 58, 12, 42);
    write(pen, TEAM_NAMES[team], board.x + 40, board.y + 90 + team * 58, { size: 34, weight: 800 });
    write(pen, String(match.score[team]), board.x + board.width - 22, board.y + 94 + team * 58, { size: 56, weight: 800, align: 'right' });
  }
  write(pen, 'YOUR PLAN', board.x + 40, board.y + 218, { size: 34, weight: 800 });

  const taken = match.sets[0].map((stone) => stone.chips - stone.chipsBefore);
  const total = taken.reduce((a, b) => a + b, 0);
  const rack = { x: 32, y: 440, width: 1216, height: 150 };
  panel(pen, rack);
  write(pen, 'CHIPS TAKEN', rack.x + 16, rack.y + 62, { size: 34, weight: 800 });
  write(pen, String(total), rack.x + 16, rack.y + 122, { size: 54, weight: 800, color: total > 0 ? COLORS.bad : COLORS.good });
  match.sets[0].forEach((stone, i) => {
    const x = rack.x + 330 + i * 112;
    drawStone(pen, x, rack.y + 58, 42, { ...stone, team: 0 }, { behind: COLORS.panel });
    write(pen, taken[i] > 0 ? `+${taken[i]}` : '-', x, rack.y + 136, { size: 31, weight: 800, align: 'center', color: taken[i] > 0 ? COLORS.bad : COLORS.quiet });
  });

  const why = { x: 32, y: 604, width: 936, height: 174 };
  panel(pen, why, COLORS.panel, COLORS.warm);
  write(pen, 'WHAT DECIDED IT', why.x + 18, why.y + 40, { size: 30, weight: 800, color: COLORS.warm });
  writeWrapped(pen, decided, why.x + 18, why.y + 88, why.width - 36, { size: 37, line: 44 });
  const [closest] = grades.at(-1).measured;
  const measured = { x: 984, y: 604, width: 264, height: 100 };
  panel(pen, measured);
  write(pen, 'LAST END, CLOSEST', measured.x + 14, measured.y + 32, { size: 23, color: COLORS.quiet });
  write(pen, closest ? `${closest.team === 0 ? 'YOU' : 'RIVAL'} ${closest.metres.toFixed(2)} m` : 'NOBODY', measured.x + 14, measured.y + 80, { size: 40, weight: 800 });
  const again = playAgainButton();
  panel(pen, again, COLORS.warm, '#fff');
  write(pen, 'PLAY AGAIN', again.x + again.width / 2, again.y + 43, { size: 34, weight: 800, align: 'center', color: COLORS.ink });
}
