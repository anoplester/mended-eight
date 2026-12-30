// Plays whole winters with the autopilot, bills paid by need, and keeps how the winter stood before each match:
//   node tests/play-photograph-winters.mjs [first seed] [winters]     prints how each one went
//   node tests/play-photograph-winters.mjs keep 7                     writes winter 7 for the photographs
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { bookMatch, isWinterOver, nextMatch, payBills, startWinter } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { payByNeed } from './pay-by-need.mjs';
import { playTo } from './moments.mjs';

/** The winter as it stood with its bills waiting, after 0, 1, 2 ... matches. */
function playWinter(seed) {
  const stood = [startWinter(seed)];
  while (!isWinterOver(stood.at(-1))) {
    let winter = stood.at(-1);
    if (winter.billsWait) {
      const page = { winter, choice: { regrind: [], flood: false, rest: false } };
      payByNeed(page);
      winter = payBills(winter, page.choice);
    }
    const game = startPlaying({ ...nextMatch(winter), luck: luckFromSeed(seed + winter.played * 7919) });
    playTo(game, { seed: seed + 31 * winter.played, moment: 'result' });
    stood.push(bookMatch(winter, game.match, game.grades.map(({ plan, made }, i) => ({ plan, made, hasHammer: game.match.ends[i].hammer === 0 }))));
  }
  return stood;
}

if (!isMainThread) for (const seed of workerData) parentPort.postMessage({ seed, stood: playWinter(seed) });
else if (process.argv[2] === 'keep') writeFileSync(new URL('./winter-for-the-photographs.json', import.meta.url), `${JSON.stringify(playWinter(Number(process.argv[3])))}\n`);
else {
  const [first = 1, count = 8] = process.argv.slice(2).map(Number);
  const lanes = Math.min(count, Math.floor((availableParallelism() * 2) / 3));
  for (let lane = 0; lane < lanes; lane += 1) {
    new Worker(new URL(import.meta.url), { workerData: Array.from({ length: count }, (_, i) => first + i).filter((_, i) => i % lanes === lane) }).on('message', ({ seed, stood }) => {
      console.log(`winter ${seed}: ${stood.at(-1).results.map(({ won }) => (won ? 'W' : 'L')).join('')}`);
      for (const winter of stood.slice(6, 12)) console.log(`  ${seed} after ${winter.played}: purse ${winter.purse}, legs ${winter.legs}, ice ${winter.iceWear}, chips ${winter.stones.map(({ chips }) => chips).join('')}`);
    });
  }
}
