// Your eight stones standing on the plank, and the signs that go up on the roof only when there is something
// to decide or to be told: the plan, the hammer choice, the rival's call, and how the end came out.
import { betterOption, howHard } from '../hammer/say-which-option-is-better.js';
import { PLANS } from '../plans/each-end-is-graded-against-your-plan.js';
import { STONES_PER_SIDE } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { STONES_IN_A_SET } from '../match/four-ends-five-of-eight-stones.js';
import { COLORS, PLANK, RIVAL_TEXT, SIGN, TEAM_COLORS, percent, sign, write, writeWrapped } from './where-things-go-on-screen.js';
import { drawStone } from './stones-show-their-number-and-chips.js';

const inner = { x: SIGN.x + 13, width: SIGN.width - 24 };

/** The rack only stands on the plank while there is a stone to choose, or a plan to choose with it in mind. */
export const isRackShown = ({ phase, match }) => phase === 'aim' || (phase === 'plan' && match.endNumber > 1);

/** Where each stone of the rack stands, for drawing and for clicking. */
export const rackSpot = (number) => ({ x: 44 + (number - 1) * 64, y: PLANK.y + 59, radius: 30 });

export function drawRack(pen, match, selected) {
  write(pen, `THROW ${STONES_PER_SIDE} OF YOUR ${STONES_IN_A_SET}`, 14, PLANK.y + 21, { size: 20, color: COLORS.warm, weight: 800 });
  for (const stone of match.sets[0]) {
    const { x, y, radius } = rackSpot(stone.number);
    if (stone.number === selected) {
      pen.strokeStyle = '#ffffff';
      pen.lineWidth = 4;
      pen.beginPath();
      pen.arc(x, y, radius + 3, 0, 7);
      pen.stroke();
    }
    drawStone(pen, x, y, radius, { ...stone, team: 0 }, { faded: stone.thrown });
  }
  const { chips } = match.sets[0][selected - 1];
  write(pen, chips === 0 ? 'FRESH STONE' : `${chips} CHIP${chips === 1 ? '' : 'S'}`, 522, PLANK.y + 21, { size: 20, align: 'right', weight: 800, color: chips === 0 ? COLORS.text : COLORS.bad });
}

/** The plans on offer before an end. `pays` is what each puts in the purse. */
export function drawPlanCard(pen, offered, pays) {
  sign(pen, { ...SIGN, height: 62 + offered.length * 118 });
  write(pen, 'YOUR PLAN?', SIGN.x + SIGN.width / 2, SIGN.y + 40, { size: 27, weight: 900, align: 'center', color: COLORS.warm });
  offered.forEach((plan, i) => {
    const box = planButton(i);
    sign(pen, box, { slate: '#3b3150', frame: COLORS.warm, snow: false });
    write(pen, `${i + 1} ${plan}`, box.x + 11, box.y + 33, { size: 22, weight: 900, color: COLORS.warm });
    writeWrapped(pen, PLANS[plan], box.x + 11, box.y + 55, box.width - 16, { size: 19, weight: 600, line: 21 });
    write(pen, `pays ${pays(plan)}`, box.x + 11, box.y + 100, { size: 21, weight: 900, color: COLORS.good });
  });
}
export const planButton = (i) => ({ x: SIGN.x + 9, y: SIGN.y + 54 + i * 118, width: SIGN.width - 18, height: 111 });

/** TAKE ONE or BLANK, each with one number: the chance to win the match if you try it, misses counted. `chosen` stays lit while the stone runs. */
export function drawHammerChoice(pen, choice, chosen) {
  sign(pen, { ...SIGN, height: 318 }, { frame: COLORS.warm });
  const heading = betterOption(choice) === null ? [['TOO CLOSE', 24], ['TO CALL', 45]] : [['LAST STONE', 37]];
  for (const [words, down] of heading) write(pen, words, SIGN.x + SIGN.width / 2, SIGN.y + down, { size: heading.length > 1 ? 23 : 27, weight: 900, color: COLORS.warm, align: 'center' });
  [['one', 'TAKE ONE'], ['blank', 'BLANK IT']].forEach(([name, title], i) => {
    const box = choiceButton(i);
    const lit = chosen === name;
    sign(pen, box, { slate: lit ? COLORS.warm : '#3b3150', frame: lit ? '#ffffff' : COLORS.panelEdge, snow: false });
    const color = lit ? COLORS.ink : COLORS.text;
    write(pen, `${i + 1} ${title}`, box.x + 11, box.y + 32, { size: 24, weight: 900, color });
    write(pen, percent(choice[name].winsCountingMisses), box.x + 10, box.y + 85, { size: 52, weight: 900, color });
    write(pen, 'to', box.x + 122, box.y + 63, { size: 20, weight: 800, color });
    write(pen, 'win', box.x + 122, box.y + 84, { size: 20, weight: 800, color });
    write(pen, howHard(choice[name].shotWorks), box.x + 11, box.y + 113, { size: 22, color });
  });
}
export const choiceButton = (i) => ({ x: SIGN.x + 9, y: SIGN.y + 50 + i * 131, width: SIGN.width - 18, height: 125 });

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

const END_CARD = 274;

/** The end is over: the score, and the one throw that decided your plan. The plan's grade is on the plank below. */
export function drawEndCard(pen, end, cause, isLast) {
  const mine = end.team === 0;
  sign(pen, { ...SIGN, height: END_CARD }, { frame: end.team === null ? COLORS.panelEdge : TEAM_COLORS[end.team] });
  const score = end.team === null ? 'BLANK END' : `${mine ? 'YOU SCORE' : 'THEY SCORE'} ${end.points}`;
  const y = writeWrapped(pen, score, inner.x, SIGN.y + 44, inner.width, { size: 34, weight: 900, color: end.team === null ? COLORS.text : mine ? TEAM_COLORS[0] : RIVAL_TEXT });
  writeWrapped(pen, cause, inner.x, y + 12, inner.width, { size: 23, line: 27 });
  const box = continueButton();
  sign(pen, box, { slate: COLORS.warm, frame: '#ffffff', snow: false });
  write(pen, isLast ? 'RESULT' : 'NEXT END', box.x + box.width / 2, box.y + 36, { size: 27, weight: 900, align: 'center', color: COLORS.ink });
}
export const continueButton = () => ({ x: SIGN.x + 10, y: SIGN.y + END_CARD - 62, width: SIGN.width - 20, height: 50 });
