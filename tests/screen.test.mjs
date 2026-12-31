// What can be proved about the picture without a page: where stones are drawn, what the camera keeps in view,
// and when the roof cheers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { STONE_RADIUS } from '../game/src/stones/struck-stones-take-the-weight.js';
import { DRAWN_RADIUS, placeStones } from '../game/src/screen/bigger-stones-that-touch-truly.js';
import { viewFor } from '../game/src/screen/camera-keeps-every-stone-in-view.js';
import { choiceSign, placeSigns } from '../game/src/screen/rack-plan-and-hammer-cards.js';
import { BOARD } from '../game/src/screen/number-plates-on-the-railing.js';
import { keepOffTheNumbers } from '../game/src/screen/granite-flies-at-a-hard-hit.js';
import { HOUSE, PICTURE, SIGN, WIDE_SIGN, inHouse } from '../game/src/screen/where-things-go-on-screen.js';
import { isSeenAtOnce, whatMustShow } from '../game/src/screen/draw-the-match.js';
import { BODY, placeThePair, standsAt } from '../game/src/screen/sweepers-scrub-ahead-of-the-stone.js';
import { drawPullOnTheScale, drawWeightScale, placeOnScale } from '../game/src/screen/called-weight-and-tired-sweepers.js';
import { drawPathToRest } from '../game/src/screen/broom-trail-beside-the-unswept-path.js';
import { NAMED_WEIGHTS, nameOfWeight } from '../game/src/shots/curling-names-for-the-weight.js';
import { endNews } from '../game/src/screen/big-news-under-the-house.js';
import { howTheRoofFeels } from '../game/src/turns/the-roof-cheers-a-good-shot.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { autopilot, runOn } from './autopilot.mjs';

const TOUCH = 2 * STONE_RADIUS;
const lying = (...places) => places.map(([x, y], i) => ({ number: i + 1, team: i % 2, x, y, inPlay: true }));
const apart = ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y);

test('stones that touch on the ice touch on screen, and a gap stays a gap', () => {
  assert.ok(Math.abs(apart(placeStones(lying([0, 0], [TOUCH, 0]))) - 2 * DRAWN_RADIUS) < 1e-6);
  let before = 2 * DRAWN_RADIUS;
  for (let gap = 0.01; gap < 0.5; gap += 0.01) {
    const now = apart(placeStones(lying([0, 0], [TOUCH + gap, 0])));
    assert.ok(now > before, `a gap of ${gap.toFixed(2)} m is drawn wider than a smaller one`);
    before = now;
  }
});

test('a stone with nothing near it is drawn exactly where it lies, and none is moved far', () => {
  assert.deepEqual(placeStones(lying([0.4, -0.3], [1.4, 0.9])).map(({ x, y }) => [x, y]), [[0.4, -0.3], [1.4, 0.9]]);
  for (const { stone, x, y } of placeStones(lying([0, 0], [TOUCH, 0], [2 * TOUCH, 0]))) assert.ok(Math.hypot(x - stone.x, y - stone.y) < 0.16);
});

test('over real matches: drawn stones never overlap, and every contact shows as one', () => {
  let contacts = 0;
  for (const seed of [4]) {
    const game = startPlaying({ hammer: 0, luck: luckFromSeed(seed) });
    const pilot = autopilot(seed);
    while (game.phase !== 'result') {
      pilot.act(game);
      runOn(game, ({ phase, match }) => {
        if (phase !== 'slide' && phase !== 'look') return false;
        const placed = placeStones(match.ice.stones);
        for (const [i, a] of placed.entries()) for (const b of placed.slice(i + 1)) {
          const [real, drawn] = [apart([a.stone, b.stone]) - TOUCH, apart([a, b]) - 2 * DRAWN_RADIUS];
          assert.ok(drawn > -0.012, `overlap of ${(-100 * drawn).toFixed(1)} cm`);
          if (real < 0.002) {
            contacts += 1;
            assert.ok(drawn < 0.02, `a contact drawn ${(100 * drawn).toFixed(1)} cm apart`);
          }
        }
        return false;
      }, 0.1);
    }
  }
  assert.ok(contacts > 0, 'these matches have contacts to look at');
});

test('while a stone is aimed or slides, the ice fills three quarters of the picture, with the choice still up', () => {
  const card = choiceSign();
  const share = (HOUSE.width * HOUSE.height - card.width * card.height) / (PICTURE.width * PICTURE.height);
  assert.ok(share >= 0.75, `${(100 * share).toFixed(1)}%`);
});

