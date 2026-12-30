// The end of a match, on a board standing in front of the ice, with the last stones still in view beside it: who
// won, then three facts: the throw that decided it, the chips it cost, and how each end's plan went.
import { COLORS, sign, sizeToFit, write, writeWrapped } from './where-things-go-on-screen.js';
import { drawStone } from './stones-show-their-number-and-chips.js';

export const BOARD = { x: 18, y: 116, width: 640, height: 670 };
const LEFT = BOARD.x + 26;
const RIGHT = BOARD.x + BOARD.width - 26;
const MARKS_BESIDE = 5;
export const playAgainButton = () => ({ x: BOARD.x + 130, y: 706, width: BOARD.width - 260, height: 62 });

export function drawMatchResult(pen, { match, grades, decided, onward }) {
  const won = match.score[0] > match.score[1];
  const color = won ? COLORS.good : COLORS.bad;
  sign(pen, BOARD, { frame: color });
  const headline = `${won ? 'YOU WIN' : 'YOU LOSE'} ${match.score[0]}-${match.score[1]}`;
  write(pen, headline, BOARD.x + BOARD.width / 2, 224, { size: sizeToFit(pen, headline, BOARD.width - 48, 112), weight: 900, align: 'center', color });

  writeWrapped(pen, decided, LEFT, 288, RIGHT - LEFT, { size: 36, line: 43, weight: 800 });

  rule(pen, 418);
  const taken = match.sets[0].map((stone) => stone.chips - stone.chipsBefore);
  const total = taken.reduce((a, b) => a + b, 0);
  write(pen, total === 0 ? 'NO NEW CHIPS' : `${total} NEW CHIP${total > 1 ? 'S' : ''}`, LEFT, 462, { size: 36, weight: 900, color: total > 0 ? COLORS.bad : COLORS.good });
  match.sets[0].forEach((stone, i) => {
    const x = LEFT + 34 + i * 74.3;
    drawStone(pen, x, 516, 33, { ...stone, team: 0 }, { faded: total > 0 && taken[i] === 0 });
  });

  rule(pen, 570);
  const made = grades.filter((grade) => grade.made).length;
  // A long match has more marks than fit beside the words, so they stand in a row below.
  const isLong = grades.length > MARKS_BESIDE;
  write(pen, `${made} OF ${grades.length} PLANS MADE`, LEFT, isLong ? 612 : 648, { size: 36, weight: 900, color: made > 0 ? COLORS.warm : COLORS.quiet });
  const apart = Math.min(46, (RIGHT - LEFT - 38) / (grades.length - 1));
  grades.forEach((grade, i) => (isLong ? drawMark(pen, LEFT + 19 + i * apart, 654, grade.made) : drawMark(pen, RIGHT - 22 - (grades.length - 1 - i) * 46, 636, grade.made)));

  const again = playAgainButton();
  sign(pen, again, { slate: COLORS.warm, frame: '#ffffff', snow: false });
  write(pen, onward, again.x + again.width / 2, again.y + 43, { size: 34, weight: 900, align: 'center', color: COLORS.ink });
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
