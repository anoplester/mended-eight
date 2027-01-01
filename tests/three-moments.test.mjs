// Pictures 2, 3 and 4 must always be the same real moments, and show what they are said to show.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextMatch, payBills } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { DRAWN_RADIUS, placeStones } from '../game/src/screen/bigger-stones-that-touch-truly.js';
import { aheadOf, pathsShown } from '../game/src/screen/draw-the-match.js';
import { slideUntilRest, copyIce } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { playToMoment } from './moments-of-two-stones.mjs';
import { payByNeed } from './pay-by-need.mjs';

const winters = JSON.parse(readFileSync(new URL('./winter-for-the-photographs.json', import.meta.url)));
/** As the page starts match `match` under `seed` for the pictures. */
function openMatch(match, seed) {
  const page = { winter: winters[match - 1], choice: { regrind: [], flood: false, rest: false } };
  payByNeed(page);
  const paid = { ...payBills(page.winter, page.choice), seed };
  return startPlaying({ ...nextMatch(paid), luck: luckFromSeed(seed + paid.played * 7919) });
}

test('choosing: two stones end far apart, with at least 15 points between their chances', () => {
  const told = playToMoment(openMatch(6, 4), { kind: 'choose', seed: 4, style: 'full', end: 3, nth: 7 });
  assert.deepEqual([told.held.number, told.held.chance, told.beside.number, told.beside.chance], [2, 0.54, 5, 0.145]);
  assert.equal(told.better, 2);
  assert.ok(told.ringsApart > 2.5 && told.stones.every((count) => count >= 2));
});

test('the take-out: the stones touch, granite flies, and the struck stone goes where its line says', () => {
  const game = openMatch(4, 1);
  const told = playToMoment(game, { kind: 'impact', seed: 1, style: 'full', end: 4, nth: 9, later: 0.01 });
  assert.equal(told.chipped.length, 2);
  const { slide, hardHit, match } = game;
  assert.ok(hardHit.age < 0.03 && hardHit.pieces.length >= 3);
  const [mine, struck] = [slide.stone, match.ice.stones.find((stone) => stone.team === 1 && stone.number === slide.struckGoes.number)];
  const drawn = [mine, struck].map((stone) => placeStones(match.ice.stones).find((each) => each.stone === stone));
  assert.ok(Math.hypot(drawn[0].x - drawn[1].x, drawn[0].y - drawn[1].y) < 2 * DRAWN_RADIUS + 0.03);
  assert.deepEqual(pathsShown(slide), [slide.struckGoes]);
  const way = aheadOf(slide.struckGoes, match.ice.stones);
  assert.deepEqual(way.points[0], { x: struck.x, y: struck.y });
  const ice = copyIce(match.ice);
  const bound = ice.stones.find((stone) => stone.team === struck.team && stone.number === struck.number);
  slideUntilRest(ice);
  assert.ok(Math.hypot(bound.x - way.points.at(-1).x, bound.y - way.points.at(-1).y) < 0.02);
});

test('the last stone: a close end that the brooms decide, by a hit', () => {
  const game = openMatch(9, 52);
  const told = playToMoment(game, { kind: 'last', seed: 52, style: 'waits', end: 3, nth: 10 });
  assert.deepEqual([told.score, told.called, told.swept, told.unswept], [[1, 2], 'TAKE-OUT', 'YOU SCORE 1', 'THEY SCORE 1']);
  assert.ok(game.phase === 'slide' && game.slide.touch === null && told.struck > 0);
});
