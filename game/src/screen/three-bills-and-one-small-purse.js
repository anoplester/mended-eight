// Between matches, on one board: the eight stones with their damage, the three bills, each with its price and the
// one thing it changes, the purse, and the winter so far with the next club to climb the stairs.
import { FLOOD_THE_ICE, REGRIND_ONE_STONE, REST_THE_SWEEPERS, crowdPays, priceOf } from '../club/purse-never-pays-for-everything.js';
import { MATCHES_IN_A_WINTER, clubFor, howItEnded, isWinterOver, matchesWon } from '../club/twelve-matches-with-the-same-eight-stones.js';
import { chipsCost, fullSweepAdds } from '../club/what-an-unpaid-bill-costs.js';
import { COLORS, PICTURE, RIVAL_TEXT, sign, sizeToFit, write, writeWrapped } from './where-things-go-on-screen.js';
import { drawRooftop } from './rooftop-rink-at-dusk.js';
import { drawStone } from './stones-show-their-number-and-chips.js';

const SHELF = { x: 14, y: 124, width: 1252, height: 204 };
const BILLS_Y = 344;
const BILL = { width: 316, height: 286 };
const TIN = { x: 992, y: BILLS_Y, width: 274, height: BILL.height };
const WINTER = { x: 14, y: 646, width: 1252, height: 146 };
const PAPER = '#fbf1dc';
const PAPER_INK = '#2a2036';
const GREEN = '#1d7a4a';
const RED = '#b3261a';

export const stoneSpot = (number) => ({ x: 92 + (number - 1) * 156.5, y: SHELF.y + 82, radius: 64 });
export const billButton = (i) => ({ x: 14 + i * (BILL.width + 10), y: BILLS_Y, ...BILL });
export const playButton = { x: 992, y: 664, width: 258, height: 72 };
export const newWinterButton = { x: 1090, y: 747, width: 160, height: 32 };

const cost = remember((chips, wear) => chipsCost(chips, wear));
const sweepAdds = remember((legs) => fullSweepAdds(legs));

/** The three bills as they stand: price, and in one line what paying gives or what leaving it means. */
export function billsFor(winter, choice) {
  const worst = winter.stones.filter((stone) => !choice.regrind.includes(stone.number)).reduce((a, b) => (b.chips > a.chips ? b : a), { chips: 0, number: 0 });
  const chosen = choice.regrind.length;
  const [hasChips, isWorn, isTired] = [winter.stones.some((stone) => stone.chips > 0), winter.iceWear > 0, winter.legs < 1];
  return [
    {
      name: 'REGRIND', price: REGRIND_ONE_STONE * Math.max(1, chosen), each: chosen === 0 ? 'a stone' : '', isPaid: chosen > 0, isNeeded: hasChips,
      says: chosen > 0 ? `Stone${chosen > 1 ? 's' : ''} ${choice.regrind.join(', ')}: smooth again, but lighter` : hasChips ? `Stone ${worst.number} stops ${metres(cost(worst.chips, winter.iceWear).short)} short` : 'Every stone is sound',
    },
    {
      name: 'FLOOD ICE', price: FLOOD_THE_ICE, isPaid: choice.flood, isNeeded: isWorn,
      says: choice.flood || !isWorn ? 'Smooth ice, and a full crowd pays' : `Chips bite harder, the crowd pays ${crowdPays(0) - crowdPays(winter.iceWear)} less`,
    },
    {
      name: 'REST PAIR', price: REST_THE_SWEEPERS, isPaid: choice.rest, isNeeded: isTired,
      says: choice.rest || !isTired ? `Fresh: a sweep adds ${metres(sweepAdds(1))}` : `Tired: a sweep adds only ${metres(sweepAdds(winter.legs))}, and throws stray`,
    },
  ];
}

