// Your eight stones standing on the plank, and the signs that go up on the roof only when there is something
// to decide or to be told: the plan, the hammer choice, the rival's call, and how the end came out.
import { PLANS } from '../plans/each-end-is-graded-against-your-plan.js';
import { STONES_PER_SIDE } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { STONES_IN_A_SET } from '../match/four-ends-five-of-eight-stones.js';
import { COLORS, PLANK, RIVAL_TEXT, SIGN, TEAM_COLORS, percent, sign, write, writeWrapped } from './where-things-go-on-screen.js';
import { drawStone } from './stones-show-their-number-and-chips.js';

const inner = { x: SIGN.x + 13, width: SIGN.width - 24 };

/** Where each stone of the rack stands, for drawing and for clicking. */
export const rackSpot = (number) => ({ x: 44 + (number - 1) * 63, y: PLANK.y + 67, radius: 29 });

export function drawRack(pen, match, selected, isMyTurn) {
  // A stone on the ice shows its chips as they are now, before the throw is over.
  const now = match.sets[0].map((stone) => ({ ...stone, chips: match.ice.stones.find((each) => each.team === 0 && each.number === stone.number)?.chips ?? stone.chips }));
  write(pen, `${STONES_PER_SIDE} OF ${STONES_IN_A_SET} THIS END`, 14, PLANK.y + 25, { size: 20, color: COLORS.warm, weight: 800 });
  for (const stone of now) {
    const { x, y, radius } = rackSpot(stone.number);
    if (stone.number === selected && isMyTurn) {
      pen.strokeStyle = '#ffffff';
      pen.lineWidth = 4;
      pen.beginPath();
      pen.arc(x, y, radius + 5, 0, 7);
      pen.stroke();
    }
    drawStone(pen, x, y, radius, { ...stone, team: 0 }, { faded: stone.thrown });
  }
  const chips = now.find((stone) => stone.number === selected)?.chips ?? 0;
  write(pen, `STONE ${selected}: ${chips === 0 ? 'FRESH' : `${chips} CHIP${chips === 1 ? '' : 'S'}`}`, 516, PLANK.y + 25, { size: 20, align: 'right', weight: 800, color: chips === 0 ? COLORS.text : COLORS.bad });
}

/** The plans on offer before an end. `shares` is how often a skip makes each, `pays` what each puts in the purse. */
export function drawPlanCard(pen, offered, shares, pays) {
  sign(pen, { ...SIGN, height: 82 + offered.length * 122 });
  write(pen, 'CALL YOUR', inner.x, SIGN.y + 38, { size: 25, weight: 800 });
  write(pen, 'PLAN', inner.x, SIGN.y + 69, { size: 32, weight: 800, color: COLORS.warm });
  offered.forEach((plan, i) => {
    const box = planButton(i);
    sign(pen, box, { slate: '#3b3150', frame: COLORS.warm, snow: false });
    write(pen, `${i + 1} ${plan}`, box.x + 11, box.y + 34, { size: 21, weight: 800, color: COLORS.warm });
    const below = writeWrapped(pen, PLANS[plan], box.x + 11, box.y + 57, box.width - 18, { size: 18, weight: 600 });
    if (shares[plan] !== undefined) write(pen, `${percent(shares[plan])} make it, pays ${pays(plan)}`, box.x + 11, below + 1, { size: 16, weight: 700, color: COLORS.good });
  });
}
export const planButton = (i) => ({ x: SIGN.x + 9, y: SIGN.y + 80 + i * 121, width: SIGN.width - 18, height: 114 });

