// SWEPT and UNSWEPT must tell the truth: what they say is what the rules count once the stone has stopped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startPlaying, passTime } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { distanceToButton, scoreEnd } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';
import { metresApart, sayResult } from '../game/src/turns/what-each-path-means-for-the-end.js';
import { autopilot } from './autopilot.mjs';

test('what a path says is what happens, whether it is swept or left alone', () => {
  const [seen, last] = [{ swept: 0, unswept: 0, struck: 0 }, []];
  for (const seed of [3, 8]) {
    const game = startPlaying({ hammer: 0, luck: luckFromSeed(seed) });
    const pilot = autopilot(seed);
    let throws = 0;
    while (game.phase !== 'result' && throws < 20) {
      pilot.act(game);
      if (game.phase === 'slide') {
        throws += 1;
        // Half of the throws are swept for a while and then left alone; from then on the last reading must hold.
        game.slide.orders = throws % 2 ? { from: 0, to: 0 } : { from: 4, to: 9 };
        const { slide, match } = game;
        const { nth, ends } = match;
        const before = ends.length;
        while (game.phase === 'slide') passTime(game, 0.05, false, 1e6);
        const said = slide.ifSwept ?? slide.ifUnswept;
        if (!slide.ifSwept) {
          // Every stone it sends more than half a metre has its line, and the line ends where that stone lies.
          const moved = slide.before.filter((old) => old.inPlay).filter((old) => {
            const now = match.ice.stones.find((each) => each.team === old.team && each.number === old.number);
            return now && Math.hypot(now.x - old.x, now.y - old.y) > 0.5;
          });
          if (!game.last.wasPutBack) assert.deepEqual(said.struck.map(({ team, number }) => `${team} ${number}`).sort(), moved.map(({ team, number }) => `${team} ${number}`).sort());
          for (const { team, number, stop } of said.struck) {
            const now = match.ice.stones.find((each) => each.team === team && each.number === number);
            assert.equal(stop === null, !now.inPlay);
            if (stop) assert.ok(Math.hypot(stop.x - now.x, stop.y - now.y) < 1e-9);
            seen.struck += 1;
          }
        }
        // The last few steps of brooms after the last reading move a stone by centimetres.
        const end = scoreEnd(match.ice.stones, SHEET);
        if (!slide.ifSwept) {
          assert.deepEqual([said.team, said.count], [end.team, end.points]);
          assert.equal(said.stop === null, !slide.stone.inPlay || !match.ice.stones.includes(slide.stone));
          if (said.stop) assert.ok(Math.abs(distanceToButton(said.stop) - distanceToButton(slide.stone)) < 1e-9);
          seen.unswept += 1;
          if (nth === 10) {
            assert.equal(match.ends.length, before + 1);
            last.push(sayResult(said, nth));
          }
        } else {
          if (said.stop && slide.stone.inPlay && slide.touch === null) assert.ok(Math.hypot(said.stop.x - slide.stone.x, said.stop.y - slide.stone.y) < 0.12);
          seen.swept += 1;
        }
      } else passTime(game, 0.05, false, 1e6);
    }
  }
  assert.ok(seen.swept > 5 && seen.unswept > 5 && seen.struck > 2, JSON.stringify(seen));
});

test('the words speak from your side, and only the last stone scores', () => {
  assert.equal(sayResult({ team: 0, count: 1 }, 10), 'YOU SCORE 1');
  assert.equal(sayResult({ team: 1, count: 2 }, 10), 'THEY SCORE 2');
  assert.equal(sayResult({ team: null, count: 0 }, 10), 'BLANK END');
  assert.equal(sayResult({ team: 1, count: 2 }, 7), 'THEY LIE 2');
  assert.equal(sayResult({ team: null, count: 0 }, 1), 'EMPTY HOUSE');
});

test('the metres are the ones between the two rings, and there are none without two rings', () => {
  assert.equal(metresApart({ stop: { x: 0, y: 0 } }, { stop: { x: -3, y: 4 } }), 5);
  assert.equal(metresApart({ stop: { x: 0, y: 0 } }, { stop: null }), null);
});