export function headlineFor(winter, choice) {
  const left = [
    winter.stones.some((stone) => stone.chips > 0 && !choice.regrind.includes(stone.number)) && 'STONES',
    winter.iceWear > 0 && !choice.flood && 'ICE',
    winter.legs < 1 && !choice.rest && 'SWEEPERS',
  ].filter(Boolean);
  if (left.length === 3) return 'THREE BILLS, ONE SMALL PURSE';
  return left.length === 0 ? 'EVERY BILL IS PAID' : `UNPAID: ${left.join(' AND ')}`;
}

export function drawBetweenMatches(pen, { winter, choice, clock, asksAgain }) {
  drawRooftop(pen, clock);
  const isOver = isWinterOver(winter);
  const ending = isOver ? howItEnded(winter) : null;
  drawHeadline(pen, isOver ? ending.title : headlineFor(winter, choice));
  drawShelf(pen, winter, choice);
  if (isOver) drawEnding(pen, winter, ending);
  else {
    billsFor(winter, choice).forEach((bill, i) => drawBill(pen, bill, billButton(i), winter.purse - priceOf(choice)));
    drawTin(pen, winter, choice);
  }
  drawWinter(pen, winter, asksAgain);
}

function drawHeadline(pen, words) {
  sign(pen, { x: 14, y: 10, width: 1252, height: 102 }, { frame: COLORS.warm });
  const size = sizeToFit(pen, words, 1190, 84);
  write(pen, words, PICTURE.width / 2, 62 + size * 0.36, { size, weight: 900, align: 'center', color: COLORS.warm });
}

function drawShelf(pen, winter, choice) {
  sign(pen, SHELF);
  for (const stone of winter.stones) {
    const { x, y, radius } = stoneSpot(stone.number);
    const isChosen = choice.regrind.includes(stone.number);
    if (isChosen) {
      pen.strokeStyle = COLORS.good;
      pen.lineWidth = 7;
      pen.beginPath();
      pen.arc(x, y, radius + 7, 0, 7);
      pen.stroke();
    }
    drawStone(pen, x, y, radius, { ...stone, team: 0 });
    const words = isChosen ? 'REGRIND' : stone.chips === 0 ? 'SOUND' : `${stone.chips} CHIP${stone.chips > 1 ? 'S' : ''}`;
    write(pen, words, x, SHELF.y + 187, { size: 30, weight: 900, align: 'center', color: isChosen || stone.chips === 0 ? COLORS.good : COLORS.bad });
  }
}

/** A paper bill nailed to the board, stamped PAID or UNPAID. */
function drawBill(pen, bill, box, moneyLeft) {
  sign(pen, box, { slate: PAPER, frame: bill.isPaid ? COLORS.good : COLORS.panelEdge });
  const x = box.x + 20;
  write(pen, bill.name, x, box.y + 50, { size: 36, weight: 900, color: PAPER_INK });
  write(pen, String(bill.price), x, box.y + 134, { size: 86, weight: 900, color: PAPER_INK });
  if (bill.each) write(pen, bill.each, x + 2, box.y + 163, { size: 24, weight: 800, color: '#6b5d72' });
  const lacks = bill.isPaid ? 0 : bill.price - moneyLeft;
  const stamp = bill.isPaid ? 'PAID' : !bill.isNeeded ? 'NOT DUE' : lacks > 0 ? `${lacks} SHORT` : 'UNPAID';
  drawStamp(pen, stamp, box.x + box.width - 92, box.y + 106, bill.isPaid ? GREEN : bill.isNeeded ? RED : '#7c7088');
  writeWrapped(pen, bill.says, x, box.y + 200, box.width - 34, { size: 28, line: 33, weight: 800, color: bill.isPaid || !bill.isNeeded ? GREEN : RED });
}

function drawStamp(pen, words, x, y, color) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(-0.13);
  pen.strokeStyle = color;
  pen.lineWidth = 5;
  pen.strokeRect(-76, -26, 152, 50);
  write(pen, words, 0, 11, { size: 31, weight: 900, align: 'center', color });
  pen.restore();
}

