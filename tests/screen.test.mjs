// What can be proved about the picture without a page: where stones are drawn, what the camera keeps in view,
// and when the roof cheers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { STONE_RADIUS } from '../game/src/stones/struck-stones-take-the-weight.js';
import { DRAWN_RADIUS, placeStones } from '../game/src/screen/bigger-stones-that-touch-truly.js';
import { TALLEST, choiceSign, continueButton, planButton } from '../game/src/screen/rack-plan-and-hammer-cards.js';
import { BOARD, boardWidth } from '../game/src/screen/number-plates-on-the-railing.js';
import { keepOffTheNumbers } from '../game/src/screen/granite-flies-at-a-hard-hit.js';
import { HOUSE, PICTURE, PLANK, ROOF_EDGE, inHouse, signOf } from '../game/src/screen/where-things-go-on-screen.js';
import { offTheIce } from '../game/src/screen/what-stands-on-the-snowy-roof.js';
import { crowdSize, standsOffTheIce } from '../game/src/screen/neighbours-watch-from-the-roof.js';
import { sayPieces, sayWhyUnswept, whatPiecesDoTo } from '../game/src/turns/what-loose-chips-do-to-this-throw.js';
import { layPieces, piecesFrom } from '../game/src/stones/loose-chips-bend-the-next-stone.js';
import { createIce } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { previewPath } from '../game/src/shots/drag-sets-line-and-weight.js';
import { howTheSkipFeels, isLastStone, isSeenAtOnce, pathsShown, whatMustShow } from '../game/src/screen/draw-the-match.js';
import { BODY, placeThePair, standsAt } from '../game/src/screen/sweepers-scrub-ahead-of-the-stone.js';
import { drawPullOnTheScale, drawWeightScale, placeOnScale } from '../game/src/screen/called-weight-and-tired-sweepers.js';
import { SKIP_BODY, STANDS_AT, roomForTheSkip, whatTheSkipLeavesClear } from '../game/src/screen/rival-skip-behind-the-house.js';
import { streaksBehind } from '../game/src/screen/stones-show-their-number-and-chips.js';
import { heapsOf } from '../game/src/screen/loose-chips-on-the-ice.js';
import { streetBehindTheHouse } from '../game/src/screen/streets-far-below.js';
import { brushStrokes, drawPathToRest, isRunOver, nameARing } from '../game/src/screen/broom-trail-beside-the-unswept-path.js';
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

test('while a stone is aimed or slides, the ice fills at least 56% of the picture, and stones are 48 pixels wide', () => {
  const share = (HOUSE.width * HOUSE.height) / (PICTURE.width * PICTURE.height);
  assert.ok(share >= 0.56, `${(100 * share).toFixed(1)}%`);
  assert.ok(2 * DRAWN_RADIUS * HOUSE.scale >= 48, `${2 * DRAWN_RADIUS * HOUSE.scale}`);
});

test('the hog line stands near the left edge, and behind the house at least 170 pixels are left for the roof edge and the street', () => {
  assert.ok(inHouse(SHEET.farHogLine, 0)[0] < 0.05 * PICTURE.width);
  const street = streetBehindTheHouse();
  assert.ok(street.fromTheIce >= 170, `${street.fromTheIce}`);
  assert.ok(street.width >= 150 && street.x > HOUSE.x + HOUSE.width);
  // The scoreboard leaves the street free.
  for (const [endNumber, endsToPlay] of [[1, 4], [5, 4], [8, 8], [9, 8]]) assert.ok(BOARD.x + boardWidth({ endNumber, endsToPlay, ends: Array.from({ length: endNumber - 1 }) }) <= street.x);
});

test('the view shows the sheet from side to side and from before the hog line to its end, and every stone whole', () => {
  assert.ok(HOUSE.fromX < SHEET.farHogLine);
  assert.ok(HOUSE.height / HOUSE.scale >= 2 * SHEET.halfWidth - 1e-9);
  // As far back as a stone can lie and still be in play.
  assert.ok(HOUSE.toX - (SHEET.houseRadius + STONE_RADIUS) > DRAWN_RADIUS);
});

