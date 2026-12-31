// The chip label and the words for the last stone of a match must say what the physics and the rules do.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startMatch } from '../game/src/match/five-of-eight-stones-each-end.js';
import { ICE_DRAG, copyIce, createStone, releaseStone, slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { FRESH_STONE_MASS } from '../game/src/stones/struck-stones-take-the-weight.js';
import { sayChips, whatChipsDoHere } from '../game/src/turns/what-chips-do-to-this-throw.js';
import { sayWhatItMeans } from '../game/src/turns/what-each-path-means-for-the-end.js';
import { callPlan, chipsOnTheAim, letGo, pickStone, setAim, startPlaying, whatAChipDoes } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { pullForWeight, weightForSpeed } from '../game/src/shots/drag-sets-line-and-weight.js';

const { ice } = startMatch(SHEET);
const draw = { mass: FRESH_STONE_MASS, speed: Math.sqrt(2 * ICE_DRAG * (-SHEET.releaseLine - 1.2)), angle: 0, turn: 1 };

test('the chip label is the difference to a fresh stone thrown the same way', () => {
  for (const turn of [1, -1]) {
    const shot = { ...draw, turn, chips: 4 };
    const [worn, fresh] = [4, 0].map((chips) => {
      const trial = copyIce(ice);
      const stone = releaseStone(trial, createStone({ chips, mass: shot.mass }), shot);
      slideUntilRest(trial);
      return stone;
    });
    const effect = whatChipsDoHere(ice, shot);
    assert.ok(Math.abs(effect.stopsShorter - (fresh.x - worn.x)) < 1e-9);
    assert.ok(Math.abs(effect.curlsMore - turn * (worn.y - fresh.y)) < 1e-9 && effect.curlsMore > 0);
    assert.equal(sayChips(effect), `4 CHIPS: curls ${effect.curlsMore.toFixed(1)} m more`);
    // The same measure as the game's words for a new chip: one chip at a time adds up to all of them.
    const steps = [1, 2, 3, 4].reduce((sum, chips) => sum + whatAChipDoes(chips).curlsMore, 0);
    assert.ok(Math.abs(steps - effect.curlsMore) < 0.1, `${steps} against ${effect.curlsMore}`);
  }
});

test('no label for a fresh stone, or when nobody could see the difference', () => {
  assert.equal(sayChips(whatChipsDoHere(ice, { ...draw, chips: 0 })), null);
  assert.equal(sayChips({ chips: 1, curlsMore: 0.04, stopsShorter: 0.05 }), null);
  assert.equal(sayChips({ chips: 2, curlsMore: 0.04, stopsShorter: 0.32 }), '2 CHIPS: stops 0.3 m shorter');
  assert.equal(sayChips({ chips: 1, curlsMore: 0.31, stopsShorter: null }), '1 CHIP: curls 0.3 m more');
  assert.equal(sayChips({ chips: 3, curlsMore: 0.2, stopsShorter: 0.62 }), '3 CHIPS: curls 0.2 m more');
});

test('at a hit the label is the gap to the side at the stone that is hit, as the painted lines show it', () => {
  const target = { ...createStone({ number: 1, team: 1 }), x: 0, y: 0.05 };
  const shot = { mass: FRESH_STONE_MASS, speed: 3.2, angle: 0, turn: 1, chips: 5 };
  const effect = whatChipsDoHere({ ...copyIce(ice), stones: [target] }, shot);
  assert.equal(effect.stopsShorter, null);
  assert.ok(effect.curlsMore > 0 && effect.curlsMore < whatChipsDoHere(ice, { ...shot, speed: draw.speed }).curlsMore);
});

test('the label over the rack and the one beside the stone are for the throw being made', () => {
  const chips = [[0, 0, 5, 0, 0, 0, 0, 0], Array(8).fill(0)];
  const game = startPlaying({ hammer: 1, chips, luck: luckFromSeed(5) });
  callPlan(game, 'STEAL');
  assert.equal(game.phase, 'aim');
  setAim(game, { pull: pullForWeight(weightForSpeed(draw.speed)), line: 0 });
  assert.equal(chipsOnTheAim(game), null);
  pickStone(game, 3);
  const aimed = chipsOnTheAim(game);
  assert.equal(aimed.chips, 5);
  setAim(game, { line: 0.5 });
  assert.notEqual(chipsOnTheAim(game), aimed);
  const again = chipsOnTheAim(game);
  letGo(game, 0);
  assert.equal(game.slide.chipEffect.chips, 5);
  assert.ok(Math.abs(game.slide.chipEffect.curlsMore - again.curlsMore) < 0.35, `${game.slide.chipEffect.curlsMore} against ${again.curlsMore}`);
});

test('the last stone of the last end speaks of the match, by the real rules', () => {
  const at = (more) => ({ nth: 10, endNumber: 8, endsToPlay: 8, score: [4, 4], ...more });
  const [you, they, none] = [{ team: 0, count: 1 }, { team: 1, count: 2 }, { team: null, count: 0 }];
  assert.equal(sayWhatItMeans(you, at()), 'YOU WIN 5-4');
  assert.equal(sayWhatItMeans(they, at()), 'YOU LOSE 4-6');
  assert.equal(sayWhatItMeans(none, at()), '4-4, EXTRA END');
  assert.equal(sayWhatItMeans(you, at({ score: [3, 4] })), '4-4, EXTRA END');
  assert.equal(sayWhatItMeans(none, at({ score: [5, 4] })), 'YOU WIN 5-4');
  assert.equal(sayWhatItMeans(you, at({ endNumber: 9 })), 'YOU WIN 5-4');
  // Anywhere else the words are the ones for the end.
  assert.equal(sayWhatItMeans(you, at({ endNumber: 7 })), 'YOU SCORE 1');
  assert.equal(sayWhatItMeans(they, at({ nth: 9 })), 'THEY LIE 2');
});
