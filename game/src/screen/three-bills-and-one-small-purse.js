// Between matches, on one board: the eight stones with their damage, the three bills with what happens if
// each is skipped, the purse, and the whole winter with the next club to climb the stairs.
import { AT_THE_DOOR, FLOOD_THE_ICE, REGRIND_ONE_STONE, REST_THE_SWEEPERS, TIN_HOLDS, crowdPays, priceOf } from '../club/purse-never-pays-for-everything.js';
import { LIGHTEST_STONE, WORST_ICE, MATCHES_IN_A_WINTER, REGRIND_TAKES_KG, clubFor, howItEnded, isWinterOver, matchesWon, releaseStrays } from '../club/twelve-matches-with-the-same-eight-stones.js';
import { chipsCost, fullSweepAdds } from '../club/what-an-unpaid-bill-costs.js';
import { COLORS, PICTURE, RIVAL_TEXT, percent, sign, write, writeWrapped } from './where-things-go-on-screen.js';
import { drawRooftop } from './rooftop-rink-at-dusk.js';
import { drawStone } from './stones-show-their-number-and-chips.js';

const SHELF = { x: 14, y: 108, width: 1252, height: 212 };
const BILLS_Y = 336;
const BILL = { width: 304, height: 304 };
const TIN = { x: 958, y: BILLS_Y, width: 308, height: BILL.height };
const WINTER = { x: 14, y: 656, width: 1252, height: 136 };
const PAPER = '#fbf1dc';
const PAPER_INK = '#2a2036';
const GREEN = '#1d7a4a';
const RED = '#b3261a';

export const stoneSpot = (number) => ({ x: 92 + (number - 1) * 156.5, y: SHELF.y + 78, radius: 58 });
export const billButton = (i) => ({ x: 14 + i * (BILL.width + 10), y: BILLS_Y, ...BILL });
export const playButton = { x: 1012, y: 706, width: 240, height: 72 };
export const newWinterButton = { x: 1106, y: 666, width: 146, height: 30 };

const cost = remember((chips, wear) => chipsCost(chips, wear));
const sweepAdds = remember((legs) => fullSweepAdds(legs));

/** The three bills as they stand: price, what paying does, what skipping does. */
export function billsFor(winter, choice) {
  const worst = winter.stones.filter((stone) => !choice.regrind.includes(stone.number)).reduce((a, b) => (b.chips > a.chips ? b : a), { chips: 0, number: 0 });
  const chosen = choice.regrind.length;
  const nextWear = choice.flood ? 0 : winter.iceWear;
  const anyChips = Math.max(2, worst.chips);
  const [good, now, later] = [0, winter.iceWear, Math.min(WORST_ICE, winter.iceWear + 1)].map((wear) => cost(anyChips, wear));
  return [
    {
      name: 'REGRIND', price: REGRIND_ONE_STONE * Math.max(1, chosen), each: chosen === 0 ? 'EACH' : '', isPaid: chosen > 0, isNeeded: winter.stones.some((stone) => stone.chips > 0),
      fixes: chosen > 0 ? `Stone${chosen > 1 ? 's' : ''} ${choice.regrind.join(', ')}: chips gone, ${REGRIND_TAKES_KG} kg lighter for good.` : 'Pick stones above. Chips go, and 0.9 kg of granite with them.',
      skipped: worst.chips > 0 ? `Stone ${worst.number} keeps ${worst.chips} chip${worst.chips > 1 ? 's' : ''}: stops ${metres(cost(worst.chips, nextWear).short)} short.` : 'No chips left to grind.',
    },
    {
      name: 'FLOOD THE ICE', price: FLOOD_THE_ICE, isPaid: choice.flood, isNeeded: winter.iceWear > 0,
      fixes: `Smooth ice draws a crowd: the door pays ${AT_THE_DOOR + crowdPays(0)}.`,
      skipped: `Door pays only ${AT_THE_DOOR + crowdPays(winter.iceWear)}. With ${anyChips} chips you stop ${metres(now.short - good.short)} shorter${later === now ? '' : `, next time ${metres(later.short - good.short)}`}.`,
    },
    {
      name: 'REST SWEEPERS', price: REST_THE_SWEEPERS, isPaid: choice.rest, isNeeded: winter.legs < 1,
      fixes: `Full strength: a sweep adds ${metres(sweepAdds(1))} and arms are steady.`,
      skipped: `They start at ${percent(winter.legs)}: a sweep adds ${metres(sweepAdds(winter.legs))}, and a careless release strays ${Math.round(100 * (releaseStrays(winter.legs) - 1))}% further.`,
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
  sign(pen, { x: 14, y: 10, width: 1252, height: 88 }, { frame: COLORS.warm });
  let size = 70;
  pen.font = `900 ${size}px "Segoe UI", system-ui, sans-serif`;
  size = Math.min(size, (size * 1200) / pen.measureText(words).width);
  write(pen, words, PICTURE.width / 2, 55 + size * 0.36, { size, weight: 900, align: 'center', color: COLORS.warm });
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
      pen.arc(x, y, radius + 9, 0, 7);
      pen.stroke();
    }
    drawStone(pen, x, y, radius, { ...stone, team: 0 });
    const words = isChosen ? 'REGRIND' : stone.chips === 0 ? 'SOUND' : `${stone.chips} CHIP${stone.chips > 1 ? 'S' : ''}`;
    write(pen, words, x, SHELF.y + 172, { size: 27, weight: 900, align: 'center', color: isChosen || stone.chips === 0 ? COLORS.good : COLORS.bad });
    const mass = isChosen ? Math.max(LIGHTEST_STONE, stone.mass - REGRIND_TAKES_KG) : stone.mass;
    write(pen, `${mass.toFixed(1)} kg`, x, SHELF.y + 199, { size: 21, align: 'center', color: isChosen ? COLORS.warm : COLORS.quiet });
  }
}

