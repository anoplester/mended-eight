import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { copyIce, createIce, createStone, releaseStone, slideOneStep, slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { STONE_RADIUS } from '../game/src/stones/struck-stones-take-the-weight.js';
import { HARD_HIT_SPEED, MOST_CHIPS, STRUCK_STONE_CHIPS_SPEED } from '../game/src/stones/hard-hits-chip-the-stone.js';
import { CHIPPING_STARTS_AT, WEIGHT_ZONES, previewPath, thrownSpeed, weightFromPull } from '../game/src/shots/drag-sets-line-and-weight.js';

const DRAW_SPEED = Math.sqrt(2 * 0.0797 * 28.35);

/** Throw down an empty wide sheet and measure the slide. */
function measure({ speed = DRAW_SPEED, chips = 0, sweep = false, angle = 0, turn = 1 } = {}) {
  const ice = createIce({ ...SHEET, halfWidth: 50, backLine: 50 });
  const stone = releaseStone(ice, createStone({ chips }), { speed, angle, turn });
  let hogToHog = null;
  let curlAtHog = null;
  slideUntilRest(ice, () => sweep, () => {
    if (hogToHog === null && stone.x >= SHEET.farHogLine) {
      hogToHog = ice.seconds;
      curlAtHog = stone.y;
    }
  });
  return { run: stone.x - SHEET.releaseLine, curl: stone.y, hogToHog, curlAtHog, seconds: ice.seconds };
}

const energyOf = (stones) =>
  stones.reduce((sum, s) => sum + 0.5 * s.mass * (s.vx ** 2 + s.vy ** 2) + 0.25 * s.mass * STONE_RADIUS ** 2 * s.spin ** 2, 0);

/** A small repeatable random source for test scenes. */
function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 2 ** 32;
  };
}

test('a draw takes 13 to 15 seconds hog to hog and stops at the tee', () => {
  const draw = measure();
  assert.ok(draw.hogToHog >= 13 && draw.hogToHog <= 15, `${draw.hogToHog}`);
  assert.ok(Math.abs(draw.run - 28.35) < 0.1, `${draw.run}`);
});

test('an unswept draw curls 1 to 1.5 m, most of it late, the same amount either way', () => {
  const draw = measure();
  assert.ok(draw.curl >= 1 && draw.curl <= 1.5, `${draw.curl}`);
  assert.ok(draw.curl - draw.curlAtHog > 1.5 * draw.curlAtHog, 'over 60% of the curl comes in the last 6.4 m of 28');
  const path = previewPath(createIce(SHEET), { speed: DRAW_SPEED, angle: 0, turn: 1 });
  const driftPerMetre = path.slice(1, -1).map((point, i) => (point.y - path[i].y) / (point.x - path[i].x));
  assert.ok(driftPerMetre.every((drift, i) => i === 0 || drift > driftPerMetre[i - 1]), 'it bends more the slower it goes');
  assert.ok(Math.abs(measure({ turn: -1 }).curl + draw.curl) < 1e-9);
});

test('a take-out runs straighter than a draw through the house', () => {
  const at = (speed) => {
    const path = previewPath(createIce({ ...SHEET, halfWidth: 50, backLine: 50 }), { speed, angle: 0, turn: 1 }, 1);
    return path.find((point) => point.x >= -0.01)?.y;
  };
  assert.ok(at(2.8) < 0.6 * at(DRAW_SPEED + 0.01));
});

test('full sweeping adds up to 3 m and takes curl off; tired sweepers do less', () => {
  const plain = measure();
  const swept = measure({ sweep: true });
  assert.ok(swept.run - plain.run > 2 && swept.run - plain.run <= 3, `${swept.run - plain.run}`);
  assert.ok(swept.curl < 0.85 * plain.curl, `${swept.curl}`);
  const tired = createIce({ ...SHEET, halfWidth: 50, backLine: 50 }, [], 0);
  const stone = releaseStone(tired, createStone(), { speed: DRAW_SPEED, angle: 0, turn: 1 });
  slideUntilRest(tired, () => true);
  const tiredGain = stone.x;
  assert.ok(tiredGain > 0.3 && tiredGain < 0.6 * (swept.run - plain.run), `${tiredGain}`);
});

test('every extra chip means more curl and a shorter run, at every weight', () => {
  for (const speed of [1.95, DRAW_SPEED, 2.45, 3.2]) {
    let last = measure({ speed });
    for (let chips = 1; chips <= MOST_CHIPS; chips += 1) {
      const now = measure({ speed, chips });
      assert.ok(now.curl > last.curl, `curl at ${speed} m/s with ${chips} chips`);
      assert.ok(now.run < last.run, `run at ${speed} m/s with ${chips} chips`);
      last = now;
    }
  }
});

test('hard hits chip the thrown stone, very hard ones the struck stone too, soft ones neither', () => {
  const hitAt = (closing) => {
    const target = createStone({ team: 1 });
    const thrown = createStone({ x: -0.3 });
    Object.assign(thrown, { vx: closing + 0.001, isThrown: true });
    const ice = createIce(SHEET, [target, thrown]);
    slideUntilRest(ice);
    return [thrown.chips, target.chips];
  };
  assert.deepEqual(hitAt(HARD_HIT_SPEED - 0.1), [0, 0]);
  assert.deepEqual(hitAt(HARD_HIT_SPEED + 0.1), [1, 0]);
  assert.deepEqual(hitAt(STRUCK_STONE_CHIPS_SPEED + 0.1), [1, 1]);
});

