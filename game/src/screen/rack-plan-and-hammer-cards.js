// The two side panels. Left: your eight stones, their chips, and which five are gone this end. Right: the
// one thing to decide or know now: the plan, the hammer choice, the rival's call, or how the end came out.
import { PLANS } from '../plans/each-end-is-graded-against-your-plan.js';
import { STONES_PER_SIDE } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { STONES_IN_A_SET } from '../match/four-ends-five-of-eight-stones.js';
import { COLORS, LEFT_PANEL, RIGHT_PANEL, TEAM_COLORS, panel, percent, write, writeWrapped } from './where-things-go-on-screen.js';
import { drawStone } from './stones-show-their-number-and-chips.js';

const inner = { x: RIGHT_PANEL.x + 11, width: RIGHT_PANEL.width - 22 };

/** Where each stone of the rack sits, for drawing and for clicking. */
export function rackSpot(number) {
  const i = number - 1;
  return { x: LEFT_PANEL.x + 50 + (i % 2) * 88, y: LEFT_PANEL.y + 112 + Math.floor(i / 2) * 90, radius: 33 };
}

export function drawRack(pen, match, selected, isMyTurn) {
  panel(pen, LEFT_PANEL);
  const middle = LEFT_PANEL.x + LEFT_PANEL.width / 2;
  write(pen, 'YOUR STONES', middle, LEFT_PANEL.y + 30, { size: 24, align: 'center', weight: 800 });
  write(pen, `${STONES_PER_SIDE} OF ${STONES_IN_A_SET} THIS END`, middle, LEFT_PANEL.y + 58, { size: 21, align: 'center', color: COLORS.warm });
  // A stone on the ice shows its chips as they are now, before the throw is over.
  const now = match.sets[0].map((stone) => ({ ...stone, chips: match.ice.stones.find((each) => each.team === 0 && each.number === stone.number)?.chips ?? stone.chips }));
  for (const stone of now) {
    const { x, y, radius } = rackSpot(stone.number);
    if (stone.number === selected && isMyTurn) {
      pen.strokeStyle = COLORS.text;
      pen.lineWidth = 5;
      pen.beginPath();
      pen.arc(x, y, radius + 6, 0, 7);
      pen.stroke();
    }
    drawStone(pen, x, y, radius, { ...stone, team: 0 }, { behind: COLORS.panel, faded: stone.thrown });
  }
  const held = now.find((stone) => stone.number === selected);
  const chips = held?.chips ?? 0;
  write(pen, chips === 0 ? `STONE ${selected}: FRESH` : `STONE ${selected}: ${chips} CHIP${chips === 1 ? '' : 'S'}`, middle, LEFT_PANEL.y + LEFT_PANEL.height - 12, { size: 20, align: 'center', color: chips === 0 ? COLORS.text : COLORS.bad });
}

/** Three plans before an end, or two while you hold the hammer. `shares` is how often a skip makes each. */
export function drawPlanCard(pen, offered, shares) {
  panel(pen, RIGHT_PANEL);
  write(pen, 'CALL YOUR', inner.x, RIGHT_PANEL.y + 34, { size: 25, weight: 800 });
  write(pen, 'PLAN', inner.x, RIGHT_PANEL.y + 66, { size: 32, weight: 800, color: COLORS.warm });
  offered.forEach((plan, i) => {
    const box = planButton(i);
    panel(pen, box, '#3c3358', COLORS.warm);
    write(pen, `${i + 1} ${plan}`, box.x + 8, box.y + 32, { size: 23, weight: 800, color: COLORS.warm });
    const below = writeWrapped(pen, PLANS[plan], box.x + 9, box.y + 58, box.width - 16, { size: 18, weight: 600 });
    if (shares[plan] !== undefined) write(pen, `skips make ${percent(shares[plan])}`, box.x + 9, below + 3, { size: 17, weight: 600, color: COLORS.quiet });
  });
}
export const planButton = (i) => ({ x: RIGHT_PANEL.x + 6, y: RIGHT_PANEL.y + 82 + i * 126, width: RIGHT_PANEL.width - 12, height: 118 });

