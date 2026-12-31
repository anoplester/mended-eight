// The end of a match, on a board at the side of the ice, with the last stones in full view beside it: who won, then
// three facts: the throw that decided it, the chips it cost, and how each end's plan went.
import { COLORS, sign, sizeToFit, write, writeWrapped } from './where-things-go-on-screen.js';
import { drawStone } from './stones-show-their-number-and-chips.js';
import { drawTheThrowInSmall } from './throw-that-decided-the-match.js';

export const BOARD = { x: 14, y: 94, width: 432, height: 698 };
const LEFT = BOARD.x + 22;
const RIGHT = BOARD.x + BOARD.width - 22;
export const playAgainButton = () => ({ x: BOARD.x + 50, y: 716, width: BOARD.width - 100, height: 56 });

export function drawMatchResult(pen, { match, grades, decided, decidedBy, onward }) {
  const won = match.score[0] > match.score[1];
  const color = won ? COLORS.good : COLORS.bad;
  sign(pen, BOARD, { frame: color });
  const headline = `${won ? 'YOU WIN' : 'YOU LOSE'} ${match.score[0]}-${match.score[1]}`;
  write(pen, headline, BOARD.x + BOARD.width / 2, 162, { size: sizeToFit(pen, headline, BOARD.width - 40, 78), weight: 900, align: 'center', color });

  // A throw of the last end is on the ice beside the board. One from an earlier end is drawn here, under its words.
  const { isInTheLastEnd } = decidedBy;
  const below = writeWrapped(pen, decided, LEFT, isInTheLastEnd ? 222 : 212, RIGHT - LEFT, isInTheLastEnd ? { size: 40, line: 47, weight: 800 } : { size: 31, line: 37, weight: 800 });
  if (!isInTheLastEnd) drawTheThrowInSmall(pen, decidedBy, { x: LEFT, y: below - 18, width: RIGHT - LEFT, height: 466 - below });

  rule(pen, 466);
  const taken = match.sets[0].map((stone) => stone.chips - stone.chipsBefore);
  const total = taken.reduce((a, b) => a + b, 0);
  write(pen, total === 0 ? 'NO NEW CHIPS' : `${total} NEW CHIP${total > 1 ? 'S' : ''}`, LEFT, 503, { size: 32, weight: 900, color: total > 0 ? COLORS.bad : COLORS.good });
  match.sets[0].forEach((stone, i) => drawStone(pen, LEFT + 24 + i * 48.6, 542, 22, { ...stone, team: 0 }, { faded: total > 0 && taken[i] === 0 }));

  rule(pen, 580);
  const made = grades.filter((grade) => grade.made).length;
  write(pen, `${made} OF ${grades.length} PLANS MADE`, LEFT, 617, { size: 32, weight: 900, color: made > 0 ? COLORS.warm : COLORS.quiet });
  const apart = Math.min(46, (RIGHT - LEFT - 38) / Math.max(1, grades.length - 1));
  grades.forEach((grade, i) => drawMark(pen, LEFT + 19 + i * apart, 655, grade.made));

  const again = playAgainButton();
  sign(pen, again, { slate: COLORS.warm, frame: '#ffffff', snow: false });
  write(pen, onward, again.x + again.width / 2, again.y + 39, { size: 31, weight: 900, align: 'center', color: COLORS.ink });
}

/** A tick for a plan made, a cross for one that failed. */
function drawMark(pen, x, y, isMade) {
  pen.fillStyle = isMade ? '#2f8f5b' : '#8f3a38';
  pen.beginPath();
  pen.arc(x, y, 19, 0, 7);
  pen.fill();
  pen.strokeStyle = '#ffffff';
  pen.lineWidth = 5.5;
  pen.lineCap = 'round';
  pen.beginPath();
  for (const [[x0, y0], [x1, y1]] of isMade ? [[[-8, 1], [-2, 7]], [[-2, 7], [9, -7]]] : [[[-7, -7], [7, 7]], [[7, -7], [-7, 7]]]) {
    pen.moveTo(x + x0, y + y0);
    pen.lineTo(x + x1, y + y1);
  }
  pen.stroke();
}

function rule(pen, y) {
  pen.fillStyle = 'rgba(255,220,170,.22)';
  pen.fillRect(BOARD.x + 20, y, BOARD.width - 40, 2);
}
