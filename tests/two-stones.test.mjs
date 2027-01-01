// Choosing between two of your stones: what the page shows of each must be what that stone really does, and nothing old may stay.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { nextBeside, stoneBeside, whichIsBetter } from '../game/src/stones/choose-which-of-two-stones-to-throw.js';
import { copyIce, createStone, releaseStone, slideOneStep } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { layPieces, piecesFrom } from '../game/src/stones/loose-chips-bend-the-next-stone.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { angleToTee, pullForWeight, weightForSpeed, weightFromPull } from '../game/src/shots/drag-sets-line-and-weight.js';
import { callPlan, choose, letGo, passTime, pickStone, setAim, startPlaying, swapTheTwo, weighBeside } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { QUESTIONS, besideTheHeld, howItEnds, throwOnce, twoStonesOneAim } from '../game/src/turns/two-stones-one-aim.js';
import { isOnTheOtherRing, ringOf, sayChance } from '../game/src/screen/two-paths-with-numbered-rings.js';
import { DRAWN_RADIUS, placeStones } from '../game/src/screen/bigger-stones-that-touch-truly.js';
import { inHouse } from '../game/src/screen/where-things-go-on-screen.js';
import { endsOfMatch, nextMatch, payBills } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { keepWinter, keptWinter } from '../game/src/club/winter-is-kept-in-this-browser.js';
import { autopilot, runOn } from './autopilot.mjs';

const MIXED = [0, 1, 2, 3, 0, 5, 1, 0];
const pullOf = (speed) => pullForWeight(weightForSpeed(speed));
const DRAW = { pull: pullOf(2.13), line: -1.1 };

/** Your go, as the page would have it, with these chips and a full sheet: stones of both sides and granite of an earlier hit. */
function yourGo({ chips = MIXED, masses = [[], []], isBare = false } = {}) {
  const game = startPlaying({ hammer: 1, chips: [chips, Array(8).fill(0)], masses, luck: luckFromSeed(5) });
  callPlan(game, 'STEAL');
  if (!isBare) {
    game.match.ice.stones = [[1, 0.5, -0.5], [0, -3.2, 0.6], [1, -0.9, 0.7]].map(([team, x, y], i) => createStone({ team, x, y, number: 6 + i % 2 }));
    game.match.sets[0][6].thrown = true;
    layPieces(game.match.ice, piecesFrom({ x: -2.6, y: -0.3, speed: 1.8, heading: { x: 1, y: 0 } }, SHEET));
  }
  return game;
}
/** Let the page work until both chances are there. */
function workItOut(game) {
  for (let i = 0; i < 9 && [twoStonesOneAim(game).held, twoStonesOneAim(game).beside].some((each) => each?.chance === null); i += 1) passTime(game, 0.016, false, 1e9);
  return twoStonesOneAim(game);
}

test('the way shown for each stone is the way that very stone really slides, to where it stops or first touches another', () => {
  for (const aim of [DRAW, { pull: pullOf(2.02), line: 0.4 }, { pull: pullOf(2.6), line: -0.9 }, { pull: pullOf(3.1), line: 1.9 }]) {
    const game = yourGo();
    setAim(game, aim);
    const { held, beside } = twoStonesOneAim(game);
    for (const { number, path, ends } of [held, beside]) {
      const ice = copyIce(game.match.ice);
      const { chips, mass } = game.match.sets[0][number - 1];
      const stone = releaseStone(ice, createStone({ chips, mass }), { speed: weightFromPull(aim.pull).speed, angle: angleToTee(SHEET, aim.line), turn: game.turn });
      const way = [{ x: stone.x, y: stone.y }];
      while (slideOneStep(ice) && stone.inPlay && !stone.hasTouched) way.push({ x: stone.x, y: stone.y });
      way.push({ x: stone.x, y: stone.y });
      assert.deepEqual(path.at(-1), way.at(-1), `stone ${number}`);
      path.slice(0, -1).forEach((point, i) => assert.deepEqual(point, way[i * 12]));
      assert.equal(ends, stone.hasTouched ? 'touches' : stone.inPlay ? 'stops' : 'leaves');
    }
  }
});