test('roof shows above, below and beyond the ice, inside its wall, with the drop outside; nobody stands on the ice', () => {
  assert.ok(ROOF_EDGE.top + ROOF_EDGE.thick < HOUSE.y && HOUSE.y + HOUSE.height < PLANK.y && HOUSE.x + HOUSE.width < ROOF_EDGE.right);
  assert.ok(ROOF_EDGE.top > 60 && ROOF_EDGE.right + ROOF_EDGE.thick < PICTURE.width);
  assert.ok(standsOffTheIce());
  const areas = [];
  offTheIce({ save() {}, restore() {}, beginPath() {}, clip() {}, rect: (...area) => areas.push(area) }, () => {});
  for (const [x, y, wide, high] of areas) assert.ok(x >= HOUSE.x + HOUSE.width || y >= HOUSE.y + HOUSE.height || y + high <= HOUSE.y, `${[x, y, wide, high]}`);
});

test('the label by the pieces says the greater of short and wide, as the slide gives it, and nothing on clean ice', () => {
  const ice = createIce(SHEET);
  const shot = { chips: 0, speed: 2.126, angle: 0, turn: 1 };
  assert.equal(whatPiecesDoTo(ice, shot), null);
  const clean = previewPath(ice, shot, 1);
  const on = clean.find((point) => point.x >= -3);
  layPieces(ice, piecesFrom({ x: on.x - 0.3, y: on.y, speed: 1.8, heading: { x: 1, y: 0 } }, SHEET));
  const effect = whatPiecesDoTo(ice, shot);
  const [bent, straight] = [previewPath(ice, shot, 1).at(-1), clean.at(-1)];
  assert.ok(Math.abs(effect.short - (straight.x - bent.x)) < 1e-9);
  assert.ok(effect.from > -4 && effect.until < -2 && effect.at.x > effect.from);
  assert.equal(sayPieces(effect), `CHIPS: ${effect.short.toFixed(1)} m short`);
  assert.equal(sayPieces({ short: 0.1, aside: 0.32 }), 'CHIPS: 0.3 m wide');
  assert.equal(sayPieces(null), null);
});

test('no sign stands on the ice, and above every one of them the street still shows', () => {
  for (const sign of [choiceSign(), signOf(TALLEST), planButton(0), planButton(2), continueButton()]) {
    assert.ok(sign.x > HOUSE.x + HOUSE.width && sign.x + sign.width <= PICTURE.width);
    assert.ok(sign.y > 250 && sign.y + sign.height <= PLANK.y);
  }
});

test('the neighbours are few and large, and lean in only for the last stone of the last end', () => {
  const { people, wide } = crowdSize();
  assert.ok(people >= 6 && people <= 7 && wide >= 50);
  const at = (nth, endNumber, phase = 'aim') => isLastStone({ phase, match: { nth, endNumber, endsToPlay: 8 } });
  assert.ok(at(10, 8) && at(10, 9, 'slide'));
  assert.ok(!at(9, 8) && !at(10, 7) && !at(10, 8, 'end'));
});

test('the rival skip steps aside for stones and paths, stays while there is room, and leaves the ice when there is none', () => {
  assert.equal(roomForTheSkip([]), 0.55);
  assert.equal(roomForTheSkip([], -0.9), -0.9);
  const places = whatTheSkipLeavesClear([{ x: 1.8, y: 0.5, inPlay: true }, { x: 2, y: -0.5, inPlay: false }], [{ points: [{ x: 0, y: 0 }, { x: 1.9, y: -0.3 }], stop: { x: 1.9, y: -0.3 } }]);
  assert.equal(places.length, 3, 'a stone out of play and a path far from the back line do not matter');
  const y = roomForTheSkip(places);
  for (const [px, py, radius] of places) assert.ok(Math.hypot(px - STANDS_AT, py - y) >= radius + SKIP_BODY);
  assert.equal(roomForTheSkip(Array.from({ length: 21 }, (_, i) => [STANDS_AT, -2.2 + i * 0.22, 0.2])), null);
});

test('pieces that nearly touch are drawn as one heap, and none is left out', () => {
  const at = (x, y) => ({ x, y, shape: 0.5 });
  const heaps = heapsOf([at(0, 0), at(0.36, 0), at(1, 1), at(0.18, 0)]);
  assert.deepEqual(heaps.map((heap) => heap.length).sort(), [1, 3]);
});

