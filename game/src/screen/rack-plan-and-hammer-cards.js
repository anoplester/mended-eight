// Your eight stones standing on the plank, and the signs that go up behind the house only when there is something
// to decide or to be told: the plan, the hammer choice, the rival's call, and how the end came out.
import { betterOption, howHard } from '../hammer/say-which-option-is-better.js';
import { PLANS } from '../plans/each-end-is-graded-against-your-plan.js';
import { STONES_PER_SIDE } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { STONES_IN_A_SET } from '../match/five-of-eight-stones-each-end.js';
import { COLORS, PLANK, RIVAL_TEXT, SIGN, TEAM_COLORS, percent, sign, signOf, sizeToFit, write, writeWrapped } from './where-things-go-on-screen.js';
import { drawStone } from './stones-show-their-number-and-chips.js';

const inner = { x: SIGN.x + 13, width: SIGN.width - 24 };

/** The rack only stands on the plank while there is a stone to choose, or a plan to choose with it in mind. */
export const isRackShown = ({ phase, match }) => phase === 'aim' || (phase === 'plan' && match.endNumber > 1);

/** Where each stone of the rack stands, for drawing and for clicking. */
export const rackSpot = (number) => ({ x: 44 + (number - 1) * 64, y: PLANK.y + 57, radius: 27 });

/** `beside` is the stone weighed beside the held one, or null. `isTold` says a line already stands over it. */
export function drawRack(pen, match, selected, { beside = null, isTold = false } = {}) {
  if (match.endNumber === 1 && !isTold) write(pen, `THROW ${STONES_PER_SIDE} OF YOUR ${STONES_IN_A_SET}`, 14, PLANK.y + 21, { size: 20, color: COLORS.warm, weight: 800 });
  for (const stone of match.sets[0]) {
    const { x, y, radius } = rackSpot(stone.number);
    if (stone.number === selected || stone.number === beside) {
      // As on the ice: the held one strong, the other thin and pale.
      const isHeld = stone.number === selected;
      pen.strokeStyle = isHeld ? '#ff8a4c' : '#cbbbe6';
      pen.lineWidth = isHeld ? 6 : 3;
      pen.beginPath();
      pen.arc(x, y, radius + (isHeld ? 1.5 : 2), 0, 7);
      pen.stroke();
    }
    drawStone(pen, x, y, radius, { ...stone, team: 0 }, { faded: stone.thrown });
  }
}

/** The plans on offer before an end. `pays` is what each puts in the purse. */
export function drawPlanCard(pen, offered, pays) {
  const card = planSign(offered.length);
  sign(pen, card);
  write(pen, 'YOUR PLAN?', card.x + card.width / 2, card.y + 40, { size: 27, weight: 900, align: 'center', color: COLORS.warm });
  offered.forEach((plan, i) => {
    const box = planButton(i);
    sign(pen, box, { slate: '#3b3150', frame: COLORS.warm, snow: false });
    write(pen, `${i + 1} ${plan}`, box.x + 11, box.y + 33, { size: 22, weight: 900, color: COLORS.warm });
    writeWrapped(pen, PLANS[plan], box.x + 11, box.y + 55, box.width - 16, { size: 20, weight: 600, line: 22 });
    if (pays) write(pen, `pays ${pays(plan)}`, box.x + 11, box.y + 104, { size: 21, weight: 900, color: COLORS.good });
  });
}
/** Its top stays where it is with three plans, however many there are, so a button is always in the same place. */
const planSign = (count) => ({ ...signOf(62 + 3 * 122), height: 62 + count * 122 });
export const planButton = (i) => ({ x: SIGN.x + 9, y: planSign(3).y + 54 + i * 122, width: SIGN.width - 18, height: 115 });