test('the camera shows the sheet from before the hog line, and every stone whole', () => {
  const see = (stones, phase = 'look') => viewFor({ phase, match: { ice: { stones } }, slide: null });
  for (const phase of ['look', 'aim', 'slide', 'end']) {
    const { scale, toX } = see([], phase);
    assert.ok(toX - HOUSE.width / scale < SHEET.farHogLine, phase);
    assert.ok(HOUSE.height / scale >= 2 * SHEET.halfWidth - 1e-9, `${phase} from side to side`);
  }
  // As far back as a stone can lie and still be in play, it shows whole at the right edge too.
  const farBack = SHEET.houseRadius + STONE_RADIUS - 0.01;
  for (const phase of ['look', 'aim']) assert.ok(see(lying([farBack, 0.4]), phase).toX - farBack > DRAWN_RADIUS, phase);
});

test('a sign never covers a stone at rest, nor the way in of the stone that is thrown', () => {
  const ring = DRAWN_RADIUS * HOUSE.scale;
  const justOverTheLine = SHEET.farHogLine + STONE_RADIUS;
  for (let y = -2.2; y <= 2.2; y += 0.1) {
    for (const [phase, tall] of [['aim', choiceSign().height], ['end', 274]]) {
      for (const [stones, path] of [[lying([justOverTheLine, y]), null], [[], [{ x: -7, y }, { x: -6.6, y }, { x: -6.2, y }]]]) {
        placeSigns({ phase, match: { ice: { stones } } }, path);
        const at = HOUSE.y + HOUSE.height / 2 + y * HOUSE.scale;
        assert.ok(at + ring < WIDE_SIGN.y || at - ring > WIDE_SIGN.y + tall, `${phase}: a stone ${y.toFixed(1)} m across`);
      }
    }
  }
  assert.ok(SIGN.y === WIDE_SIGN.y && WIDE_SIGN.y + 274 < HOUSE.y + HOUSE.height);
});

test('the roof cheers what helps you, groans at what hurts, and gasps at a hard hit', () => {
  const look = (winChance, more = {}) => howTheRoofFeels({ phase: 'look', winChance, match: {}, hardHit: null, ...more });
  assert.equal(look([0.5, 0.6]), 'cheer');
  assert.equal(look([0.5, 0.4]), 'groan');
  assert.equal(look([0.5, 0.51]), 'calm');
  assert.equal(look([0.5, 0.6], { hardHit: { age: 0.2 } }), 'gasp');
  assert.equal(howTheRoofFeels({ phase: 'result', match: { score: [3, 1] }, hardHit: null }), 'cheer');
  assert.equal(howTheRoofFeels({ phase: 'end', match: { ends: [{ team: 1 }] }, hardHit: null }), 'groan');
});

test('words go up only for what the ice cannot show', () => {
  assert.ok(isSeenAtOnce({ wasPutBack: false }, { lostTo: null }) && isSeenAtOnce({ wasPutBack: false }, { lostTo: 'side' }));
  assert.ok(!isSeenAtOnce({ wasPutBack: true }, { lostTo: null }) && !isSeenAtOnce({ wasPutBack: false }, { lostTo: 'hogged' }));
  const grade = { made: true, plan: 'STEAL', measured: [{ team: 0, number: 3 }] };
  assert.equal(endNews(grade).below, '');
  assert.match(endNews({ ...grade, measured: [] }).below, /hammer stays/);
});

test('the scoreboard is a fifth larger than it was, whole on the wall, and off the ice', () => {
  assert.ok(BOARD.height >= 1.2 * 70 && BOARD.y >= 0 && BOARD.y + BOARD.height <= HOUSE.y);
});

test('flying granite keeps off the number of every stone in play', () => {
  const stones = lying([0, 0], [TOUCH, 0.02], [-1.2, 0.8]);
  const holes = [];
  let isClipped = false;
  keepOffTheNumbers({ beginPath() {}, rect() {}, moveTo() {}, arc: (...hole) => holes.push(hole), clip: () => (isClipped = true) }, stones);
  assert.ok(isClipped);
  // The number is about as tall as the stone's drawn radius.
  const tall = 1.04 * DRAWN_RADIUS * HOUSE.scale;
  placeStones(stones).forEach(({ x, y }, i) => {
    const [cx, cy, radius, , , isOtherWay] = holes[i];
    assert.deepEqual([cx, cy], inHouse(x, y));
    assert.ok(radius > 0.6 * tall && isOtherWay);
  });
  // The stone thrown is kept clear whole.
  holes.length = 0;
  keepOffTheNumbers({ beginPath() {}, rect() {}, moveTo() {}, arc: (...hole) => holes.push(hole), clip() {} }, [{ ...stones[2], isThrown: true }]);
  assert.ok(holes[0][2] >= DRAWN_RADIUS * HOUSE.scale);
});