test('let go without a slip, the held stone ends where its way ended', () => {
  const game = yourGo({ isBare: true });
  game.luck = () => 0.5;
  setAim(game, DRAW);
  const end = twoStonesOneAim(game).held.path.at(-1);
  letGo(game, 0);
  const { stone } = game.slide;
  while (game.phase === 'slide') passTime(game, 0.1);
  assert.ok(Math.hypot(stone.x - end.x, stone.y - end.y) < 1e-9);
});

test('the same match and the same aim give the same two chances, and the luck of the match is not touched', () => {
  const ask = () => {
    const game = yourGo();
    setAim(game, DRAW);
    weighBeside(game, 2);
    const { held, beside, better } = workItOut(game);
    return { told: [held, beside].map(({ number, chance }) => [number, chance]), better, luck: game.luck() };
  };
  const first = ask();
  assert.ok(first.told.every(([, chance]) => chance > 0.02 && chance < 0.98), JSON.stringify(first));
  assert.deepEqual(ask(), first);
  const untouched = yourGo();
  assert.equal(untouched.luck(), first.luck);
});

test('each chance shown agrees with 2,000 other throws, within its margin of error', () => {
  for (const aim of [DRAW, { pull: pullOf(1.98), line: -0.6 }]) {
    const game = yourGo();
    setAim(game, aim);
    const { held, beside, question } = workItOut(game);
    const weight = weightFromPull(aim.pull);
    assert.equal(question, weight.speed < 2 ? QUESTIONS.front : QUESTIONS.closest);
    for (const { number, chance } of [held, beside]) {
      const stone = game.match.sets[0][number - 1];
      let done = 0;
      for (let hand = 1; hand <= 2000; hand += 1) done += throwOnce(game.match, { weight, angle: angleToTee(SHEET, aim.line), turn: game.turn }, question, stone, 7e7 + hand);
      const truth = done / 2000;
      // Three standard errors of the two together: 1 honest pair in 370 would miss it.
      const margin = 3 * Math.sqrt(truth * (1 - truth) * (1 / 200 + 1 / 2000)) + 1e-9;
      assert.ok(Math.abs(chance - truth) <= margin, `stone ${number}: shown ${chance}, ${truth} in 2,000 throws, margin ${margin}`);
    }
  }
});

test('swapping changes stone, way and chance together, at once; a new aim or a new stone never shows an old chance', () => {
  const game = yourGo();
  setAim(game, DRAW);
  assert.ok([twoStonesOneAim(game).held, twoStonesOneAim(game).beside].every(({ chance }) => chance === null));
  const before = workItOut(game);
  const tell = ({ number, path, chance }) => ({ number, path, chance });
  swapTheTwo(game);
  const after = twoStonesOneAim(game);
  assert.equal(game.held, before.beside.number);
  assert.deepEqual([tell(after.held), tell(after.beside)], [tell(before.beside), tell(before.held)]);
  assert.equal(after.better, before.better);
  // The number key of the other stone is the same swap back.
  pickStone(game, before.held.number);
  assert.deepEqual(tell(twoStonesOneAim(game).beside), tell(before.beside));
  // Another stone beside: its way is there at once, its chance only once it is worked out, and the held one keeps its own.
  const third = [2, 3, 4].find((number) => ![before.held.number, before.beside.number].includes(number));
  weighBeside(game, third);
  const now = twoStonesOneAim(game);
  assert.deepEqual([now.beside.number, now.beside.chance, now.held.chance], [third, null, before.held.chance]);
  assert.ok(now.beside.path.length > 10);
  assert.ok(workItOut(game).beside.chance !== null);
  // The smallest change of aim wipes both, and going back does not bring old ones from before the change.
  for (const change of [{ line: DRAW.line + 0.01 }, { pull: DRAW.pull + 0.001 }]) {
    setAim(game, change);
    const { held, beside, better } = twoStonesOneAim(game);
    assert.deepEqual([held.chance, beside.chance, better], [null, null, null]);
    workItOut(game);
  }
  assert.match(sayChance({ number: 5, chance: null }, 0), /^5 · \.+$/);
  assert.equal(sayChance({ number: 5, chance: 0.64 }), '5 · 64%');
});

