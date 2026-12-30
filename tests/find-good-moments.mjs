// Looks through matches of the photograph winter for moments worth a picture, so the pictures come from real play
// and can be taken again: node tests/find-good-moments.mjs cover|hit|result [first seed] [seeds] [match 9 or 10] [plan to play for]
// and node tests/find-good-moments.mjs play-on 28 plays match 9 out and keeps the winter for match 10.
// Each match starts just as openPhotoWinter starts it in the page.
import { availableParallelism } from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { bookMatch, nextMatch, payBills } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { payByNeed } from './pay-by-need.mjs';
import { playTo } from './moments.mjs';
import { WINTER_FILES } from './photograph-winters.mjs';

const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));

function startPhotoMatch(winter, seed) {
  const page = { winter, choice: { regrind: [], flood: false, rest: false } };
  payByNeed(page);
  const paid = payBills(winter, page.choice);
  return { paid, game: startPlaying({ ...nextMatch(paid), luck: luckFromSeed(seed + paid.played * 7919) }) };
}

/** Plays match 9 of the photograph winter to its end, under the seed of picture 4, and keeps the winter as it stands then. */
function playOnToMatch10(seed) {
  const { paid, game } = startPhotoMatch(read(WINTER_FILES[9]), seed);
  playTo(game, { seed, moment: 'result', keepsChipped: true });
  const plans = game.grades.map(({ plan, made }, i) => ({ plan, made, hasHammer: game.match.ends[i].hammer === 0 }));
  writeFileSync(new URL(WINTER_FILES[10], import.meta.url), `${JSON.stringify(bookMatch({ ...paid, seed }, game.match, plans), null, 1)}\n`);
}

if (isMainThread && process.argv[2] === 'play-on') playOnToMatch10(Number(process.argv[3]));
else if (isMainThread) {
  const [moment = 'cover', first = 1, count = 40, which = 9, playsFor = null] = process.argv.slice(2);
  const lanes = Math.max(1, Math.floor((availableParallelism() * 2) / 3));
  for (let lane = 0; lane < lanes; lane += 1) {
    new Worker(new URL(import.meta.url), { workerData: { moment, which, playsFor, seeds: Array.from({ length: Number(count) }, (_, i) => Number(first) + i).filter((_, i) => i % lanes === lane) } }).on('message', (line) => console.log(line));
  }
} else {
  const { moment, seeds, which, playsFor } = workerData;
  for (const seed of seeds) {
    const found = playTo(startPhotoMatch(read(WINTER_FILES[which]), seed).game, { seed, moment, playsFor, keepsChipped: moment !== 'hit', gap: 0.1, stones: { cover: 6, hit: 5, result: 0 }[moment] });
    if (found) parentPort.postMessage(`${seed} ${JSON.stringify(found)}`);
  }
}
