// The eight clubs of the winter: each has its own way, each comes up the stairs, and an old saved winter goes on.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS } from '../game/src/rivals/eight-clubs-play-eight-ways.js';
import { MATCHES_IN_A_WINTER, clubFor, isWinterOver, matchesWon, nextMatch, payBills, startWinter } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { keepWinter, keptWinter } from '../game/src/club/winter-is-kept-in-this-browser.js';
import { crestColor, hasCrest } from '../game/src/screen/crests-of-the-eight-clubs.js';
import { fixturesOf } from '../game/src/screen/twelve-fixtures-of-the-winter.js';
import { weightForSpeed } from '../game/src/shots/drag-sets-line-and-weight.js';

const club = (name) => CLUBS.find((each) => each.name === name);
const even = { lead: 0, hasHammer: true, nth: 5 };
const hit = (chips, speed = 2.9) => ({ kind: 'take-out', weight: weightForSpeed(speed), target: { chips } });
const [draw, guard] = [{ kind: 'draw', target: null }, { kind: 'guard', target: null }];

test('eight clubs, each with its own name, line and temper, and all of them in one winter', () => {
  assert.equal(CLUBS.length, 8);
  for (const of of ['name', 'line', 'temper']) assert.equal(new Set(CLUBS.map((each) => each[of])).size, 8, of);
  const met = Array.from({ length: MATCHES_IN_A_WINTER }, (_, i) => clubFor(i).name);
  assert.equal(new Set(met).size, 8);
  assert.deepEqual(met.slice(0, 4), ['Tannery Row', 'Lantern Steps', 'Old Ferry', 'Bell Tower']);
});

test('Copper Yard wants a sound stone more than a worn one, and only with weight that chips', () => {
  const { likes } = club('Copper Yard').temper;
  assert.ok(likes(hit(0), even) > likes(hit(1), even) && likes(hit(1), even) > likes(hit(3), even));
  assert.equal(likes(hit(0, 2.5), even), 0);
});

test('Bakers Arch never guards; Chapel Stairs shuts the door only once it leads; Fox Alley wants three', () => {
  assert.ok(club('Bakers Arch').temper.bans(guard) && !club('Bakers Arch').temper.bans(draw));
  const { likes } = club('Chapel Stairs').temper;
  assert.ok(likes(hit(0), { ...even, lead: 1 }) > likes(draw, { ...even, lead: 1 }));
  assert.equal(likes(hit(0), even), likes(draw, even));
  assert.ok(likes(guard, { ...even, lead: -1 }) > 0);
  const { wants } = club('Fox Alley').temper;
  assert.ok(wants(3, true) > wants(2, true) && wants(2, true) > wants(1, true));
});

test('the other clubs get steadier over the winter by thirds, however many clubs there are', () => {
  const shaky = Array.from({ length: MATCHES_IN_A_WINTER }, (_, played) => nextMatch({ ...startWinter(1), played }).shaky[1]);
  assert.equal(new Set(shaky.slice(0, 4)).size, 1);
  assert.ok(shaky[3] > shaky[4] && shaky[7] > shaky[8]);
});

test('a winter saved while there were four clubs still loads and goes on to its end', () => {
  // Just as good-3 kept it: after five matches, with the clubs in their old order and bills waiting.
  const earned = { door: 22, win: 10, points: 8, plans: 4, total: 44 };
  const results = ['Tannery Row', 'Lantern Steps', 'Old Ferry', 'Bell Tower', 'Tannery Row'].map((rival, i) => ({ rival, you: 4, them: i % 2 ? 5 : 2, won: i % 2 === 0, earned, plansMade: 1, paid: i < 4 ? { regrind: [1], flood: false, rest: true } : null }));
  const old = { seed: 77, played: 5, purse: 54, legs: 0.7, iceWear: 2, stones: Array.from({ length: 8 }, (_, i) => ({ number: i + 1, chips: i % 3, mass: 19 - 0.9 * (i % 2) })), results, billsWait: true };
  const box = new Map([['the-mended-eight.winter.1', JSON.stringify(old)]]);
  const storage = { getItem: (key) => box.get(key) ?? null, setItem: (key, value) => box.set(key, value) };
  const winter = keptWinter(storage);
  assert.deepEqual(winter, old);
  assert.equal(matchesWon(winter), 3);
  const paid = payBills(winter, { regrind: [3], rest: true });
  assert.equal(nextMatch(paid).rivalName, 'Bakers Arch');
  keepWinter(paid, storage);
  assert.deepEqual(keptWinter(storage), paid);
  assert.ok(!isWinterOver(paid));
});

test('the fixture list shows every club, what was really played, and what is next', () => {
  for (const { name } of CLUBS) assert.ok(hasCrest(name), name);
  assert.equal(new Set(CLUBS.map(({ name }) => crestColor(name))).size, 8);
  const fresh = fixturesOf({ ...startWinter(1), played: 0 });
  assert.deepEqual(fresh.map(({ state }) => state), ['next', ...Array(11).fill('to come')]);
  // An old winter met Tannery Row twice in its first five matches; it still says so.
  const results = ['Tannery Row', 'Lantern Steps', 'Old Ferry', 'Bell Tower', 'Tannery Row'].map((rival, i) => ({ rival, won: i !== 1 }));
  const old = fixturesOf({ ...startWinter(1), played: 5, results });
  assert.deepEqual(old.slice(0, 7).map(({ club: name, state }) => `${name} ${state}`), ['Tannery Row won', 'Lantern Steps lost', 'Old Ferry won', 'Bell Tower won', 'Tannery Row won', 'Bakers Arch next', 'Chapel Stairs to come']);
});
