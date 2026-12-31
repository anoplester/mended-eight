// The end of a match, on a board at the side of the ice, with the house and the last stones in it beside it: who won, the one throw
// that decided it with its picture, the chips it all cost, and a mark for each end's plan.
import { COLORS, sign, sizeToFit, write, writeWrapped } from './where-things-go-on-screen.js';
import { drawStone } from './stones-show-their-number-and-chips.js';
import { drawTheThrowInSmall } from './throw-that-decided-the-match.js';
import { ball } from './painted-in-warm-light.js';

export const BOARD = { x: 10, y: 100, width: 536, height: 694 };
const LEFT = BOARD.x + 24;
const RIGHT = BOARD.x + BOARD.width - 24;
const WIDE = RIGHT - LEFT;
/** Where the rows stand, and how large the words are. */
export const ROWS = { heading: { y: 176, size: 92 }, cause: { y: 226, size: 38 }, picture: { to: 516 }, chips: { y: 562, size: 38, stones: 604 }, plans: { y: 682, size: 38 } };
export const playAgainButton = () => ({ x: BOARD.x + 60, y: 718, width: BOARD.width - 120, height: 64 });

export function drawMatchResult(pen, { match, grades, decided, decidedBy, onward }) {
  const won = match.score[0] > match.score[1];
  const color = won ? COLORS.good : COLORS.bad;
  sign(pen, BOARD, { frame: color });
  const headline = `${won ? 'YOU WIN' : 'YOU LOSE'} ${match.score[0]}-${match.score[1]}`;
  write(pen, headline, BOARD.x + BOARD.width / 2, ROWS.heading.y, { size: sizeToFit(pen, headline, WIDE, ROWS.heading.size), weight: 900, align: 'center', color });

  const { size } = ROWS.cause;
  const below = writeWrapped(pen, inShort(decided), LEFT, ROWS.cause.y, WIDE, { size, line: size + 4, weight: 800 });
  const top = below - size + 12;
  drawTheThrowInSmall(pen, decidedBy, { x: LEFT + 5, y: top, width: WIDE - 10, height: ROWS.picture.to - top });

  const taken = match.sets[0].map((stone) => stone.chips - stone.chipsBefore);
  const total = taken.reduce((a, b) => a + b, 0);
  write(pen, total === 0 ? 'NO NEW CHIPS' : `${total} NEW CHIP${total > 1 ? 'S' : ''}`, LEFT, ROWS.chips.y, { size: ROWS.chips.size, weight: 900, color: total > 0 ? COLORS.bad : COLORS.good });
  match.sets[0].forEach((stone, i) => drawStone(pen, LEFT + 29 + i * 61.4, ROWS.chips.stones, 28, { ...stone, team: 0 }, { faded: total > 0 && taken[i] === 0 }));

  write(pen, 'PLANS', LEFT, ROWS.plans.y, { size: ROWS.plans.size, weight: 900, color: COLORS.warm });
  placesOfTheMarks(grades.length).forEach(({ x, y, radius }, i) => drawMark(pen, x, y, radius, grades[i].made));

  const again = playAgainButton();
  sign(pen, again, { slate: COLORS.warm, frame: '#fff6e6', snow: false });
  write(pen, onward, again.x + again.width / 2, again.y + 46, { size: sizeToFit(pen, onward, again.width - 40, 38), weight: 900, align: 'center', color: COLORS.ink });
}

/** The cause in as few words as say it: every number in it is a stone's. */
export const inShort = (decided) => decided.replace(/ stone (\d)/, ' $1');

/** The marks stand beside their heading, one for each end, smaller only when there are many. */
export function placesOfTheMarks(count) {
  const from = LEFT + 138;
  const apart = Math.min(56, (RIGHT - from) / count);
  const radius = Math.min(24, apart / 2 - 1.5);
  return Array.from({ length: count }, (_, i) => ({ x: from + apart * (i + 0.5), y: ROWS.plans.y - 13, radius }));
}

/** A tick for a plan made, a cross for one that failed. */
function drawMark(pen, x, y, radius, isMade) {
  ball(pen, x, y, radius, radius, isMade ? '#2f9a60' : '#a8403c');
  pen.save();
  pen.translate(x, y);
  pen.scale(radius / 19, radius / 19);
  pen.strokeStyle = '#ffffff';
  pen.lineWidth = 5.5;
  pen.lineCap = 'round';
  pen.beginPath();
  for (const [[x0, y0], [x1, y1]] of isMade ? [[[-8, 1], [-2, 7]], [[-2, 7], [9, -7]]] : [[[-7, -7], [7, 7]], [[7, -7], [-7, 7]]]) {
    pen.moveTo(x0, y0);
    pen.lineTo(x1, y1);
  }
  pen.stroke();
  pen.restore();
}
