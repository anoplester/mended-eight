// The layer between matches: prices, purse, what carries over, regrinding, saving, and never a dead end.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AT_THE_DOOR, FLOOD_THE_ICE, REGRIND_ONE_STONE, REST_THE_SWEEPERS, TIN_HOLDS, crowdPays, earnings, payForPlan, priceOf, putInTheTin } from '../game/src/club/purse-never-pays-for-everything.js';
import { LEAST_LEGS, LIGHTEST_STONE, REGRIND_TAKES_KG, WORST_ICE, bookMatch, chipBite, howItEnded, isSoundWinter, isWinterOver, nextMatch, payBills, releaseStrays, startWinter } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { chipsCost, fullSweepAdds, waysOfADraw } from '../game/src/club/what-an-unpaid-bill-costs.js';
import { keepWinter, keptWinter } from '../game/src/club/winter-is-kept-in-this-browser.js';
import { shotsWorthTrying } from '../game/src/rivals/shots-worth-trying.js';
import { slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { startMatch, startNextEnd, throwStone } from '../game/src/match/five-of-eight-stones-each-end.js';
import { CARELESS_HAND, previewPath, thrownSpeed, weightForSpeed } from '../game/src/shots/drag-sets-line-and-weight.js';

const played = (winter, score, chips = winter.stones.map((stone) => stone.chips)) => bookMatch(winter, { score, sets: [chips.map((each) => ({ chips: each })), []] }, []);
const worn = () => played(startWinter(1), [3, 2], [2, 0, 1, 0, 0, 4, 0, 0]);
const drawer = () => {
  const kept = new Map();
  return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
};

test('the tin can never pay all three bills, and always one regrind', () => {
  assert.ok(TIN_HOLDS < REGRIND_ONE_STONE + FLOOD_THE_ICE + REST_THE_SWEEPERS);
  assert.equal(putInTheTin(TIN_HOLDS, 500), TIN_HOLDS);
  assert.ok(AT_THE_DOOR >= REGRIND_ONE_STONE);
  assert.ok(earnings({ won: false, points: 0, plans: [], iceWear: WORST_ICE }).total >= REGRIND_ONE_STONE);
  assert.equal(priceOf({ regrind: [1, 2], flood: true, rest: true }), 2 * REGRIND_ONE_STONE + FLOOD_THE_ICE + REST_THE_SWEEPERS);
});

test('a win, points and plans all pay, and harder plans pay more', () => {
  for (let wear = 0; wear < WORST_ICE; wear += 1) assert.ok(crowdPays(wear) > crowdPays(wear + 1), 'better ice, bigger crowd');
  const plain = earnings({ won: false, points: 2, plans: [], iceWear: 0 }).total;
  assert.ok(earnings({ won: true, points: 2, plans: [], iceWear: 0 }).total > plain);
  assert.ok(earnings({ won: false, points: 3, plans: [], iceWear: 0 }).total > plain);
  assert.ok(earnings({ won: false, points: 2, plans: [{ plan: 'STEAL', hasHammer: false, made: true }], iceWear: 0 }).total > plain);
  assert.equal(earnings({ won: false, points: 2, plans: [{ plan: 'STEAL', hasHammer: false, made: false }], iceWear: 0 }).total, plain);
  assert.ok(payForPlan('STEAL', false) > payForPlan('SCORE TWO', true));
  assert.ok(payForPlan('SCORE TWO', false) > payForPlan('STEAL', false));
});

test('chips, tired sweepers and worn ice reach the next match when nothing is paid', () => {
  const winter = payBills(worn(), {});
  const next = nextMatch(winter);
  assert.deepEqual(next.chips[0], [2, 0, 1, 0, 0, 4, 0, 0]);
  assert.ok(next.legs[0] < 1);
  assert.equal(next.chipBite, chipBite(1));
  assert.ok(next.chipBite > 1);
  const match = startMatch(SHEET, next);
  assert.equal(match.sweeperEnergy[0], winter.legs);
  match.ends.push({ endNumber: 1, hammer: 0, team: null, points: 0 });
  startNextEnd(match);
  assert.ok(match.sweeperEnergy[0] <= winter.legs);
  assert.equal(match.ice.chipBite, next.chipBite);
});

test('each bill fixes its own trouble and no other', () => {
  const before = { ...worn(), purse: TIN_HOLDS };
  const flooded = payBills(before, { flood: true });
  assert.deepEqual([flooded.iceWear, flooded.legs, flooded.stones], [0, before.legs, before.stones]);
  const rested = payBills(before, { rest: true });
  assert.deepEqual([rested.iceWear, rested.legs, rested.stones], [before.iceWear, 1, before.stones]);
  const ground = payBills(before, { regrind: [6] });
  assert.deepEqual([ground.iceWear, ground.legs, ground.purse], [before.iceWear, before.legs, TIN_HOLDS - REGRIND_ONE_STONE]);
  assert.deepEqual(ground.stones[5], { number: 6, chips: 0, mass: before.stones[5].mass - REGRIND_TAKES_KG });
  assert.deepEqual(ground.stones[0], before.stones[0]);
});

test('bills cannot be paid twice or with money that is not there', () => {
  const winter = { ...worn(), purse: 12 };
  assert.throws(() => payBills(winter, { flood: true }), /tin holds 12/);
  assert.throws(() => payBills(payBills(winter, { regrind: [1] }), {}), /no bills/);
});

test('a reground stone stays lighter for good, with a limit', () => {
  let winter = worn();
  for (let i = 0; i < 20; i += 1) winter = { ...payBills({ ...winter, purse: TIN_HOLDS, billsWait: true }, { regrind: [6] }) };
  assert.equal(winter.stones[5].mass, LIGHTEST_STONE);
  const match = startMatch(SHEET, nextMatch(winter));
  assert.equal(match.sets[0][5].mass, LIGHTEST_STONE);
});

test('worn ice makes chips bite harder and leaves a fresh stone alone', () => {
  const restsAt = (chips, chipBite) => previewPath(startMatch(SHEET, { chipBite }).ice, { chips, ...weightForSpeed(2.1), speed: 2.1, angle: 0, turn: 1 }).at(-1);
  const worst = chipBite(WORST_ICE);
  assert.ok(restsAt(3, worst).x < restsAt(3, 1).x);
  assert.deepEqual(restsAt(0, worst), restsAt(0, 1));
});

test('losing every match and paying nothing still reaches the end of the winter', () => {
  let winter = startWinter(3);
  while (!isWinterOver(winter)) {
    winter = played(winter, [0, 8], Array(8).fill(6));
    assert.ok(winter.legs >= LEAST_LEGS && winter.iceWear <= WORST_ICE);
    if (winter.billsWait) {
      assert.ok(winter.purse >= REGRIND_ONE_STONE);
      winter = payBills(winter, { regrind: [1] });
    }
    assert.ok(isSoundWinter(winter));
  }
  assert.equal(winter.results.length, 12);
  assert.equal(howItEnded(winter).title, 'A HARD WINTER');
});

test('a winter comes back from the browser as it was, and rubbish does not', () => {
  const storage = drawer();
  assert.equal(keptWinter(storage), null);
  const winter = payBills(worn(), { regrind: [6] });
  keepWinter(winter, storage);
  assert.deepEqual(keptWinter(storage), winter);
  for (const rubbish of ['{', '{}', JSON.stringify({ ...winter, purse: 9999 }), JSON.stringify({ ...winter, stones: [] })]) {
    storage.setItem('the-mended-eight.winter.1', rubbish);
    assert.equal(keptWinter(storage), null);
  }
  const closed = { getItem() { throw new Error('closed'); }, setItem() { throw new Error('closed'); } };
  assert.doesNotThrow(() => keepWinter(winter, closed));
  assert.equal(keptWinter(closed), null);
});

test('what the bills say comes true: skipping one always costs something, and more each match', () => {
  for (const legs of [0.8, 0.6, 0.4]) assert.ok(fullSweepAdds(legs) < fullSweepAdds(legs + 0.2) - 0.05, `legs at ${legs}`);
  for (let wear = 1; wear <= WORST_ICE; wear += 1) {
    const [now, before] = [chipsCost(2, wear), chipsCost(2, wear - 1)];
    assert.ok(now.short > before.short + 0.05 && now.curl > before.curl + 0.02, `ice worn ${wear}`);
  }
  for (let chips = 1; chips <= 6; chips += 1) assert.ok(chipsCost(chips, 0).short > chipsCost(chips - 1, 0).short);
});

test('tired arms make a careless release stray further, and leave a steady one alone', () => {
  const draw = weightForSpeed(2.1);
  const strays = (hand, legs) => Math.abs(thrownSpeed(draw, hand, 0, releaseStrays(legs)) - draw.speed);
  assert.ok(strays(CARELESS_HAND / 2, 0.4) > 1.4 * strays(CARELESS_HAND / 2, 1));
  assert.equal(strays(0, 0.1), 0);
  const worst = thrownSpeed(draw, -CARELESS_HAND, 1, releaseStrays(LEAST_LEGS));
  assert.ok(worst >= draw.zone.slowest && worst <= draw.zone.fastest);
  const rested = nextMatch(startWinter(1));
  const tired = nextMatch(payBills(worn(), {}));
  assert.ok(rested.shaky[0] === 1 && tired.shaky[0] > 1.05);
});

function drawnToTheButton(chips, wear, isSwept = false) {
  const match = startMatch(SHEET, { hammer: 1, chips: [Array(8).fill(chips), Array(8).fill(0)], chipBite: chipBite(wear) });
  const [idea] = shotsWorthTrying([], SHEET, 0, 1, [{ number: 1, chips, mass: 19 }], match.ice.chipBite);
  const stone = throwStone(match, 1, { speed: idea.weight.speed, angle: idea.angle, turn: idea.turn });
  slideUntilRest(match.ice, () => isSwept);
  return stone;
}

test('a skip aims true with a damaged stone, on good ice and worn', () => {
  for (const [chips, wear] of [[0, 0], [0, WORST_ICE], [1, 0], [1, WORST_ICE], [2, 0], [2, WORST_ICE], [3, 0]]) {
    const { x, y } = drawnToTheButton(chips, wear);
    assert.ok(Math.hypot(x, y) < 0.15, `${chips} chips, ice worn ${wear}: ${x.toFixed(2)}, ${y.toFixed(2)}`);
  }
});

test('a wreck of a stone cannot reach the button at draw weight without the brooms', () => {
  const alone = drawnToTheButton(4, WORST_ICE).x;
  assert.ok(alone < -1);
  assert.ok(drawnToTheButton(4, WORST_ICE, true).x > alone + 1.5);
});

test('the regrind drawn on its bill is real: smooth it stops on the button, chipped it curls more and stops short', () => {
  for (const [chips, wear] of [[1, 0], [3, 2], [5, 1]]) {
    const { now, reground } = waysOfADraw({ chips, mass: 19 }, wear);
    const [left, fixed] = [now.at(-1), reground.at(-1)];
    assert.ok(Math.hypot(fixed.x, fixed.y) < 0.1, `${fixed.x} ${fixed.y}`);
    assert.ok(left.x < fixed.x && left.y > fixed.y);
  }
});