/** A paper bill nailed to the board, stamped PAID or UNPAID. */
function drawBill(pen, bill, box, moneyLeft) {
  sign(pen, box, { slate: PAPER, frame: bill.isPaid ? COLORS.good : COLORS.panelEdge });
  const x = box.x + 18;
  write(pen, bill.name, x, box.y + 44, { size: 29, weight: 900, color: PAPER_INK });
  write(pen, String(bill.price), x, box.y + 104, { size: 62, weight: 900, color: PAPER_INK });
  if (bill.each) write(pen, bill.each, x + 78, box.y + 102, { size: 19, weight: 800, color: '#6b5d72' });
  const lacks = bill.isPaid ? 0 : bill.price - moneyLeft;
  const stamp = bill.isPaid ? 'PAID' : !bill.isNeeded ? 'NOT DUE' : lacks > 0 ? `${lacks} SHORT` : 'UNPAID';
  drawStamp(pen, stamp, box.x + box.width - 74, box.y + 84, bill.isPaid ? GREEN : bill.isNeeded ? RED : '#7c7088');
  const y = writeWrapped(pen, bill.fixes, x, box.y + 140, box.width - 34, { size: 20, line: 25, color: GREEN, weight: 700 });
  if (bill.isPaid && bill.name !== 'REGRIND') return;
  write(pen, 'IF SKIPPED', x, Math.max(y + 8, box.y + 216), { size: 18, weight: 900, color: RED });
  writeWrapped(pen, bill.skipped, x, Math.max(y + 32, box.y + 240), box.width - 34, { size: 20, line: 25, color: PAPER_INK, weight: 700 });
}

function drawStamp(pen, words, x, y, color) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(-0.13);
  pen.strokeStyle = color;
  pen.lineWidth = 4;
  pen.strokeRect(-62, -21, 124, 40);
  write(pen, words, 0, 9, { size: 25, weight: 900, align: 'center', color });
  pen.restore();
}