/** TAKE ONE or BLANK, each with its two simulated chances. `chosen` stays lit while the stone runs. */
export function drawHammerChoice(pen, choice, chosen) {
  sign(pen, SIGN, { frame: COLORS.warm });
  write(pen, 'LAST STONE', SIGN.x + SIGN.width / 2, SIGN.y + 38, { size: 27, weight: 800, color: COLORS.warm, align: 'center' });
  [['one', ['TAKE ONE', 'POINT']], ['blank', ['BLANK, KEEP', 'HAMMER']]].forEach(([name, title], i) => {
    const box = choiceButton(i);
    const lit = chosen === name;
    sign(pen, box, { slate: lit ? COLORS.warm : '#3b3150', frame: lit ? '#ffffff' : COLORS.panelEdge, snow: false });
    const color = lit ? COLORS.ink : COLORS.text;
    write(pen, String(i + 1), box.x + 11, box.y + 47, { size: 44, weight: 900, color });
    title.forEach((row, r) => write(pen, row, box.x + 41, box.y + 28 + r * 22, { size: 18, weight: 800, color }));
    for (const [row, [share, above, below]] of [[choice[name].shotWorks, 'shot', 'works'], [choice[name].winsAfter, 'then', 'wins']].entries()) {
      write(pen, percent(share), box.x + 10, box.y + 98 + row * 55, { size: share > 0.994 ? 33 : 40, weight: 900, color });
      write(pen, above, box.x + 104, box.y + 81 + row * 55, { size: 20, color });
      write(pen, below, box.x + 104, box.y + 101 + row * 55, { size: 20, color });
    }
  });
  write(pen, chosen === null ? 'Press 1 or 2' : 'Your call', SIGN.x + SIGN.width / 2, SIGN.y + SIGN.height - 14, { size: 20, color: COLORS.quiet, align: 'center' });
}
export const choiceButton = (i) => ({ x: SIGN.x + 9, y: SIGN.y + 50 + i * 184, width: SIGN.width - 18, height: 176 });

/** A small sign: who, and a few words. It is only as tall as it needs to be. */
export function drawCallCard(pen, { title, color = COLORS.text, words }) {
  pen.font = '700 25px "Segoe UI", system-ui, sans-serif';
  const rows = countRows(pen, words, inner.width);
  sign(pen, { ...SIGN, height: 62 + rows * 30 });
  write(pen, title, inner.x, SIGN.y + 36, { size: 24, weight: 800, color });
  writeWrapped(pen, words, inner.x, SIGN.y + 68, inner.width, { size: 25, line: 30 });
}

function countRows(pen, text, width) {
  let rows = 1;
  let row = '';
  for (const word of text.split(' ')) {
    const longer = row === '' ? word : `${row} ${word}`;
    if (row !== '' && pen.measureText(longer).width > width) {
      rows += 1;
      row = word;
    } else row = longer;
  }
  return rows;
}

/** The end is over: the score, the plan's grade and the one throw that caused it. */
export function drawEndCard(pen, end, grade, cause, isLast) {
  sign(pen, SIGN, { frame: grade.made ? COLORS.good : COLORS.bad });
  const mine = end.team === 0;
  const score = end.team === null ? 'BLANK END' : `${mine ? 'YOU SCORE' : 'RIVAL SCORES'} ${end.points}`;
  let y = writeWrapped(pen, score, inner.x, SIGN.y + 42, inner.width, { size: 28, weight: 800, color: end.team === null ? COLORS.text : mine ? TEAM_COLORS[0] : RIVAL_TEXT });
  y = writeWrapped(pen, `${grade.plan}:`, inner.x, y + 14, inner.width, { size: 23, weight: 800 });
  y = writeWrapped(pen, grade.made ? 'PLAN MADE' : 'PLAN FAILED', inner.x, y + 2, inner.width, { size: 28, weight: 800, color: grade.made ? COLORS.good : COLORS.bad });
  y = writeWrapped(pen, 'Decided by', inner.x, y + 12, inner.width, { size: 18, weight: 600, color: COLORS.quiet });
  writeWrapped(pen, cause, inner.x, y + 2, inner.width, { size: 22 });
  const box = continueButton();
  sign(pen, box, { slate: COLORS.warm, frame: '#ffffff', snow: false });
  write(pen, isLast ? 'RESULT' : 'NEXT END', box.x + box.width / 2, box.y + 35, { size: 25, weight: 800, align: 'center', color: COLORS.ink });
}
export const continueButton = () => ({ x: SIGN.x + 10, y: SIGN.y + SIGN.height - 62, width: SIGN.width - 20, height: 50 });
