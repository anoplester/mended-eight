// The curling name of a weight must be what a stone thrown at it does. Fresh stones, thrown by the game's own physics.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { NAMED_WEIGHTS, NAMES_ALONG_THE_PULL, nameOfWeight } from '../game/src/shots/curling-names-for-the-weight.js';
import { WEIGHT_ZONES, weightFromPull } from '../game/src/shots/drag-sets-line-and-weight.js';
import { createIce, createStone, releaseStone, slideOneStep } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { STONE_RADIUS } from '../game/src/stones/struck-stones-take-the-weight.js';
import { touchesHouse } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';

const HARDEST = WEIGHT_ZONES[2].fastest;

/** Three speeds inside each name's range that can really be called. */
function speedsOf(name) {
  const i = NAMED_WEIGHTS.findIndex((each) => each.name === name);
  const from = NAMED_WEIGHTS[i].from;
  const to = Math.min(NAMED_WEIGHTS[i + 1]?.from ?? HARDEST, name === 'TAP' ? WEIGHT_ZONES[1].fastest : Infinity);
  // Between about 2.89 and 2.92 a single step of the clock decides whether the thrown stone stays, so hits are
  // tried a little way in from both ends.
  const margin = name === 'TAKE-OUT' || name === 'PEEL' ? 0.07 : 0.02;
  return [margin, 0.5, 1 - margin].map((share) => from + share * (to - from));
}

function throwAt(speed, target, angle) {
  const ice = createIce(SHEET, target ? [{ ...createStone({ number: 1, team: 1 }), ...target }] : []);
  const stone = releaseStone(ice, createStone({ number: 2, team: 0 }), { speed, angle, turn: 1 });
  let hitAt = null;
  while (slideOneStep(ice)) if (hitAt === null && stone.hasTouched) hitAt = stone.y;
  return { stone, struck: ice.stones.find((each) => each !== stone), hitAt };
}

/** The throw that meets a stone at `x` on the centre line this far off its middle, in metres. */
function hit(speed, x, off = 0) {
  const closest = (middle, step, count) => Array.from({ length: count }, (_, i) => middle + (i - count / 2) * step).map((angle) => ({ angle, ...throwAt(speed, { x, y: 0 }, angle) })).filter(({ hitAt }) => hitAt !== null)
    .reduce((a, b) => (Math.abs(b.hitAt - off) < Math.abs(a.hitAt - off) ? b : a));
  // Roughly first, then to a tenth of a millimetre.
  const near = closest(closest(-0.02, 0.0004, 250).angle, 0.00002, 50);
  return closest(near.angle, 0.000004, 12);
}

/** Down the middle, allowing for the curl. */
const alone = (speed) => throwAt(speed, null, -0.03).stone;

test('GUARD stops over the hog line and in front of the rings', () => {
  for (const speed of speedsOf('GUARD')) {
    const stone = alone(speed);
    assert.ok(stone.inPlay && stone.x > SHEET.farHogLine && stone.x < 0 && !touchesHouse(stone, SHEET), `${speed}: ${stone.x}`);
  }
});

test('DRAW stops in the rings', () => {
  for (const speed of speedsOf('DRAW')) {
    const stone = alone(speed);
    assert.ok(stone.inPlay && Math.abs(stone.x) < SHEET.houseRadius + STONE_RADIUS, `${speed}: ${stone.x}`);
  }
});

test('TAP runs through the rings alone, and with a stone on the button stays and moves it back a metre or more', () => {
  for (const speed of speedsOf('TAP')) {
    const stone = alone(speed);
    assert.ok(!stone.inPlay || stone.x > SHEET.houseRadius, `${speed}: ${stone.x}`);
    const met = hit(speed, 0);
    assert.ok(met.stone.inPlay && touchesHouse(met.stone, SHEET));
    assert.ok(!met.struck.inPlay || met.struck.x > 1, `${speed}: ${met.struck.x}`);
  }
});

test('TAKE-OUT sends a stone on the button off the ice and stays; 10 cm off the middle of a guard it is still in play', () => {
  for (const speed of speedsOf('TAKE-OUT')) {
    const met = hit(speed, 0);
    assert.ok(!met.struck.inPlay && met.stone.inPlay && touchesHouse(met.stone, SHEET), `${speed}`);
    const guard = hit(speed, -3.5, 0.1);
    assert.ok(!guard.struck.inPlay && guard.stone.inPlay, `${speed} at a guard`);
  }
});

test('PEEL sends a guard off the ice and goes out with it, 10 cm off the middle', () => {
  for (const speed of speedsOf('PEEL')) {
    const { stone, struck } = hit(speed, -3.5, 0.1);
    assert.ok(!stone.inPlay && !struck.inPlay, `${speed}`);
  }
});

test('the names follow one another along the pull with no gap, and every pull has the name of its speed', () => {
  assert.deepEqual(NAMES_ALONG_THE_PULL.map(({ name }) => name), ['GUARD', 'DRAW', 'TAP', 'TAKE-OUT', 'PEEL']);
  for (const [i, { name, fromPull, toPull }] of NAMES_ALONG_THE_PULL.entries()) {
    assert.ok(toPull > fromPull);
    if (i > 0) assert.equal(fromPull, NAMES_ALONG_THE_PULL[i - 1].toPull);
    for (const share of [0.01, 0.5, 0.99]) assert.equal(nameOfWeight(weightFromPull(fromPull + share * (toPull - fromPull)).speed), name);
  }
});
