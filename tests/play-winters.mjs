// Whole winters under different spending habits and ways of playing.
// The same winters for every habit, so they can be compared one against another.
//   node tests/play-winters.mjs <winters> [habit,habit/style...] [first seed] [file that keeps every winter]
import { appendFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { bookMatch, isWinterOver, matchesWon, nextMatch, payBills, startWinter } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { FLOOD_THE_ICE, REGRIND_ONE_STONE, REST_THE_SWEEPERS } from '../game/src/club/purse-never-pays-for-everything.js';
import { meanOf, say } from './margin-of-error.mjs';
import { playMatch } from './play-matches.mjs';

const worstFirst = (winter) => winter.stones.filter((stone) => stone.chips > 0).sort((a, b) => b.chips - a.chips);
const regrindWith = (winter, money, least = 1) => worstFirst(winter).filter((stone) => stone.chips >= least).slice(0, Math.max(0, Math.floor(money / REGRIND_ONE_STONE))).map((stone) => stone.number);

export const HABITS = {
  'pays nothing': () => ({}),
  'only regrinds': (winter) => ({ regrind: regrindWith(winter, winter.purse) }),
  'only floods': (winter) => ({ flood: winter.purse >= FLOOD_THE_ICE && winter.iceWear > 0 }),
  'only rests': (winter) => ({ rest: winter.purse >= REST_THE_SWEEPERS && winter.legs < 1 }),
  'by need': (winter) => {
    let money = winter.purse;
    const rest = winter.legs <= 0.4 && money >= REST_THE_SWEEPERS;
    if (rest) money -= REST_THE_SWEEPERS;
    // Five stones are thrown in an end, so six sound ones are enough: the rest keep their weight.
    const sound = winter.stones.filter((stone) => stone.chips <= 1).length;
    const regrind = regrindWith(winter, money, 2).slice(0, Math.max(0, 6 - sound));
    money -= regrind.length * REGRIND_ONE_STONE;
    const chips = winter.stones.reduce((sum, stone) => sum + (regrind.includes(stone.number) ? 0 : stone.chips), 0);
    return { regrind, rest, flood: winter.iceWear >= 2 && chips >= 5 && money >= FLOOD_THE_ICE };
  },
};

/** `habit` is how the purse is spent and, after a slash, how your side plays: 'by need', 'by need/never hits'. */
export function playWinter(seed, habit) {
  const [spends, plays = 'full'] = habit.split('/');
  let winter = startWinter(seed);
  const before = [];
  const ends = [];
  while (!isWinterOver(winter)) {
    const { rivalName, ...setup } = nextMatch(winter);
    before.push({ chips: winter.stones.reduce((sum, stone) => sum + stone.chips, 0), legs: winter.legs, purse: winter.purse });
    const played = playMatch(seed * 100 + winter.played, { ...setup, tempers: [plays, rivalName] });
    ends.push(...played.ends.map(({ points }) => points));
    const plans = played.planned.map(({ withHammer, made }) => {
      const plan = withHammer ? 'SCORE TWO' : 'STEAL';
      return { plan, hasHammer: withHammer, made: made[plan] };
    });
    winter = bookMatch(winter, { score: played.score, sets: played.sets }, plans);
    if (winter.billsWait) {
      before.at(-1).toSpend = winter.purse;
      winter = payBills(winter, HABITS[spends](winter));
    }
  }
  return { habit, seed, won: matchesWon(winter), before, ends, earned: winter.results.map((each) => each.earned.total), wins: winter.results.map((each) => (each.won ? 1 : 0)), chips: winter.stones.map((stone) => stone.chips), lightest: Math.min(...winter.stones.map((stone) => stone.mass)), bills: winter.results.map((each) => each.paid) };
}

/** One line a habit, then how far each falls short of the first one on the very same winters. */
export function tell(all) {
  const habits = [...new Set(all.map((each) => each.habit))];
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  const thirdsOf = (mine, of) => [0, 4, 8].map((from) => meanOf(mine.map((each) => sum(of(each).slice(from, from + 4)) / 4)).mean);
  for (const habit of habits) {
    const mine = all.filter((each) => each.habit === habit);
    const perWinter = (of) => meanOf(mine.map(of));
    const wins = [0, 4, 8].map((from) => say(perWinter((each) => sum(each.wins.slice(from, from + 4))), 2));
    console.log(`${habit}: ${mine.length} winters, won ${say(perWinter((each) => each.won), 2)} of 12; by third ${wins.join(' | ')}`);
    console.log(`   chips before a match by third ${thirdsOf(mine, (each) => each.before.map((b) => b.chips)).map((v) => v.toFixed(1)).join(' | ')}; legs ${thirdsOf(mine, (each) => each.before.map((b) => b.legs)).map((v) => v.toFixed(2)).join(' | ')}; earned a match ${thirdsOf(mine, (each) => each.earned).map((v) => v.toFixed(0)).join(' | ')}; lightest ${perWinter((each) => each.lightest).mean.toFixed(1)} kg; floods ${perWinter((each) => each.bills.filter((b) => b?.flood).length).mean.toFixed(1)}, rests ${perWinter((each) => each.bills.filter((b) => b?.rest).length).mean.toFixed(1)}, regrinds ${perWinter((each) => sum(each.bills.map((b) => b?.regrind.length ?? 0))).mean.toFixed(1)}`);
  }
  for (const habit of habits.slice(1)) {
    const pairs = all.filter((each) => each.habit === habit).flatMap((other) => {
      const first = all.find((each) => each.habit === habits[0] && each.seed === other.seed);
      return first ? [[first, other]] : [];
    });
    const ahead = meanOf(pairs.map(([a, b]) => a.won - b.won));
    const late = meanOf(pairs.map(([a, b]) => sum(a.wins.slice(8)) - sum(b.wins.slice(8))));
    console.log(`${habits[0]} ahead of ${habit}: ${say(ahead, 2)} matches a winter, last third ${say(late, 2)}, over ${pairs.length} shared winters: ${Math.abs(ahead.mean) > ahead.margin ? 'clear' : 'CANNOT BE TOLD APART'}`);
  }
}

if (!isMainThread && workerData?.winters) {
  for (const { seed, habit } of workerData.winters) parentPort.postMessage(playWinter(seed, habit));
} else if (isMainThread && process.argv[1]?.endsWith('play-winters.mjs')) {
  const [, , count = 8, wanted = Object.keys(HABITS).join(','), first = 1, file = null] = process.argv;
  const jobs = Array.from({ length: Number(count) }, (_, i) => wanted.split(',').map((habit) => ({ seed: Number(first) + i, habit }))).flat();
  const lanes = Math.min(jobs.length, Number(process.env.LANES) || Math.floor((availableParallelism() * 2) / 3));
  const all = [];
  await Promise.all(Array.from({ length: lanes }, (_, lane) => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { winters: jobs.filter((_, i) => i % lanes === lane) } });
    worker.on('message', (each) => {
      all.push(each);
      if (file) appendFileSync(file, `${JSON.stringify(each)}\n`);
    });
    worker.once('error', reject);
    worker.once('exit', resolve);
  })));
  // In the order asked for, whichever thread was quickest.
  tell(wanted.split(',').flatMap((habit) => all.filter((each) => each.habit === habit)));
}