test('a struck stone leaves streaks behind it, longer the faster it runs; the thrown one and a slow one none', () => {
  const at = (vx, more = {}) => streaksBehind({ x: 0, y: 0, vx, vy: 0, isThrown: false, inPlay: true, ...more });
  const long = (vx) => at(vx)[1][0].x - at(vx)[1][1].x;
  assert.ok(at(1).every((line) => line.every(({ x }) => x < 0)) && long(2) > 1.9 * long(1));
  assert.deepEqual([at(0.1), at(2, { isThrown: true }), at(2, { inPlay: false })], [[], [], []]);
});

test('the brush marks lie across the way swept, within its edges, all along it', () => {
  const strokes = brushStrokes([{ x: -3, y: 0 }, { x: -2.6, y: 0 }, { x: -2, y: 0 }], 0.2);
  assert.ok(strokes.length >= 15 && strokes.length <= 25);
  for (const mark of strokes) for (const { x, y } of mark) assert.ok(Math.abs(y) <= 0.2 + 1e-9 && x > -3.2 && x < -1.8);
});

test('UNSWEPT says why only when the pieces are the cause: the swept way is free of them, and they make most of the gap', () => {
  const stop = { x: 0, y: 0 };
  const effect = { short: 1.32, aside: 0.4, path: { stop }, clean: { stop } };
  assert.equal(sayWhyUnswept(effect, null, 1.5), 'chips: 1.3 m short');
  assert.equal(sayWhyUnswept({ ...effect, short: 0.2, aside: 0.61 }, null, 0.9), 'chips: 0.6 m wide');
  assert.equal(sayWhyUnswept(null, null, 1.5), null, 'no pieces in its way');
  assert.equal(sayWhyUnswept(effect, effect, 1.5), null, 'the swept stone crosses them too');
  assert.equal(sayWhyUnswept(effect, null, 4), null, 'the brooms did most of it');
  assert.equal(sayWhyUnswept({ ...effect, clean: { stop: null } }, null, 1.5), null, 'another stone has a part in it');
});

test('the reason stands under the name where there is room, and the name alone where there is not', () => {
  const written = (hidden) => {
    const { pen, words } = notingPen();
    nameARing(pen, { x: -1, y: 0 }, 'UNSWEPT', '#333333', hidden, { from: 0, to: 0, top: 0, bottom: 0 }, { why: 'chips: 1.3 m short' });
    return [...new Set(words.map(({ said }) => said))];
  };
  assert.deepEqual(written([]), ['UNSWEPT', 'chips: 1.3 m short']);
  assert.deepEqual(written([[640, 420, 2000]]), []);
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
  assert.ok(swept.at(-3).wide > 2.5 * unswept.at(-3).wide);
  assert.match(unswept.at(-3).color, /rgba\(.*, ?0?\.5\)/);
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
        const clear = whatTheSkipLeavesClear(match.ice.stones, pathsShown(slide));
        const skip = roomForTheSkip(clear);
        if (skip !== null) for (const [x, y, radius] of clear) assert.ok(Math.hypot(x - STANDS_AT, y - skip) >= radius + SKIP_BODY, 'the rival skip stands in the way');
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

test('the gap written at a hit gives way once a struck stone slides under it, and only then', () => {
  const [x, y] = inHouse(-1, 0.5);
  const spot = [x, y, 70, 34];
  assert.equal(isRunOver(spot, [{ x: -1, y: 0.5, inPlay: true }]), true);
  assert.equal(isRunOver(spot, [{ x: -1, y: 0.5, inPlay: false }]), false);
  assert.equal(isRunOver(spot, [{ x: 1, y: 0.5, inPlay: true }]), false);
  assert.equal(isRunOver(null, [{ x: -1, y: 0.5, inPlay: true }]), false);
});

test('the rival skip feels the other way round from the roof, and follows the brooms while they decide', () => {
  const slide = (team) => ({ ifSwept: { team }, isSwept: true, touch: null, stone: { inPlay: true } });
  assert.equal(howTheSkipFeels('calm', slide(0)), 'worry');
  assert.equal(howTheSkipFeels('calm', slide(1)), 'joy');
  assert.equal(howTheSkipFeels('cheer', null), 'worry');
  assert.equal(howTheSkipFeels('groan', null), 'joy');
  assert.equal(howTheSkipFeels('gasp', slide(0)), 'gasp');
  assert.equal(howTheSkipFeels('calm', null), 'calm');
});
