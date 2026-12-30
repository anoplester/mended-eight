// What can be proved about the picture without a page: where stones are drawn, what the camera keeps in view,
// and when the roof cheers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { STONE_RADIUS } from '../game/src/stones/struck-stones-take-the-weight.js';
import { DRAWN_RADIUS, placeStones } from '../game/src/screen/bigger-stones-that-touch-truly.js';
import { FAR_VIEW, viewFor } from '../game/src/screen/camera-closes-in-on-the-house.js';
import { HOUSE } from '../game/src/screen/where-things-go-on-screen.js';
import { isSeenAtOnce } from '../game/src/screen/draw-the-match.js';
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

test('the camera keeps every stone in view, close on the house and far back for aiming', () => {
  const see = (stones, phase = 'look') => viewFor({ phase, match: { ice: { stones } }, slide: null });
  assert.ok(see([]).scale > 1.2 * FAR_VIEW.scale);
  assert.deepEqual(see([], 'aim'), FAR_VIEW);
  for (const [x, y] of [[-6.2, 0], [-3, 1.9], [1.5, -2.1], [0, 0]]) {
    const { scale, toX } = see(lying([x, y]));
    assert.ok(HOUSE.width - (toX - x) * scale > STONE_RADIUS * scale, `stone at ${x} along`);
    assert.ok(HOUSE.height / 2 - Math.abs(y) * scale > STONE_RADIUS * scale, `stone at ${y} across`);
  }
  // As far back as a stone can lie and still be in play, it shows whole at the right edge too.
  const farBack = SHEET.houseRadius + STONE_RADIUS - 0.01;
  for (const phase of ['look', 'aim']) assert.ok(see(lying([farBack, 0.4]), phase).toX - farBack > DRAWN_RADIUS, phase);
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
