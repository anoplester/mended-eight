import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { createStone } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { betterOption, howHard } from '../game/src/hammer/say-which-option-is-better.js';
import { isGuard, isMatchOver, nextHammer, removedSafeGuard, scoreEnd, teamToThrow } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';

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

test('an opposing guard may not be knocked out until the fourth stone; stones in the house always may', () => {
  const guard = at(1, -3);
  const gone = { ...guard, inPlay: false };
  for (let nth = 1; nth <= 3; nth += 1) assert.equal(removedSafeGuard([guard], [gone], 0, nth, SHEET), true);
  assert.equal(removedSafeGuard([guard], [gone], 0, 4, SHEET), false);
  assert.equal(removedSafeGuard([guard], [gone], 1, 3, SHEET), false, 'your own guard is yours to lose');
  assert.equal(removedSafeGuard([guard], [{ ...guard, x: 1.2 }], 0, 3, SHEET), false, 'moving it is fine');
  assert.equal(removedSafeGuard([gone], [gone], 0, 3, SHEET), false, 'it was already gone');
  const inHouse = at(1, 0);
  assert.equal(removedSafeGuard([inHouse], [{ ...inHouse, inPlay: false }], 0, 2, SHEET), false);
});

test('a guard lies between the hog line and the tee line, clear of the house', () => {
  assert.ok(isGuard(at(1, -3), SHEET));
  assert.ok(!isGuard(at(1, -1.9), SHEET), 'biting the house is not a guard');
  assert.ok(!isGuard(at(1, 0, 2.1), SHEET), 'level with the tee is not a guard');
});

test('a level match goes to an extra end', () => {
  assert.equal(isMatchOver([3, 3], 4, 4), false);
  assert.equal(isMatchOver([3, 2], 3, 4), false);
  assert.equal(isMatchOver([3, 2], 4, 4), true);
  assert.equal(isMatchOver([4, 3], 5, 4), true);
});

test('two options within 2 points of each other are too close to call; otherwise the better one is named', () => {
  const options = (one, blank) => ({ one: { winsCountingMisses: one }, blank: { winsCountingMisses: blank } });
  assert.equal(betterOption(options(0.266, 0.269)), null);
  assert.equal(betterOption(options(0.4, 0.42)), null);
  assert.equal(betterOption(options(0.43, 0.4)), 'one');
  assert.equal(betterOption(options(0.2, 0.31)), 'blank');
  assert.deepEqual([0.9, 0.6, 0.3].map(howHard), ['safe shot', 'fair shot', 'risky shot']);
});