/** A pen that only keeps what it was asked to write and draw. */
function notingPen() {
  const [words, strokes] = [[], []];
  const pen = { fillText: (said, x) => words.push({ said: String(said), x, color: pen.fillStyle }), stroke: () => strokes.push({ color: pen.strokeStyle, wide: pen.lineWidth }), measureText: () => ({ width: 50 }) };
  return { words, strokes, pen: new Proxy(pen, { get: (it, key) => it[key] ?? (() => {}), set: (it, key, value) => ((it[key] = value), true) }) };
}

test('the weight scale puts every speed inside the part of its name, faster always further right, so a miss shows', () => {
  let before = -1;
  for (let speed = 1.89; speed <= 3.2; speed += 0.01) {
    const x = placeOnScale(speed);
    assert.ok(x > before, `${speed}`);
    before = x;
    const i = NAMED_WEIGHTS.findIndex(({ name }) => name === nameOfWeight(speed));
    assert.ok(x >= placeOnScale(NAMED_WEIGHTS[i].from) && (i === 4 || x < placeOnScale(NAMED_WEIGHTS[i + 1].from)));
  }
  // The most a careless hand slips on a draw is easily seen, even on a small page.
  assert.ok(placeOnScale(2.13 * 1.018) - placeOnScale(2.13) > 15);
});

test('the scale shows CALLED and THROWN and the five names, and no bare speed, both while pulling and while the stone runs', () => {
  const slide = notingPen();
  drawWeightScale(slide.pen, 2.13, 2.16);
  assert.deepEqual(slide.words.map(({ said }) => said), ['GUARD', 'DRAW', 'TAP', 'TAKE-OUT', 'PEEL', 'CALLED', 'THROWN']);
  const inkOf = (name) => slide.words.find(({ said }) => said === name).color;
  assert.ok(['GUARD', 'TAP', 'TAKE-OUT', 'PEEL'].every((name) => inkOf(name) === inkOf('GUARD')) && inkOf('DRAW') !== inkOf('GUARD'), 'only the called part is lit');
  assert.notEqual(inkOf('CALLED'), inkOf('THROWN'));
  const aim = notingPen();
  drawPullOnTheScale(aim.pen, 0.5, 1);
  assert.deepEqual(aim.words.map(({ said }) => said), ['GUARD', 'DRAW', 'TAP', 'TAKE-OUT', 'PEEL', 'CALLED', 'T: CURLS DOWN']);
  assert.ok(![...slide.words, ...aim.words].some(({ said }) => /\d/.test(said)));
  const idle = notingPen();
  drawPullOnTheScale(idle.pen, 0, 1);
  assert.ok(!idle.words.some(({ said }) => said === 'CALLED'));
});

test('the way swept is the one strong path; unswept is thin and pale, but its ring is not', () => {
  const lines = (isSwept) => {
    const { pen, strokes } = notingPen();
    drawPathToRest(pen, { points: [{ x: -4, y: 0 }, { x: 0, y: 0 }], stop: { x: 0, y: 0 } }, isSwept);
    return strokes;
  };
  const [swept, unswept] = [lines(true), lines(false)];
  assert.ok(swept.at(-2).wide > 2.5 * unswept.at(-2).wide);
  assert.match(unswept.at(-2).color, /rgba\(.*, ?0?\.5\)/);
  assert.match(unswept.at(-1).color, /^#/);
});

test('over real throws no sweeper ever stands on a stone or an end ring, and nearly always both are on the ice', () => {
  const seen = { frames: 0, out: 0 };
  for (const seed of [3, 8]) {
    const game = startPlaying({ hammer: 0, luck: luckFromSeed(seed) });
    const pilot = autopilot(seed);
    while (game.phase !== 'result') {
      pilot.act(game);
      runOn(game, ({ phase, match, slide }) => {
        if (phase !== 'slide' || !slide.stone.inPlay || slide.touch !== null) return false;
        const places = whatMustShow(game);
        placeThePair(slide, places, match.ice.seconds).forEach((place, i) => {
          seen.frames += 1;
          if (!place.isOut) return;
          seen.out += 1;
          const at = standsAt(slide, i, place);
          for (const [x, y, radius] of places.never) assert.ok(Math.hypot(at.x - x, at.y - y) >= radius + BODY - 1e-9, `on ${x}, ${y}`);
        });
        return false;
      }, 0.05);
    }
  }
  assert.ok(seen.frames > 1000 && seen.out > 0.97 * seen.frames, JSON.stringify(seen));
});
