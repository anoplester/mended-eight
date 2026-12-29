import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { createStone } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { isGuard, isMatchOver, nextHammer, removedSafeStone, scoreEnd, teamToThrow } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';

const at = (team, x, y = 0) => createStone({ team, x, y });

test('only stones closer than the other side\'s best count', () => {
  const result = scoreEnd([at(0, 0.2), at(0, 0, 0.8), at(1, 1), at(0, 1.5)], SHEET);
  assert.equal(result.team, 0);
  assert.equal(result.points, 2);
});

test('a stone biting the house counts, one just outside does not', () => {
  assert.equal(scoreEnd([at(1, 0, 1.97)], SHEET).points, 1);
  assert.equal(scoreEnd([at(1, 0, 1.98)], SHEET).team, null);
});

test('stones out of play never count', () => {
  const gone = at(1, 0);
  gone.inPlay = false;
  assert.equal(scoreEnd([gone, at(0, 1)], SHEET).team, 0);
});

test('scoring gives the hammer away, a steal keeps it with the side that was scored on, a blank keeps it', () => {
  assert.equal(nextHammer(0, { team: 0 }), 1);
  assert.equal(nextHammer(0, { team: 1 }), 0);
  assert.equal(nextHammer(0, { team: null }), 0);
});

test('the hammer throws last and each side throws five', () => {
  const order = Array.from({ length: 10 }, (_, i) => teamToThrow(1, i + 1));
  assert.equal(order.at(-1), 1);
  assert.equal(order.filter((team) => team === 0).length, 5);
});

test('no opposing stone may be knocked out until the sixth stone, in the house or in front of it', () => {
  for (const stone of [at(1, -3), at(1, 0), at(1, 1, 1)]) {
    const gone = { ...stone, inPlay: false };
    for (let nth = 1; nth <= 5; nth += 1) assert.equal(removedSafeStone([stone], [gone], 0, nth), true);
    assert.equal(removedSafeStone([stone], [gone], 0, 6), false);
    assert.equal(removedSafeStone([stone], [gone], 1, 3), false, 'your own stone is yours to lose');
    assert.equal(removedSafeStone([stone], [{ ...stone, x: 1.2 }], 0, 3), false, 'moving it is fine');
    assert.equal(removedSafeStone([gone], [gone], 0, 3), false, 'it was already gone');
  }
});

test('a guard lies between the hog line and the tee line, clear of the house', () => {
  assert.ok(isGuard(at(1, -3), SHEET));
  assert.ok(!isGuard(at(1, -1.9), SHEET), 'biting the house is not a guard');
  assert.ok(!isGuard(at(1, 0, 2.1), SHEET), 'level with the tee is not a guard');
});

test('a level match goes to an extra end', () => {
  assert.equal(isMatchOver([3, 3], 4), false);
  assert.equal(isMatchOver([3, 2], 3), false);
  assert.equal(isMatchOver([3, 2], 4), true);
  assert.equal(isMatchOver([4, 3], 5), true);
});