test('the work is done in short turns, so the page stays smooth, and not before the hand holds still', () => {
  const game = yourGo();
  let clock = 0;
  game.now = () => (clock += 0.5);
  setAim(game, DRAW);
  passTime(game, 0.016);
  assert.equal(game.weighed.thinker, null);
  let frames = 1;
  for (; workingStill(game) && frames < 1000; frames += 1) {
    const from = clock;
    passTime(game, 0.016);
    assert.ok(clock - from <= 11, `${clock - from} ms in one frame`);
  }
  assert.ok(frames > 5 && frames < 60, `${frames} frames`);
});
const workingStill = (game) => twoStonesOneAim(game).held.chance === null;

test('two stones that would do the same thing show one way and no comparison, unless a hit can tell their weights apart', () => {
  const fresh = yourGo({ chips: Array(8).fill(0) });
  setAim(fresh, DRAW);
  const { held, beside, better } = workItOut(fresh);
  assert.ok(held.path.length > 10 && held.chance !== null);
  assert.deepEqual([beside, better, besideTheHeld(fresh)], [null, null, null]);
  // Asked for, the same stone is marked on the rack, and still there is nothing to compare.
  weighBeside(fresh, 3);
  assert.deepEqual([twoStonesOneAim(fresh).beside, besideTheHeld(fresh)], [null, { number: 3, differs: false }]);
  const masses = [[19, 19, 15, 19, 19, 19, 19, 19], []];
  const lighter = yourGo({ chips: Array(8).fill(0), masses, isBare: true });
  setAim(lighter, DRAW);
  assert.equal(twoStonesOneAim(lighter).beside, null, 'weight alone never changes a slide');
  const hit = yourGo({ chips: Array(8).fill(0), masses });
  const target = hit.match.ice.stones[1];
  hit.match.ice.stones = [target];
  hit.match.ice.pieces = [];
  hit.match.ice.firstPieceAt = Infinity;
  for (let line = -2.2; line < 2.2 && twoStonesOneAim(hit).held.ends !== 'touches'; line += 0.05) setAim(hit, { pull: pullOf(2.9), line });
  assert.equal(twoStonesOneAim(hit).beside?.number, 3);
});

test('the other stone starts as the one whose chips differ most, and no thrown stone is ever held or weighed', () => {
  const set = MIXED.map((chips, i) => ({ number: i + 1, chips, mass: 19 }));
  assert.equal(stoneBeside(set, set[0]).number, 6);
  assert.equal(stoneBeside(set, set[5]).number, 1);
  assert.equal(stoneBeside(set, set[0], 4).number, 4, 'the one you asked for');
  assert.equal(stoneBeside(set.slice(0, 1), set[0]), null);
  assert.equal(nextBeside(set, 1, 8), 2, 'round the rack, past the held one');
  const game = startPlaying({ hammer: 1, chips: [MIXED, Array(8).fill(0)], luck: luckFromSeed(8) });
  const pilot = autopilot(8);
  let throws = 0;
  while (game.match.ends.length < 1) {
    if (game.phase === 'aim') {
      pilot.aim(game);
      const thrown = game.match.sets[0].filter((stone) => stone.thrown).map(({ number }) => number);
      for (const number of thrown) {
        const held = game.held;
        pickStone(game, number);
        weighBeside(game, number);
        assert.ok(game.held === held && game.beside !== number);
      }
      for (let i = 0; i < 9; i += 1) {
        weighBeside(game);
        if (i % 3 === 2) swapTheTwo(game);
        const beside = besideTheHeld(game)?.number ?? null;
        assert.ok(!thrown.includes(game.held) && !thrown.includes(beside) && beside !== game.held);
      }
      throws += 1;
      pilot.release(game);
      assert.equal(besideTheHeld(game), null, 'nothing to choose while a stone runs');
    } else pilot.act(game);
    runOn(game);
  }
  assert.equal(throws, 5);
});

