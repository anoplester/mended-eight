// The match as played, without a page: phases, plans, the hammer choice and what the player is told.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { createStone } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { finishThinking } from '../game/src/rivals/rival-skip-draws-or-takes-out.js';
import { startMatch, startNextEnd, finishThrow, throwStone, stonesLeftToPick, teamUp } from '../game/src/match/four-ends-five-of-eight-stones.js';
import { slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { weighTakeOneOrBlank } from '../game/src/hammer/take-one-or-blank-for-the-hammer.js';
import { gradeEnd, isPlanMade, plansOnOffer } from '../game/src/plans/each-end-is-graded-against-your-plan.js';
import { callPlan, choose, goOn, isYourTurn, letGo, passTime, pickStone, setAim, startPlaying, whatAChipDoes, firstTouch } from '../game/src/turns/you-and-the-rival-take-turns.js';

/** Play on until it is the player's go again, or a card needs an answer. */
function runUntilAsked(game, sweeping = false) {
  for (let i = 0; i < 40000 && !['plan', 'aim', 'choice', 'end', 'result'].includes(game.phase); i += 1) passTime(game, 0.1, sweeping, 1000);
}

function playWhole(seed, hammer) {
  const game = startPlaying({ hammer, luck: luckFromSeed(seed) });
  const seen = new Set();
  for (let i = 0; i < 400 && game.phase !== 'result'; i += 1) {
    seen.add(game.phase);
    if (game.phase === 'plan') callPlan(game, plansOnOffer(game.match.hammer === 0)[i % 2]);
    else if (game.phase === 'choice') choose(game, 'blank');
    else if (game.phase === 'end') goOn(game);
    else if (game.phase === 'aim') {
      pickStone(game, stonesLeftToPick(game.match, 0).at(-1).number);
      setAim(game, { pull: 0.45 + (i % 5) * 0.1, line: -0.6 });
      letGo(game, 0);
    }
    runUntilAsked(game, i % 2 === 0);
  }
  return { game, seen };
}

test('a whole match plays through to a result, five stones a side in every end', () => {
  const { game, seen } = playWhole(5, 0);
  assert.equal(game.phase, 'result');
  assert.ok(seen.has('plan') && seen.has('aim') && seen.has('end'));
  assert.ok(game.match.ends.length >= 4);
  assert.notEqual(game.match.score[0], game.match.score[1]);
  assert.equal(game.grades.length, game.match.ends.length);
  for (const end of game.match.ends) for (const team of [0, 1]) {
    const thrown = end.throws.filter((each) => each.team === team);
    assert.equal(thrown.length, 5);
    assert.equal(new Set(thrown.map((each) => each.number)).size, 5, 'five different stones');
  }
  assert.match(game.decided, /^(End \d|Extra end): (your|rival) stone \d .+\.$/);
});

test('the same seed and the same throws play the same match', () => {
  assert.deepEqual(playWhole(8, 1).game.match.ends.map((end) => end.score), playWhole(8, 1).game.match.ends.map((end) => end.score));
});

test('a stone already thrown this end, or thrown out of turn, is refused', () => {
  const match = startMatch(SHEET, { hammer: 1 });
  throwStone(match, 3, { speed: 2.1, angle: 0, turn: 1 });
  assert.throws(() => throwStone(match, 4, { speed: 2.1, angle: 0, turn: 1 }), /cannot be thrown/);
  slideUntilRest(match.ice);
  finishThrow(match);
  match.nth = 3;
  assert.throws(() => throwStone(match, 3, { speed: 2.1, angle: 0, turn: 1 }), /cannot be thrown/);
});

test('the hammer passes after a score, stays after a steal and a blank, and a tie plays an extra end', () => {
  const finish = (setup, stones) => {
    const match = startMatch(SHEET, { hammer: 1 });
    Object.assign(match, { nth: 10, ...setup });
    match.ice.stones = stones.map(([team, x]) => createStone({ team, x, number: 1 }));
    throwStone(match, 2, { speed: 3.2, angle: 0.06, turn: 1 });
    slideUntilRest(match.ice);
    const { end } = finishThrow(match);
    if (!match.isOver) startNextEnd(match);
    return { match, end };
  };
  assert.equal(finish({}, [[1, 0]]).match.hammer, 0, 'the side that scored gives it up');
  assert.equal(finish({}, [[0, 0]]).match.hammer, 1, 'a steal leaves it');
  assert.equal(finish({}, []).match.hammer, 1, 'a blank leaves it');
  const tied = finish({ endNumber: 4, score: [2, 1] }, [[1, 0]]).match;
  assert.equal(tied.endNumber, 5);
  assert.equal(teamUp(tied), 1);
  assert.equal(finish({ endNumber: 4, score: [2, 2] }, [[1, 0]]).match.isOver, true);
});

test('plans are graded against the real score, and the cause is the throw that moved the end most', () => {
  assert.equal(isPlanMade('SCORE TWO', 0, { hammer: 0, points: 2 }), true);
  assert.equal(isPlanMade('SCORE TWO', 0, { hammer: 1, points: -2 }), true);
  assert.equal(isPlanMade('STEAL', 0, { hammer: 1, points: -1 }), true);
  assert.equal(isPlanMade('STEAL', 0, { hammer: 1, points: 1 }), false);
  assert.equal(isPlanMade('BLANK', 0, { hammer: 0, points: 0 }), true);
  assert.deepEqual(plansOnOffer(true), ['SCORE TWO', 'BLANK']);
  const throws = Array.from({ length: 10 }, (_, i) => ({ team: i % 2, number: i, nth: i + 1 }));
  const readings = [0.4, 0.4, 0.4, 0.9, 0.9, 0.9, 0.9, 0.9, 0.2, 0.1, 0];
  const graded = gradeEnd('BLANK', 0, { team: 1, points: 1, hammer: 0, throws }, readings);
  assert.equal(graded.made, false);
  assert.equal(graded.cause.nth, 8);
});

test('TAKE ONE or BLANK is offered on an open house, and not when only one can be done', () => {
  const ask = (stones, setup = {}) => {
    const match = startMatch(SHEET, { hammer: 0 });
    Object.assign(match, { nth: 10, endNumber: 2, ...setup });
    match.ice.stones = stones.map(([team, x, y], i) => createStone({ team, x, y, number: i + 1 }));
    return finishThinking(weighTakeOneOrBlank(match, luckFromSeed(3)));
  };
  const open = ask([[1, -3, 1]]);
  for (const option of [open.one, open.blank]) assert.ok(option.shotWorks > 0.25 && option.shotWorks <= 1 && option.winsAfter > 0 && option.winsAfter < 1);
  assert.deepEqual(open, ask([[1, -3, 1]]), 'the numbers come from seeded throws, not from chance');
  assert.equal(ask([[0, 0, 0.3], [0, 0.4, -0.5]]), null, 'already lying two');
  assert.equal(ask([[1, -3, 1]], { nth: 8 }), null, 'only with the last stone');
});

test('the effect told for a new chip is more curl and a shorter run', () => {
  for (let chips = 1; chips <= 6; chips += 1) {
    const effect = whatAChipDoes(chips);
    assert.ok(effect.curlsMore > 0 && effect.stopsShorter > 0);
  }
});

test('how fast the page draws never changes where a stone stops', () => {
  const rest = [0.004, 0.016, 0.1].map((frame) => {
    const game = startPlaying({ hammer: 1, luck: luckFromSeed(2) });
    callPlan(game, 'STEAL');
    setAim(game, { pull: 0.5, line: -0.5 });
    letGo(game, 0);
    while (game.phase === 'slide') passTime(game, frame);
    assert.ok(isYourTurn(game) === false);
    const { x, y } = game.match.ice.stones[0];
    return [x, y];
  });
  assert.deepEqual(rest[0], rest[1]);
  assert.deepEqual(rest[1], rest[2]);
});

test('the gap to a fresh stone is measured, even where the fresh stone never gets that far', () => {
  const track = [{ x: -10, y: 0 }, { x: -1, y: 0.4 }, { x: 0, y: 0.5 }];
  const stone = { x: 0, y: 0.5 };
  const gapTo = (fresh) => firstTouch({ stone, fresh, track: [...track] }).gap;
  assert.ok(Math.abs(gapTo([{ x: -10, y: 0 }, { x: -1, y: 0.3 }, { x: 1, y: 0.5 }]) - 0.1) < 1e-9);
  assert.ok(Math.abs(gapTo([{ x: -10, y: 0 }, { x: -1, y: 0.3 }]) - 0.1) < 1e-9);
});
