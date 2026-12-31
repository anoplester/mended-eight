// What can be proved about the picture without a page: where stones are drawn, what the camera keeps in view,
// and when the roof cheers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { STONE_RADIUS } from '../game/src/stones/struck-stones-take-the-weight.js';
import { DRAWN_RADIUS, placeStones } from '../game/src/screen/bigger-stones-that-touch-truly.js';
import { TALLEST, choiceSign, continueButton, planButton } from '../game/src/screen/rack-plan-and-hammer-cards.js';
import { BOARD, boardWidth, drawScoreboard, placesOnTheBoard, throwsLeft } from '../game/src/screen/number-plates-on-the-railing.js';
import { startMatch, throwStone, finishThrow, teamUp } from '../game/src/match/five-of-eight-stones-each-end.js';
import { slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { CLUBS } from '../game/src/rivals/eight-clubs-play-eight-ways.js';
import { crestColor, drawCrest } from '../game/src/screen/crests-of-the-eight-clubs.js';
import { BOARD as RESULT, ROWS, inShort, placesOfTheMarks, playAgainButton } from '../game/src/screen/match-result-by-end-and-plan.js';
import { keepOffTheNumbers } from '../game/src/screen/granite-flies-at-a-hard-hit.js';
import { COLORS, HOUSE, PICTURE, PLANK, ROOF_EDGE, inHouse, signOf } from '../game/src/screen/where-things-go-on-screen.js';
import { offTheIce } from '../game/src/screen/what-stands-on-the-snowy-roof.js';
import { crowdSize, standsOffTheIce } from '../game/src/screen/neighbours-watch-from-the-roof.js';
import { sayPieces, sayWhyUnswept, whatPiecesDoTo } from '../game/src/turns/what-loose-chips-do-to-this-throw.js';
import { layPieces, piecesFrom } from '../game/src/stones/loose-chips-bend-the-next-stone.js';
import { createIce } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { previewPath } from '../game/src/shots/drag-sets-line-and-weight.js';
import { howTheSkipFeels, isLastStone, isSeenAtOnce, pathsShown, piecesThatExplain, whatMustShow } from '../game/src/screen/draw-the-match.js';
import { BODY, placeThePair, standsAt } from '../game/src/screen/sweepers-scrub-ahead-of-the-stone.js';
import { drawPullOnTheScale, drawWeightScale, placeOnScale } from '../game/src/screen/called-weight-and-tired-sweepers.js';
import { SKIP_BODY, STANDS_AT, roomForTheSkip, whatTheSkipLeavesClear } from '../game/src/screen/rival-skip-behind-the-house.js';
import { streaksBehind } from '../game/src/screen/stones-show-their-number-and-chips.js';
import { heapsOf } from '../game/src/screen/loose-chips-on-the-ice.js';
import { streetBehindTheHouse } from '../game/src/screen/streets-far-below.js';
import { brushStrokes, drawPathToRest, isRunOver, nameARing, placesBesideARing } from '../game/src/screen/broom-trail-beside-the-unswept-path.js';
import { NAMED_WEIGHTS, nameOfWeight } from '../game/src/shots/curling-names-for-the-weight.js';
import { endNews, hardHitNews } from '../game/src/screen/big-news-under-the-house.js';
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

test('SWEPT and UNSWEPT always stand right beside their own ring, the reason under the name where there is room', () => {
  const named = (stop, hidden, never = []) => {
    const { pen, words, strokes } = notingPen();
    const taken = nameARing(pen, stop, 'UNSWEPT', '#333333', hidden, { from: 0, to: 0, top: 0, bottom: 0 }, { why: 'chips: 1.3 m short', never });
    return { said: [...new Set(words.map(({ said }) => said))], taken, lines: strokes.length };
  };
  const ring = DRAWN_RADIUS * HOUSE.scale;
  const everywhere = [[640, 420, 2000]];
  assert.deepEqual(named({ x: -1, y: 0 }, []).said, ['UNSWEPT', 'chips: 1.3 m short']);
  // Even with something everywhere there is a name, a short way from its ring and with its line.
  for (const x of [-6, -4, -1, 0, 1.8]) for (const y of [-2, -1, 0, 1, 2]) for (const hidden of [[], everywhere]) {
    const { said, taken, lines } = named({ x, y }, hidden);
    assert.equal(said[0], 'UNSWEPT', `${x}, ${y}`);
    assert.ok(lines >= 2);
    const [rx, ry] = inHouse(x, y);
    const [[left, cy, tall], , , , [right]] = taken;
    const off = Math.hypot(Math.max(0, left - rx, rx - right), Math.max(0, Math.abs(cy - ry) - tall)) - ring;
    assert.ok(off > 10 && off < 70, `${off.toFixed(0)} pixels from the ring at ${x}, ${y}`);
  }
  // A stone's number is never written over while there is another side to stand on.
  const [rx, ry] = inHouse(-1, 0);
  const above = placesBesideARing([rx, ry], 40, 18).filter(([, cy]) => cy < ry).map(([cx, cy]) => [cx, cy, 20]);
  const [[, cy]] = named({ x: -1, y: 0 }, everywhere, above).taken;
  assert.ok(cy > ry - 20);
});

test('no club wears a colour near your own orange, on its crest, its skip or its broom, and no two clubs look alike', () => {
  // How far apart two colours look (OKLab): 0.02 is just seen, and good-14's Fox Alley was 0.05 from yours.
  const seen = (hex) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459945 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  };
  const between = (a, b) => Math.hypot(...seen(a).map((part, i) => part - seen(b)[i]));
  assert.equal(CLUBS.length, 8);
  for (const { name } of CLUBS) {
    const used = new Set([crestColor(name)]);
    const pen = new Proxy({}, { get: () => () => {}, set: (_, key, value) => (/Style$/.test(key) && used.add(value), true) });
    drawCrest(pen, name, 0, 0, 70);
    for (const color of used) assert.ok(between(color, COLORS.you) > 0.12, `${name}: ${color} is ${between(color, COLORS.you).toFixed(3)} from yours`);
    for (const other of CLUBS) if (other.name !== name) assert.ok(between(crestColor(name), crestColor(other.name)) > 0.1, `${name} and ${other.name}`);
  }
});

