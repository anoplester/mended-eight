// Matches of four, six and eight ends, and winters saved before matches grew.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bookMatch, endsOfMatch, isSoundWinter, isWinterOver, nextMatch, payBills, startWinter } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { keepWinter, keptWinter } from '../game/src/club/winter-is-kept-in-this-browser.js';
import { chanceAfterEnd } from '../game/src/hammer/chance-to-win-from-score-ends-and-hammer.js';
import { startMatch } from '../game/src/match/five-of-eight-stones-each-end.js';
import { isMatchOver } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';
import { platesShown } from '../game/src/screen/number-plates-on-the-railing.js';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';

const saved = JSON.parse(readFileSync(new URL('./winters-saved-by-good-7.json', import.meta.url), 'utf8'));

test('matches grow through the winter: eight of four ends, three of six, and a final of eight', () => {
  const lengths = Array.from({ length: 12 }, (_, played) => nextMatch({ ...startWinter(1), played }).endsToPlay);
  assert.deepEqual(lengths, [4, 4, 4, 4, 4, 4, 4, 4, 6, 6, 6, 8]);
  for (const endsToPlay of [4, 6, 8]) {
    assert.equal(isMatchOver([5, 1], endsToPlay - 1, endsToPlay), false);
    assert.equal(isMatchOver([5, 1], endsToPlay, endsToPlay), true);
    assert.equal(isMatchOver([5, 5], endsToPlay, endsToPlay), false, 'level means an extra end');
  }
});

test('the chance to win knows how many ends are still to come', () => {
  const ahead = (endsToPlay, endNumber = 4) => chanceAfterEnd({ ...startMatch(SHEET, { endsToPlay, hammer: 0 }), endNumber, score: [3, 2] }, 0, 1);
  assert.equal(ahead(4), 1, 'two ahead after the last end is won');
  assert.ok(ahead(6) < 1 && ahead(8) < ahead(6) && ahead(8) > 0.5, `${ahead(6)} ${ahead(8)}`);
  assert.equal(ahead(8, 8), 1);
});

test('the board holds eight ends and an extra one, and after that drops the first', () => {
  assert.deepEqual(platesShown({ endsToPlay: 4, endNumber: 1 }), { first: 0, columns: 4 });
  assert.deepEqual(platesShown({ endsToPlay: 8, endNumber: 9 }), { first: 0, columns: 9 });
  assert.deepEqual(platesShown({ endsToPlay: 8, endNumber: 11 }), { first: 2, columns: 9 });
});

test('winters saved by good-7 load, and play on at the new lengths to the end', () => {
  for (const [when, winter] of Object.entries(saved)) {
    const drawer = new Map();
    const storage = { getItem: (key) => drawer.get(key) ?? null, setItem: (key, value) => drawer.set(key, value) };
    assert.ok(isSoundWinter(winter), when);
    keepWinter(winter, storage);
    let now = keptWinter(storage);
    assert.deepEqual(now, winter, when);
    while (!isWinterOver(now)) {
      if (now.billsWait) now = payBills(now, {});
      const match = startMatch(SHEET, nextMatch(now));
      assert.equal(match.endsToPlay, endsOfMatch(now.played), when);
      now = bookMatch(now, { score: [3, 2], sets: match.sets }, []);
      assert.ok(isSoundWinter(now), when);
    }
    assert.equal(now.results.length, 12);
  }
});
