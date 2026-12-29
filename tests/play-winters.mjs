// Whole winters under different spending habits, same seeds for each habit.
//   node tests/play-winters.mjs <winters> [habit,habit...] [first seed]
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { bookMatch, isWinterOver, matchesWon, nextMatch, payBills, startWinter } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { FLOOD_THE_ICE, REGRIND_ONE_STONE, REST_THE_SWEEPERS } from '../game/src/club/purse-never-pays-for-everything.js';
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

export function playWinter(seed, habit) {
  let winter = startWinter(seed);
  while (!isWinterOver(winter)) {
    const { rivalName, shaky, ...setup } = nextMatch(winter);
    const played = playMatch(seed * 100 + winter.played, { ...setup, tempers: ['full', rivalName], shaky: [1, shaky] });
    const plans = played.planned.map(({ withHammer, made }) => {
      const plan = withHammer ? 'SCORE TWO' : 'STEAL';
      return { plan, hasHammer: withHammer, made: made[plan] };
    });
    winter = bookMatch(winter, { score: played.score, sets: played.sets }, plans);
    if (winter.billsWait) winter = payBills(winter, HABITS[habit](winter));
  }
  return { habit, seed, won: matchesWon(winter), earned: winter.results.reduce((sum, each) => sum + each.earned.total, 0), wins: winter.results.map((each) => (each.won ? 1 : 0)), chips: winter.stones.map((stone) => stone.chips), lightest: Math.min(...winter.stones.map((stone) => stone.mass)), bills: winter.results.map((each) => each.paid) };
}

if (!isMainThread && workerData?.winters) {
  for (const { seed, habit } of workerData.winters) parentPort.postMessage(playWinter(seed, habit));
} else if (isMainThread && process.argv[1]?.endsWith('play-winters.mjs')) {
  const count = Number(process.argv[2] ?? 8);
  const habits = process.argv[3] ? process.argv[3].split(',') : Object.keys(HABITS);
  const first = Number(process.argv[4] ?? 1);
  const jobs = Array.from({ length: count }, (_, i) => habits.map((habit) => ({ seed: first + i, habit }))).flat();
  const lanes = Math.min(jobs.length, Number(process.env.LANES) || Math.floor((availableParallelism() * 2) / 3));
  const all = [];
  await Promise.all(Array.from({ length: lanes }, (_, lane) => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { winters: jobs.filter((_, i) => i % lanes === lane) } });
    worker.on('message', (each) => all.push(each));
    worker.once('error', reject);
    worker.once('exit', resolve);
  })));
  for (const habit of habits) {
    const mine = all.filter((each) => each.habit === habit);
    const mean = (of) => mine.reduce((sum, each) => sum + of(each), 0) / mine.length;
    const thirds = [0, 4, 8].map((from) => mean((each) => each.wins.slice(from, from + 4).reduce((a, b) => a + b)).toFixed(2));
    console.log(`${habit}: won ${mine.reduce((sum, each) => sum + each.won, 0)} of ${12 * mine.length} (by third ${thirds}), earned ${mean((each) => each.earned / 12).toFixed(1)} a match, chips left ${mean((each) => each.chips.reduce((a, b) => a + b)).toFixed(1)}, lightest ${mean((each) => each.lightest).toFixed(1)} kg, floods ${mean((each) => each.bills.filter((b) => b?.flood).length).toFixed(1)}, rests ${mean((each) => each.bills.filter((b) => b?.rest).length).toFixed(1)}, regrinds ${mean((each) => each.bills.reduce((n, b) => n + (b?.regrind.length ?? 0), 0)).toFixed(1)}`);
  }
}