test('collisions never add energy, stones never overlap, momentum is kept in a clean hit', () => {
  const random = seeded(8);
  for (let scene = 0; scene < 150; scene += 1) {
    const stones = [];
    while (stones.length < 9) {
      const stone = createStone({ x: random() * 2.4 - 1.6, y: random() * 2.4 - 1.2, team: stones.length % 2, mass: 17 + 2 * random() });
      if (stones.every((other) => Math.hypot(other.x - stone.x, other.y - stone.y) > 2 * STONE_RADIUS)) stones.push(stone);
    }
    const ice = createIce(SHEET, stones);
    const thrown = releaseStone(ice, createStone(), { speed: 2.3 + random(), angle: (random() - 0.5) * 0.06, turn: random() < 0.5 ? 1 : -1 });
    thrown.x = -3;
    let energy = energyOf(ice.stones);
    while (slideOneStep(ice)) {
      const now = energyOf(ice.stones);
      assert.ok(now <= energy + 1e-9, `scene ${scene} gained ${now - energy} J`);
      energy = now;
      const lying = ice.stones.filter((stone) => stone.inPlay);
      for (let i = 0; i < lying.length; i += 1) {
        for (let j = i + 1; j < lying.length; j += 1) {
          const gap = Math.hypot(lying[i].x - lying[j].x, lying[i].y - lying[j].y) - 2 * STONE_RADIUS;
          assert.ok(gap > -1e-6, `scene ${scene} overlap ${gap}`);
        }
      }
    }
  }
  const target = createStone();
  const thrown = Object.assign(createStone({ x: -0.291 }), { vx: 2, isThrown: true });
  const ice = createIce(SHEET, [target, thrown]);
  slideOneStep(ice);
  const total = thrown.vx + target.vx;
  assert.ok(Math.abs(total - 2) < 0.01, `${total}`);
  assert.ok(target.vx > 1.75 && thrown.vx > 0 && thrown.vx < 0.25, 'the struck stone takes the weight');
});

test('the same throw always ends in the same place, and the aim line is the real path', () => {
  const scene = () => createIce(SHEET, [createStone({ x: -3.5, y: 0.9, team: 1 }), createStone({ x: 0.2, y: 0.1, team: 1 })]);
  const shot = { speed: 2.6, angle: -0.02, turn: 1 };
  const play = () => {
    const ice = scene();
    releaseStone(ice, createStone(), shot);
    return slideUntilRest(ice, (now) => now.seconds > 3 && now.seconds < 6);
  };
  assert.deepEqual(play().stones, play().stones);

  const quiet = createIce(SHEET);
  const path = previewPath(quiet, { ...shot, speed: DRAW_SPEED });
  assert.equal(quiet.stones.length, 0, 'looking changes nothing');
  const thrown = releaseStone(quiet, createStone(), { ...shot, speed: DRAW_SPEED });
  slideUntilRest(quiet);
  assert.deepEqual(path.at(-1), { x: thrown.x, y: thrown.y });
  assert.notEqual(copyIce(quiet).stones[0], thrown);
});

test('a controlled take-out is free and a heavy one chips, just where the scale says', () => {
  const chipsAfter = (speed) => {
    const ice = createIce(SHEET, [createStone({ team: 1, y: 0 })]);
    const path = previewPath(createIce(SHEET), { speed, angle: 0, turn: 1 }, 1);
    const y = path.find((point) => point.x >= -0.29).y;
    const thrown = releaseStone(ice, createStone(), { speed, angle: Math.atan2(-y, 28.06), turn: 1 });
    slideUntilRest(ice);
    assert.ok(thrown.hasTouched);
    return thrown.chips;
  };
  assert.equal(chipsAfter(CHIPPING_STARTS_AT - 0.05), 0);
  assert.equal(chipsAfter(CHIPPING_STARTS_AT + 0.05), 1);
});

test('side, back line and hog line take stones out', () => {
  const lost = (shot) => {
    const ice = createIce(SHEET);
    releaseStone(ice, createStone(), shot);
    slideUntilRest(ice);
    return ice.events.find((event) => event.type === 'out')?.reason;
  };
  assert.equal(lost({ speed: 2.2, angle: 0.09, turn: 1 }), 'side');
  assert.equal(lost({ speed: 2.6, angle: 0, turn: 1 }), 'back');
  assert.equal(lost({ speed: 1.8, angle: 0, turn: 1 }), 'hogged');
  assert.equal(lost({ speed: DRAW_SPEED, angle: 0, turn: 1 }), undefined);
});

test('a release changes the weight a little, mostly by the hand, and never the zone', () => {
  for (let pull = 0.08; pull <= 1; pull += 0.01) {
    const called = weightFromPull(pull);
    for (const hand of [-5, -0.3, 0, 0.3, 5]) {
      for (const luck of [-1, 0, 1]) {
        const speed = thrownSpeed(called, hand, luck);
        assert.ok(speed >= called.zone.slowest && speed <= called.zone.fastest);
        assert.ok(Math.abs(speed / called.speed - 1) <= 0.0206);
      }
    }
  }
  const draw = weightFromPull(0.5);
  assert.equal(thrownSpeed(draw, 0), draw.speed, 'a steady hand throws what it called');
  const byHand = Math.abs(thrownSpeed(draw, 1) - draw.speed);
  const byLuck = Math.abs(thrownSpeed(draw, 0, 1) - draw.speed);
  assert.ok(byHand > 5 * byLuck);
  assert.ok(WEIGHT_ZONES[2].slowest - WEIGHT_ZONES[1].fastest > 0.2, 'the hardest draw is far from the softest take-out');
});
