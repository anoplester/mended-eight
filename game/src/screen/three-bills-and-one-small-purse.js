// Between matches: the rink with your eight stones and their draws on it, and at its edges what else there is to pay. On
// the wall the next club and the winter so far; on the plank two small signs, flood and rest, the purse and the way on.
import { FLOOD_THE_ICE, REGRIND_ONE_STONE, REST_THE_SWEEPERS, crowdPays, priceOf } from '../club/purse-never-pays-for-everything.js';
import { MATCHES_IN_A_WINTER, howItEnded, isWinterOver, matchesWon } from '../club/twelve-matches-with-the-same-eight-stones.js';
import { fullSweepAdds } from '../club/what-an-unpaid-bill-costs.js';
import { COLORS, HOUSE, PLANK, sign, sizeToFit, write } from './where-things-go-on-screen.js';
import { drawFixtures } from './twelve-fixtures-of-the-winter.js';
import { drawRooftop } from './rooftop-rink-from-high-above.js';
import { drawEightDraws } from './eight-draws-on-the-ice.js';

export { stoneSpot } from './eight-draws-on-the-ice.js';

const TOP = PLANK.y + 5;
const HIGH = 77;
/** How large the words are that say what flood and rest do. */
export const EFFECT = 37;
/** The two signs at the rink's edge: 0 is the flood, 1 the rest. */
export const billButton = (i) => ({ x: 236 + i * 296, y: TOP, width: 288, height: HIGH });
export const playButton = { x: 1048, y: TOP, width: 222, height: HIGH };
/** Out of the way under the speaker, with only an arrow going round on it: it asks before it does anything. */
export const newWinterButton = { x: 10, y: 44, width: 98, height: 33 };

const sweepAdds = remember((legs) => fullSweepAdds(legs));

/** Flood and rest as they stand: name, price and the one thing paying changes. */
export function signsFor(winter, choice) {
  return [
    { name: 'FLOOD', price: FLOOD_THE_ICE, isPaid: choice.flood, isNeeded: winter.iceWear > 0, gives: `crowd +${crowdPays(0) - crowdPays(winter.iceWear)}` },
    { name: 'REST', price: REST_THE_SWEEPERS, isPaid: choice.rest, isNeeded: winter.legs < 1, gives: `sweep +${(sweepAdds(1) - sweepAdds(winter.legs)).toFixed(1)} m` },
  ];
}

export function drawBetweenMatches(pen, page) {
  const { winter, choice, clock, asksAgain } = page;
  const isOver = isWinterOver(winter);
  drawRooftop(pen, clock);
  drawFixtures(pen, winter);
  if (isOver) drawEnding(pen, winter);
  else {
    drawEightDraws(pen, page);
    const left = winter.purse - priceOf(choice);
    drawRegrindPrice(pen, left);
    signsFor(winter, choice).forEach((each, i) => drawEdgeSign(pen, each, billButton(i), left));
    write(pen, 'PURSE', 832, TOP + 49, { size: 27, weight: 900 });
    write(pen, String(left), 1034, TOP + 67, { size: 78, weight: 900, align: 'right', color: COLORS.warm });
  }
  button(pen, newWinterButton, asksAgain ? 'SURE?' : '', { size: 22, slate: COLORS.panel, color: COLORS.bad });
  if (!asksAgain) drawRoundAgain(pen, newWinterButton);
  button(pen, playButton, isOver ? 'PLAY AGAIN' : `MATCH ${winter.played + 1}`, { size: isOver ? 32 : 38, slate: COLORS.warm, color: COLORS.ink });
}

/** An arrow going round: the winter from its start. */
function drawRoundAgain(pen, box) {
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  pen.strokeStyle = COLORS.quiet;
  pen.fillStyle = COLORS.quiet;
  pen.lineWidth = 3;
  pen.lineCap = 'round';
  pen.beginPath();
  pen.arc(x, y, 8, -0.3, 4.6);
  pen.stroke();
  pen.beginPath();
  for (const [dx, dy] of [[3.5, -5.5], [13.5, -5.5], [8.5, 2]]) pen.lineTo(x + dx, y + dy);
  pen.fill();
}

/** What a mark on a stone costs, under the stones it is for. */
function drawRegrindPrice(pen, left) {
  write(pen, 'REGRIND', 12, TOP + 49, { size: 27, weight: 900 });
  write(pen, String(REGRIND_ONE_STONE), 224, TOP + 58, { size: 56, weight: 900, align: 'right', color: left >= REGRIND_ONE_STONE ? COLORS.warm : COLORS.bad });
}

/** Lit when it is paid, dim when there is nothing to pay for, its price red when the purse cannot. */
function drawEdgeSign(pen, { name, price, gives, isPaid, isNeeded }, box, left) {
  sign(pen, box, { slate: isPaid ? COLORS.good : COLORS.panel, frame: isPaid ? '#ffffff' : isNeeded ? COLORS.warm : COLORS.panelEdge, snow: false });
  const ink = isPaid ? COLORS.ink : isNeeded ? COLORS.text : '#8f86a5';
  write(pen, name, box.x + 15, box.y + 29, { size: 24, weight: 900, color: ink });
  write(pen, String(price), box.x + box.width - 15, box.y + 32, { size: 32, weight: 900, align: 'right', color: isPaid || !isNeeded ? ink : left >= price ? COLORS.warm : COLORS.bad });
  // What it does is what you choose by, so it is the largest thing on the sign.
  write(pen, isNeeded ? gives : 'not due', box.x + 15, box.y + 64, { size: EFFECT, weight: 800, color: isPaid ? COLORS.ink : isNeeded ? COLORS.good : '#8f86a5' });
}

function button(pen, box, words, { size, slate, color }) {
  sign(pen, box, { slate, frame: COLORS.panelEdge, snow: false });
  write(pen, words, box.x + box.width / 2, box.y + box.height / 2 + size * 0.36, { size, weight: 900, align: 'center', color });
}

function drawEnding(pen, winter) {
  const { title, words } = howItEnded(winter);
  const box = { x: 190, y: HOUSE.y + 150, width: 900, height: 320 };
  const middle = box.x + box.width / 2;
  sign(pen, box, { frame: COLORS.warm });
  const won = matchesWon(winter);
  write(pen, title, middle, box.y + 82, { size: sizeToFit(pen, title, box.width - 60, 60), weight: 900, align: 'center', color: COLORS.warm });
  write(pen, `${won} OF ${MATCHES_IN_A_WINTER} WON`, middle, box.y + 192, { size: 96, weight: 900, align: 'center', color: won >= 7 ? COLORS.good : COLORS.warm });
  write(pen, words, middle, box.y + 244, { size: sizeToFit(pen, words, box.width - 60, 34), align: 'center' });
  const [points, chips] = [winter.results.reduce((sum, each) => sum + each.you, 0), winter.stones.reduce((sum, each) => sum + each.chips, 0)];
  write(pen, `${points} points scored. ${chips} chips still in the eight.`, middle, box.y + 288, { size: 28, align: 'center', color: COLORS.quiet });
}

/** Each slide is only worked out once, not on every frame. */
function remember(work) {
  const known = new Map();
  return (given) => {
    if (!known.has(given)) known.set(given, work(given));
    return known.get(given);
  };
}