/** TAKE ONE or BLANK, each with one number: the chance to win the match if you try it, misses counted. `chosen` stays lit while the stone runs. */
export function drawHammerChoice(pen, choice, chosen) {
  sign(pen, choiceSign(), { frame: COLORS.warm });
  const heading = betterOption(choice) === null ? 'TOO CLOSE' : 'LAST STONE';
  write(pen, heading, SIGN.x + SIGN.width / 2, choiceSign().y + 30, { size: 22, weight: 900, color: COLORS.warm, align: 'center' });
  [['one', 'TAKE ONE'], ['blank', 'BLANK IT']].forEach(([name, title], i) => {
    const box = choiceButton(i);
    const lit = chosen === name;
    sign(pen, box, { slate: lit ? COLORS.warm : '#3b3150', frame: lit ? '#ffffff' : COLORS.panelEdge, snow: false });
    const color = lit ? COLORS.ink : COLORS.text;
    write(pen, `${i + 1} ${title}`, box.x + 9, box.y + 26, { size: 22, weight: 900, color });
    write(pen, percent(choice[name].winsCountingMisses), box.x + 8, box.y + 62, { size: 39, weight: 900, color });
    // Of the match, so it is never taken for the chance of a single throw on the ice.
    write(pen, 'win the', box.x + box.width - 9, box.y + 45, { size: 20, weight: 800, align: 'right', color });
    write(pen, 'match', box.x + box.width - 9, box.y + 63, { size: 20, weight: 800, align: 'right', color });
    write(pen, howHard(choice[name].shotWorks), box.x + 9, box.y + 84, { size: 20, color });
  });
}
export const choiceButton = (i) => ({ x: SIGN.x + 7, y: choiceSign().y + 39 + i * 92, width: SIGN.width - 14, height: 88 });
export const choiceSign = () => signOf(228);

/** How tall the sign of an end is. */
export const TALLEST = 246;

/** A small sign: who, and a few words. It is only as tall as it needs to be. */
export function drawCallCard(pen, { title, color = COLORS.text, words = '' }) {
  const rows = words === '' ? 0 : countRows(pen, words, inner.width, 22);
  const card = signOf(rows === 0 ? 54 : 62 + rows * 27);
  sign(pen, card);
  write(pen, title, inner.x, card.y + 36, { size: sizeToFit(pen, title, inner.width - 4, 24), weight: 800, color });
  writeWrapped(pen, words, inner.x, card.y + 68, inner.width, { size: 22, line: 27 });
}

function countRows(pen, text, width, size) {
  pen.font = `700 ${size}px "Segoe UI", system-ui, sans-serif`;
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

/** The end is over: the score, and the one throw that decided your plan. The plan's grade is on the plank below. */
export function drawEndCard(pen, end, cause, isLast) {
  const mine = end.team === 0;
  sign(pen, signOf(TALLEST), { frame: end.team === null ? COLORS.panelEdge : TEAM_COLORS[end.team] });
  const score = end.team === null ? 'BLANK END' : `${mine ? 'YOU SCORE' : 'THEY SCORE'} ${end.points}`;
  const y = writeWrapped(pen, score, inner.x, signOf(TALLEST).y + 38, inner.width, { size: 32, line: 34, weight: 900, color: end.team === null ? COLORS.text : mine ? TEAM_COLORS[0] : RIVAL_TEXT });
  const box = continueButton();
  // As large as fits above the button.
  const room = box.y - 6 - (y + 2);
  const size = [23, 22, 21, 20].find((each) => countRows(pen, cause, inner.width, each) * (each + 3) <= room) ?? 20;
  writeWrapped(pen, cause, inner.x, y + 2 + size * 0.6, inner.width, { size, line: size + 3 });
  sign(pen, box, { slate: COLORS.warm, frame: '#ffffff', snow: false });
  write(pen, isLast ? 'RESULT' : 'NEXT END', box.x + box.width / 2, box.y + 31, { size: 27, weight: 900, align: 'center', color: COLORS.ink });
}
export const continueButton = () => ({ x: SIGN.x + 10, y: SIGN.foot - 54, width: SIGN.width - 20, height: 44 });