test('two chances are called different only when the throws can tell them apart', () => {
  const won = (...hands) => Array.from({ length: 200 }, (_, i) => hands.some(([from, to]) => i >= from && i < to));
  assert.equal(whichIsBetter(won([0, 130]), won([0, 130])), 0);
  assert.equal(whichIsBetter(won([0, 105]), won([0, 100])), 0, 'five hands against none may still be luck');
  assert.equal(whichIsBetter(won([0, 106]), won([0, 100])), 1, 'six are not');
  assert.equal(whichIsBetter(won([0, 130]), won([0, 90])), 1);
  assert.equal(whichIsBetter(won([0, 90]), won([0, 130])), -1);
  assert.equal(whichIsBetter(won([0, 100]), won([90, 200])), 0, 'mostly other hands, hardly more of them');
});

test('the ring lies where the way ends, never over a stone, and a click on it swaps', () => {
  const game = yourGo();
  for (const pull of [0.2, 0.45, 0.55, 0.8, 0.95]) for (const line of [-1.6, -0.8, 0, 0.8]) {
    setAim(game, { pull, line });
    const two = twoStonesOneAim(game);
    const { stones } = game.match.ice;
    for (const each of [two.held, two.beside].filter(Boolean)) {
      const [ring, end] = [ringOf(each, stones), each.path.at(-1)];
      for (const stone of placeStones(stones)) if (each.ends === 'touches') assert.ok(Math.hypot(stone.x - ring.x, stone.y - ring.y) >= 2 * DRAWN_RADIUS - 1e-9);
      assert.ok(Math.hypot(ring.x - end.x, ring.y - end.y) < (each.ends === 'touches' ? 0.5 : 0.1));
      assert.equal(howItEnds(end, game.match.ice), each.ends);
    }
    if (!two.beside) continue;
    const ring = ringOf(two.beside, stones);
    if (ring.x > -6) assert.ok(isOnTheOtherRing(two, stones, ...inHouse(ring.x, ring.y)));
    assert.ok(!isOnTheOtherRing(two, stones, 400, 10));
  }
});

test('TAKE ONE or BLANK still comes before the last stone, with its own chances to win the match, and the two stones after it', () => {
  let asked = 0;
  for (let seed = 1; seed < 40 && asked === 0; seed += 1) {
    const game = startPlaying({ hammer: 0, chips: [MIXED, Array(8).fill(0)], luck: luckFromSeed(seed) });
    callPlan(game, 'SCORE TWO');
    game.match.nth = 10;
    game.match.ice.stones = [createStone({ team: 1, x: -3, y: 1, number: 1 })];
    Object.assign(game, { phase: 'weighing' });
    game.match.nth = 9;
    game.phase = 'look';
    game.wait = 0;
    game.last = { end: null };
    game.match.nth = 10;
    runOn(game);
    if (game.phase !== 'choice') continue;
    asked += 1;
    const wins = [game.choice.one.winsCountingMisses, game.choice.blank.winsCountingMisses];
    assert.equal(twoStonesOneAim(game), null);
    choose(game, 'one');
    assert.ok(workItOut(game).held.chance !== null);
    assert.deepEqual([game.choice.one.winsCountingMisses, game.choice.blank.winsCountingMisses], wins);
  }
  assert.equal(asked, 1);
});

test('a winter saved by good-15 loads, and its bills, purse and regrinding come out as good-15 had them', () => {
  const saves = JSON.parse(readFileSync(new URL('./winters-saved-by-good-15.json', import.meta.url)));
  assert.ok(saves.some(({ choice }) => choice.regrind.length > 0));
  for (const { atTheBills, choice, afterPaying } of saves) {
    const winter = keptWinter({ getItem: () => atTheBills });
    assert.deepEqual(winter, JSON.parse(atTheBills));
    const paid = payBills(winter, choice);
    let kept;
    keepWinter(paid, { setItem: (_, value) => (kept = value) });
    assert.equal(kept, afterPaying);
    const game = startPlaying({ ...nextMatch(paid), luck: luckFromSeed(1) });
    assert.equal(game.match.endsToPlay, endsOfMatch(paid.played));
    assert.deepEqual(game.match.sets[0].map(({ chips, mass }) => [chips, mass]), paid.stones.map(({ chips, mass }) => [chips, mass]));
  }
});