function drawTin(pen, winter, choice) {
  sign(pen, TIN, { frame: COLORS.warm });
  const { x } = TIN;
  const left = winter.purse - priceOf(choice);
  write(pen, 'PURSE', x + 20, TIN.y + 44, { size: 29, weight: 900 });
  write(pen, `HOLDS ${TIN_HOLDS} AT MOST`, x + TIN.width - 18, TIN.y + 42, { size: 16, align: 'right', color: COLORS.quiet });
  write(pen, String(left), x + 20, TIN.y + 126, { size: 88, weight: 900, color: COLORS.warm });
  if (left !== winter.purse) write(pen, `of ${winter.purse}`, x + 136, TIN.y + 124, { size: 28, color: COLORS.quiet });
  const { earned } = winter.results.at(-1);
  write(pen, 'LAST MATCH PAID', x + 20, TIN.y + 164, { size: 18, weight: 800, color: COLORS.quiet });
  [['At the door', earned.door], ['Win', earned.win], ['Points', earned.points], ['Plans made', earned.plans]].forEach(([name, amount], i) => {
    write(pen, name, x + 20, TIN.y + 194 + i * 30, { size: 23, color: amount > 0 ? COLORS.text : '#7d7390' });
    write(pen, `+${amount}`, x + TIN.width - 20, TIN.y + 194 + i * 30, { size: 25, weight: 900, align: 'right', color: amount > 0 ? COLORS.good : '#7d7390' });
  });
}

function drawWinter(pen, winter, asksAgain) {
  sign(pen, WINTER);
  const won = matchesWon(winter);
  write(pen, 'THE WINTER', 32, 690, { size: 23, weight: 900, color: COLORS.warm });
  write(pen, `${won} WON, ${winter.played - won} LOST`, 188, 690, { size: 21, color: COLORS.quiet });
  for (let i = 0; i < MATCHES_IN_A_WINTER; i += 1) {
    const x = 32 + i * 51;
    const result = winter.results[i];
    pen.fillStyle = result ? (result.won ? '#2f8f5b' : '#a83c33') : i === winter.played ? COLORS.warm : '#3a3350';
    pen.beginPath();
    pen.roundRect(x, 704, 46, 74, 5);
    pen.fill();
    write(pen, result ? (result.won ? 'W' : 'L') : String(i + 1), x + 23, 737, { size: 29, weight: 900, align: 'center', color: i === winter.played ? COLORS.ink : result ? '#ffffff' : '#9d92b5' });
    if (result) write(pen, `${result.you}-${result.them}`, x + 23, 766, { size: 19, weight: 800, align: 'center' });
    else if (i === winter.played) write(pen, 'NEXT', x + 23, 765, { size: 15, weight: 900, align: 'center', color: COLORS.ink });
  }
  if (!isWinterOver(winter)) {
    const club = clubFor(winter.played);
    write(pen, 'NEXT RIVAL', 664, 690, { size: 18, weight: 800, color: COLORS.quiet });
    write(pen, club.name.toUpperCase(), 664, 728, { size: 34, weight: 900, color: RIVAL_TEXT });
    writeWrapped(pen, club.line, 664, 754, 330, { size: 20, line: 24 });
  }
  button(pen, newWinterButton, asksAgain ? 'SURE?' : 'NEW WINTER', { size: 17, slate: '#3a3350', color: asksAgain ? COLORS.bad : COLORS.quiet });
  button(pen, playButton, isWinterOver(winter) ? 'PLAY AGAIN' : `MATCH ${winter.played + 1}`, { size: 33, slate: COLORS.warm, color: COLORS.ink });
}

function button(pen, box, words, { size, slate, color }) {
  sign(pen, box, { slate, frame: '#ffffff33', snow: false });
  write(pen, words, box.x + box.width / 2, box.y + box.height / 2 + size * 0.36, { size, weight: 900, align: 'center', color });
}

function drawEnding(pen, winter, { words }) {
  sign(pen, { x: 14, y: BILLS_Y, width: 1252, height: BILL.height }, { frame: COLORS.warm });
  const won = matchesWon(winter);
  write(pen, `${won} OF ${MATCHES_IN_A_WINTER} WON`, PICTURE.width / 2, BILLS_Y + 120, { size: 104, weight: 900, align: 'center', color: won >= 7 ? COLORS.good : COLORS.warm });
  write(pen, words, PICTURE.width / 2, BILLS_Y + 180, { size: 32, align: 'center' });
  const [points, chips, light] = [winter.results.reduce((sum, each) => sum + each.you, 0), winter.stones.reduce((sum, each) => sum + each.chips, 0), winter.stones.reduce((a, b) => (b.mass < a.mass ? b : a))];
  write(pen, `${points} points scored. ${chips} chips still in the eight. Lightest: stone ${light.number}, ${light.mass.toFixed(1)} kg.`, PICTURE.width / 2, BILLS_Y + 240, { size: 26, align: 'center', color: COLORS.quiet });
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