function drawTin(pen, winter, choice) {
  sign(pen, TIN, { frame: COLORS.warm });
  const middle = TIN.x + TIN.width / 2;
  write(pen, 'PURSE', middle, TIN.y + 50, { size: 36, weight: 900, align: 'center' });
  write(pen, String(winter.purse - priceOf(choice)), middle, TIN.y + 186, { size: 150, weight: 900, align: 'center', color: COLORS.warm });
  write(pen, `last match paid ${winter.results.at(-1).earned.total}`, middle, TIN.y + 250, { size: 25, weight: 800, align: 'center', color: COLORS.quiet });
}

function drawWinter(pen, winter, asksAgain) {
  sign(pen, WINTER);
  write(pen, `THE WINTER: ${matchesWon(winter)} WON`, 32, WINTER.y + 44, { size: 28, weight: 900, color: COLORS.warm });
  for (let i = 0; i < MATCHES_IN_A_WINTER; i += 1) {
    const x = 32 + i * 46;
    const result = winter.results[i];
    pen.fillStyle = result ? (result.won ? '#2f8f5b' : '#a83c33') : i === winter.played ? COLORS.warm : '#3a3350';
    pen.beginPath();
    pen.roundRect(x, WINTER.y + 66, 41, 58, 5);
    pen.fill();
    write(pen, result ? (result.won ? 'W' : 'L') : String(i + 1), x + 20.5, WINTER.y + 105, { size: 28, weight: 900, align: 'center', color: i === winter.played ? COLORS.ink : result ? '#ffffff' : '#9d92b5' });
  }
  if (!isWinterOver(winter)) {
    const club = clubFor(winter.played);
    write(pen, `NEXT: ${club.name.toUpperCase()}`, 612, WINTER.y + 44, { size: 28, weight: 900, color: RIVAL_TEXT });
    writeWrapped(pen, club.line, 612, WINTER.y + 82, 360, { size: 25, line: 30 });
  }
  button(pen, newWinterButton, asksAgain ? 'SURE?' : 'NEW WINTER', { size: 18, slate: '#3a3350', color: asksAgain ? COLORS.bad : COLORS.quiet });
  button(pen, playButton, isWinterOver(winter) ? 'PLAY AGAIN' : `MATCH ${winter.played + 1}`, { size: 38, slate: COLORS.warm, color: COLORS.ink });
}

function button(pen, box, words, { size, slate, color }) {
  sign(pen, box, { slate, frame: '#ffffff33', snow: false });
  write(pen, words, box.x + box.width / 2, box.y + box.height / 2 + size * 0.36, { size, weight: 900, align: 'center', color });
}

function drawEnding(pen, winter, { words }) {
  sign(pen, { x: 14, y: BILLS_Y, width: 1252, height: BILL.height }, { frame: COLORS.warm });
  const won = matchesWon(winter);
  write(pen, `${won} OF ${MATCHES_IN_A_WINTER} WON`, PICTURE.width / 2, BILLS_Y + 126, { size: 110, weight: 900, align: 'center', color: won >= 7 ? COLORS.good : COLORS.warm });
  write(pen, words, PICTURE.width / 2, BILLS_Y + 192, { size: 36, align: 'center' });
  const [points, chips] = [winter.results.reduce((sum, each) => sum + each.you, 0), winter.stones.reduce((sum, each) => sum + each.chips, 0)];
  write(pen, `${points} points scored. ${chips} chips still in the eight.`, PICTURE.width / 2, BILLS_Y + 246, { size: 28, align: 'center', color: COLORS.quiet });
}

const metres = (value) => `${value.toFixed(1)} m`;

/** Each slide is only worked out once, not on every frame. */
function remember(work) {
  const known = new Map();
  return (...given) => {
    const key = given.join(' ');
    if (!known.has(key)) known.set(key, work(...given));
    return known.get(key);
  };
}
