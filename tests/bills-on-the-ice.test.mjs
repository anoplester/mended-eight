// Between matches the ice must tell the truth: every line ends where that stone's draw would, a mark changes just what
// it pays for, and every choice there ever was is still there at the same price.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { priceOf } from '../game/src/club/purse-never-pays-for-everything.js';
import { chipBite, payBills, startWinter } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { ICE_DRAG, createIce, createStone, releaseStone, slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { FRESH_ENERGY } from '../game/src/sweeping/sweeping-bends-the-line.js';
import { LABEL, asPaidFor, drawEightDraws, drawOfStone, stoneSpot, stonesThatStandOut } from '../game/src/screen/eight-draws-on-the-ice.js';
import { EFFECT, billButton, newWinterButton, playButton, signsFor } from '../game/src/screen/three-bills-and-one-small-purse.js';
import { mark, stoneAt } from '../game/src/screen/pick-which-bills-to-pay.js';
import { HOUSE, PICTURE, inHouse } from '../game/src/screen/where-things-go-on-screen.js';

const pageWith = (more = {}) => ({
  winter: { ...startWinter(1), played: 3, purse: 64, legs: 0.4, iceWear: 2, billsWait: true, stones: startWinter(1).stones.map((stone, i) => ({ ...stone, chips: i % 5 })), ...more },
  choice: { regrind: [], flood: false, rest: false }, clock: 5, changedAt: {}, pointedAt: null,
});

/** Where a stone aimed so that a smooth one stops on the button really ends, thrown here by the physics alone. */
function reallyEnds(chips, wear) {
  const open = { ...SHEET, backLine: 99, halfWidth: 99, farHogLine: -99 };
  const slide = (count, angle) => {
    const ice = createIce(open, [], FRESH_ENERGY, chipBite(wear));
    const stone = releaseStone(ice, createStone({ chips: count }), { speed: Math.sqrt(2 * ICE_DRAG * -SHEET.releaseLine), angle, turn: 1 });
    slideUntilRest(ice);
    return stone;
  };
  const straight = slide(0, 0);
  const stone = slide(chips, -Math.atan2(straight.y, straight.x - SHEET.releaseLine));
  return Math.hypot(stone.x, stone.y);
}

test('a smooth stone comes to the button, and a chipped one stops as far short as the physics says', () => {
  for (const wear of [0, 2]) for (const chips of [0, 1, 3, 4]) for (const number of [1, 4, 5, 8]) {
    const { path, short } = drawOfStone({ number, chips, mass: 19 }, wear);
    assert.ok(Math.abs(short - reallyEnds(chips, wear)) < 1e-9);
    assert.ok(Math.abs(Math.hypot(path.at(-1).x, path.at(-1).y) - short) < 1e-9, 'turning the line keeps its length');
    if (chips === 0) assert.ok(short < 0.1);
    // It sets out from the middle of its own stone.
    const [x, y] = inHouse(path[0].x, path[0].y);
    assert.ok(Math.hypot(x - stoneSpot(number).x, y - stoneSpot(number).y) < stoneSpot(number).radius, `stone ${number}`);
  }
});

test('more chips always stop shorter, and a stone too broken to get there has no line but still its metres', () => {
  for (const wear of [0, 1, 2, 3]) {
    const shorts = [0, 1, 2, 3, 4, 5, 6].map((chips) => drawOfStone({ number: 2, chips, mass: 19 }, wear).short);
    for (let i = 1; i < shorts.length; i += 1) assert.ok(shorts[i] > shorts[i - 1]);
  }
  const wreck = drawOfStone({ number: 2, chips: 6, mass: 19 }, 3);
  assert.ok(wreck.path === null && wreck.short > 7);
});

test('a mark on a stone sends its line home and costs ten, and a second one undoes it', () => {
  const page = pageWith();
  mark(page, 5);
  assert.deepEqual(page.choice.regrind, [5]);
  assert.equal(priceOf(page.choice), 10);
  assert.equal(page.changedAt[5], 5);
  assert.ok(drawOfStone(asPaidFor(page.winter.stones[4], page.choice), 2).short < 0.1);
  mark(page, 5);
  assert.deepEqual([page.choice.regrind, priceOf(page.choice)], [[], 0]);
  assert.equal(asPaidFor(page.winter.stones[4], page.choice).chips, 4);
  // A sound stone cannot be marked, and six regrinds are all the purse can pay.
  for (const number of [1, 2, 3, 4, 5, 7, 8]) mark(page, number);
  assert.deepEqual(page.choice.regrind, [2, 3, 4, 5, 7, 8]);
});

test('every choice is there at its old price, and the signs say what paying really changes', () => {
  const page = pageWith();
  const [flood, rest] = signsFor(page.winter, page.choice);
  assert.deepEqual([flood.price, rest.price], [25, 30]);
  assert.equal(flood.gives, 'crowd +9');
  mark(page, 'flood');
  mark(page, 'rest');
  assert.equal(priceOf(page.choice), 55);
  // Nine are left: not enough for a regrind.
  mark(page, 5);
  assert.deepEqual(page.choice, { regrind: [], flood: true, rest: true });
  const paid = payBills(page.winter, page.choice);
  assert.deepEqual([paid.purse, paid.legs, paid.iceWear], [9, 1, 0]);
  assert.ok(!signsFor(startWinter(1), page.choice).some(({ isNeeded }) => isNeeded));
});

test('the stone that stands out is the one marked or pointed at, or else the one that needs it most', () => {
  const page = pageWith();
  assert.deepEqual(stonesThatStandOut(page), [5]);
  assert.deepEqual(stonesThatStandOut({ ...page, pointedAt: 3 }), [3]);
  assert.deepEqual(stonesThatStandOut({ ...page, pointedAt: 3, choice: { ...page.choice, regrind: [2] } }), [2, 3]);
  assert.deepEqual(stonesThatStandOut({ ...page, winter: startWinter(1) }), []);
});

test('no two things to press lie over one another, all are in the picture, and the rink keeps more than half of it', () => {
  const stones = Array.from({ length: 8 }, (_, i) => stoneSpot(i + 1));
  for (const [i, a] of stones.entries()) {
    assert.equal(stoneAt(a.x, a.y), i + 1);
    assert.ok(a.x - a.radius > 0 && a.y - a.radius > HOUSE.y && a.y + a.radius < HOUSE.y + HOUSE.height);
    for (const b of stones.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.radius + b.radius + 6);
  }
  assert.equal(stoneAt(700, 400), null);
  const boxes = [billButton(0), billButton(1), playButton, newWinterButton];
  for (const [i, a] of boxes.entries()) {
    assert.ok((a.y > HOUSE.y + HOUSE.height || a.y + a.height < HOUSE.y) && a.y + a.height <= PICTURE.height && a.x + a.width <= PICTURE.width);
    for (const b of boxes.slice(i + 1)) assert.ok(a.x + a.width < b.x || b.x + b.width < a.x || a.y + a.height < b.y || b.y + b.height < a.y);
  }
  assert.ok((HOUSE.width * HOUSE.height) / (PICTURE.width * PICTURE.height) >= 0.56);
});

test('what a bill does and how far a stone stops short are the largest words of the bills', () => {
  // On good-14 they were 29 and 40.
  assert.ok(EFFECT >= 36 && LABEL >= 52);
  const said = [];
  const pen = new Proxy({ measureText: (words) => ({ width: 30 * String(words).length }), fillText: (words, x) => said.push([String(words), x]) }, { get: (it, key) => it[key] ?? (() => {}), set: (it, key, value) => ((it[key] = value), true) });
  // Only the label: the stones themselves need a canvas to be painted on.
  const page = pageWith();
  try {
    globalThis.OffscreenCanvas = class { getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }); } };
    drawEightDraws(new Proxy(pen, { get: (it, key) => (/Gradient/.test(String(key)) ? () => ({ addColorStop() {} }) : it[key]) }), page);
  } finally {
    delete globalThis.OffscreenCanvas;
  }
  const [words, x] = said.find(([each]) => each.endsWith('m short'));
  // Clear of the stones at the near end.
  assert.ok(x - 15 * words.length > stoneSpot(1).x + stoneSpot(1).radius, `${x}`);
});