/** TAKE ONE or BLANK, each with its two simulated chances. `chosen` stays lit while the stone runs. */
export function drawHammerChoice(pen, choice, chosen) {
  panel(pen, RIGHT_PANEL, COLORS.panel, COLORS.warm);
  write(pen, 'LAST STONE', inner.x, RIGHT_PANEL.y + 33, { size: 27, weight: 800, color: COLORS.warm });
  [['one', ['TAKE ONE', 'POINT']], ['blank', ['BLANK, KEEP', 'HAMMER']]].forEach(([name, title], i) => {
    const box = choiceButton(i);
    const lit = chosen === name;
    panel(pen, box, lit ? COLORS.warm : '#3c3358', lit ? '#fff' : COLORS.panelEdge);
    const color = lit ? COLORS.ink : COLORS.text;
    write(pen, String(i + 1), box.x + 9, box.y + 47, { size: 46, weight: 800, color });
    title.forEach((row, r) => write(pen, row, box.x + 41, box.y + 27 + r * 23, { size: 19, weight: 800, color }));
    write(pen, percent(choice[name].shotWorks), box.x + 8, box.y + 100, { size: 40, weight: 800, color });
    write(pen, 'shot', box.x + 100, box.y + 84, { size: 21, color });
    write(pen, 'works', box.x + 100, box.y + 104, { size: 21, color });
    write(pen, percent(choice[name].winsAfter), box.x + 8, box.y + 156, { size: 40, weight: 800, color });
    write(pen, 'then', box.x + 100, box.y + 140, { size: 20, color });
    write(pen, 'wins', box.x + 100, box.y + 160, { size: 20, color });
  });
  writeWrapped(pen, chosen === null ? 'Press 1 or 2' : 'Your call', inner.x, RIGHT_PANEL.y + RIGHT_PANEL.height - 12, inner.width, { size: 22, color: COLORS.quiet });
}
export const choiceButton = (i) => ({ x: RIGHT_PANEL.x + 6, y: RIGHT_PANEL.y + 44 + i * 192, width: RIGHT_PANEL.width - 12, height: 182 });

/** What is going on: whose stone it is, the rival's call, and the plan in force. */
export function drawCallCard(pen, { title, color = COLORS.text, words, plan, hints = [] }) {
  panel(pen, RIGHT_PANEL);
  let y = writeWrapped(pen, title, inner.x, RIGHT_PANEL.y + 38, inner.width, { size: 31, weight: 800, color });
  y = writeWrapped(pen, words, inner.x, y + 10, inner.width, { size: 27 });
  for (const hint of hints) y = writeWrapped(pen, hint, inner.x, y + 10, inner.width, { size: 19, weight: 600, color: COLORS.quiet });
  if (plan) {
    write(pen, 'YOUR PLAN', inner.x, RIGHT_PANEL.y + RIGHT_PANEL.height - 46, { size: 20, color: COLORS.quiet });
    write(pen, plan, inner.x, RIGHT_PANEL.y + RIGHT_PANEL.height - 16, { size: 28, weight: 800, color: COLORS.warm });
  }
}

/** The end is over: the score, the plan's grade and the one throw that caused it. */
export function drawEndCard(pen, end, grade, cause, isLast) {
  panel(pen, RIGHT_PANEL, COLORS.panel, grade.made ? COLORS.good : COLORS.bad);
  const mine = end.team === 0;
  const score = end.team === null ? 'BLANK END' : `${mine ? 'YOU SCORE' : 'RIVAL SCORES'} ${end.points}`;
  let y = writeWrapped(pen, score, inner.x, RIGHT_PANEL.y + 38, inner.width, { size: 30, weight: 800, color: end.team === null ? COLORS.text : mine ? TEAM_COLORS[0] : '#d2a8ff' });
  y = writeWrapped(pen, `${grade.plan}:`, inner.x, y + 14, inner.width, { size: 24, weight: 800 });
  y = writeWrapped(pen, grade.made ? 'PLAN MADE' : 'PLAN FAILED', inner.x, y + 2, inner.width, { size: 30, weight: 800, color: grade.made ? COLORS.good : COLORS.bad });
  y = writeWrapped(pen, 'Decided by', inner.x, y + 12, inner.width, { size: 19, weight: 600, color: COLORS.quiet });
  writeWrapped(pen, cause, inner.x, y + 2, inner.width, { size: 23 });
  const box = continueButton();
  panel(pen, box, COLORS.warm, '#fff');
  write(pen, isLast ? 'RESULT' : 'NEXT END', box.x + box.width / 2, box.y + 35, { size: 26, weight: 800, align: 'center', color: COLORS.ink });
}
export const continueButton = () => ({ x: RIGHT_PANEL.x + 8, y: RIGHT_PANEL.y + RIGHT_PANEL.height - 60, width: RIGHT_PANEL.width - 16, height: 50 });