test('the board counts the throws each side has left in this end, five to begin with, and forgets none', () => {
  const match = startMatch(SHEET, { hammer: 0 });
  const left = () => [throwsLeft(match, 0), throwsLeft(match, 1)];
  assert.deepEqual(left(), [5, 5], 'five throws, though eight stones stand on the rack');
  for (let nth = 1; nth <= 10; nth += 1) {
    const team = teamUp(match);
    const before = left();
    throwStone(match, match.sets[team].find((stone) => !stone.thrown).number, { speed: 1.9, angle: 0, turn: 1 });
    before[team] -= 1;
    assert.deepEqual(left(), before, 'gone as soon as it is let go');
    slideUntilRest(match.ice);
    finishThrow(match);
  }
  assert.deepEqual(left(), [0, 0]);
});

test('over every column of the board hangs its end, only the one being played is lit, and nothing on the board overlaps', () => {
  assert.ok(BOARD.height <= 100);
  for (const [endNumber, endsToPlay] of [[1, 4], [4, 4], [5, 6], [3, 8], [9, 8], [12, 8]]) {
    const match = { ...startMatch(SHEET, { endsToPlay }), endNumber, ends: Array.from({ length: endNumber - 1 }, () => ({ team: 0, points: 1 })) };
    const at = placesOnTheBoard(match);
    const across = [[at.names, at.left], [at.left, at.hammer], [at.hammer, at.columns[0].x], ...at.columns.map(({ x, width }) => [x, x + width]), [at.total.x, at.total.x + at.total.width]];
    for (let i = 1; i < across.length; i += 1) assert.ok(across[i][0] >= across[i - 1][1], `${endNumber} of ${endsToPlay}: ${i}`);
    assert.ok(across.at(-1)[1] <= BOARD.x + boardWidth(match) - 5);
    assert.ok(at.numbers.y + at.numbers.height <= at.rows[0] && at.rows[1] + 32 <= BOARD.y + BOARD.height);
    assert.equal(at.columns.at(-1).endNumber, Math.max(endNumber, endsToPlay));
    const { pen, words } = notingPen();
    drawScoreboard(pen, match, 'Old Ferry', false);
    const heads = words.filter(({ size }) => size === 20);
    assert.deepEqual(heads.map(({ said }) => Number(said)), at.columns.map((column) => column.endNumber));
    assert.deepEqual(heads.filter(({ color }) => color === COLORS.ink).map(({ said }) => Number(said)), [endNumber]);
  }
});

test('the result says one heading, one cause and the chips, all larger than on good-14, and has room for the plans of any match', () => {
  assert.ok(ROWS.heading.size > 78 && ROWS.cause.size > 31 && ROWS.chips.size > 32 && ROWS.plans.size > 32);
  assert.equal(inShort('End 2: your stone 2 took out rival 3 and rival 6.'), 'End 2: your 2 took out rival 3 and rival 6.');
  assert.equal(inShort('End 1: your stone 5 touched a stone and stopped in front.'), 'End 1: your 5 touched a stone and stopped in front.');
  for (const count of [4, 6, 8, 9, 11]) {
    const marks = placesOfTheMarks(count);
    assert.equal(marks.length, count);
    if (count <= 8) assert.ok(marks[0].radius > 19, `${marks[0].radius}`);
    marks.slice(1).forEach(({ x, radius }, i) => assert.ok(x - marks[i].x >= 2 * radius));
    assert.ok(marks.at(-1).x + marks.at(-1).radius <= RESULT.x + RESULT.width - 20 && marks[0].y + marks[0].radius < playAgainButton().y);
  }
});

test('a hard hit is one large line and one short one', () => {
  const { headline, below } = hardHitNews({ chipped: [{ team: 0, number: 5 }, { team: 1, number: 5 }], effect: { stopsShorter: 0.62 } });
  assert.equal(headline, 'HARD HIT CHIPS YOUR 5 AND RIVAL 5');
  assert.equal(below, 'Your 5 now stops 0.6 m shorter');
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
  const pen = { fillText: (said, x) => words.push({ said: String(said), x, color: pen.fillStyle, size: Number(/(\d+)px/.exec(pen.font)?.[1]) }), stroke: () => strokes.push({ color: pen.strokeStyle, wide: pen.lineWidth }), measureText: () => ({ width: 50 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) };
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
  const seen = { frames: 0, out: 0, explained: 0 };
  for (const seed of [3, 8]) {
    const game = startPlaying({ hammer: 0, luck: luckFromSeed(seed) });
    const pilot = autopilot(seed);
    while (game.phase !== 'result') {
      pilot.act(game);
      runOn(game, ({ phase, match, slide }) => {
        if (phase !== 'slide' || !slide.stone.inPlay || slide.touch !== null) return false;
        const places = whatMustShow(game);
        // The pieces that explain UNSWEPT are among what nobody may stand on.
        const explains = piecesThatExplain(game);
        assert.equal(explains.length > 0, Boolean(slide.whyUnswept && slide.isSwept));
        for (const { x, y } of explains) assert.ok(places.never.some((place) => place[0] === x && place[1] === y));
        seen.explained += explains.length > 0;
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
  assert.ok(seen.explained > 0, 'these matches have such a throw');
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
