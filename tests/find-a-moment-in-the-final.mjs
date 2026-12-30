// Looks for a picture of the final: your last stone in end 5 or later of match 12, a close score, both options open.
// Run by hand:
//   node tests/find-a-moment-in-the-final.mjs [first seed] [seeds] [minutes]
// Every stone is really played. At each of your throws several hands are tried from where the match stands, and the
// positions with the most promise are played on. `changesMind` in the answer is the hands that got there, so
// tests/moments.mjs plays the same match again. Stops when the minutes are up. LANES=4 uses fewer cores.
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { nextMatch, payBills } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { touchesHouse } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { autopilot, runOn } from './autopilot.mjs';
import { playTo } from './moments.mjs';
import { payByNeed } from './pay-by-need.mjs';

const FINAL = 12;
const FROM_END = 5;
const CLOSE = 2;
const STONES = 6;
const STYLES = ['guards', 'waits', 'full'];
const HANDS_AT_EACH_THROW = 9;
const POSITIONS_KEPT = 4;
const LOOKED_AT_LAST = 14;
const WANTED = { moment: 'cover', style: 'waits', keepsChipped: true, stones: STONES, apart: 0, needsOtherHardness: false, closeScore: CLOSE, fromEnd: FROM_END };

/** The same luck as ever, but it can be taken up again from where it was. */
function countedLuck(seed, asked = 0) {
  const luck = luckFromSeed(seed);
  for (let i = 0; i < asked; i += 1) luck();
  const next = () => {
    next.asked += 1;
    return luck();
  };
  return Object.assign(next, { seed, asked });
}

const copyOf = ({ luck, now, temper, thinker, ...plain }) => ({ ...structuredClone(plain), luck: countedLuck(luck.seed, luck.asked), now, temper });

/** Many stones of both sides, but rings that one throw can still empty: without that there is no blank to choose. */
function promiseOf({ match }) {
  const lying = match.ice.stones.filter((stone) => stone.inPlay);
  const yours = lying.filter((stone) => stone.team === 0).length;
  const inRings = [0, 1].map((team) => lying.filter((stone) => stone.team === team && touchesHouse(stone, SHEET)).length);
  return lying.length - [0, 0, 1.2, 4, 7, 9][Math.min(5, inRings[1])] - 2.5 * inRings[0] + 0.5 * Math.min(2, yours, lying.length - yours);
}

function tryTheEnd(start, tell) {
  const { endNumber: end } = start.match;
  let kept = [{ game: start, changesMind: [] }];
  for (const nth of [2, 4, 6, 8]) {
    const next = [];
    for (const { game, changesMind } of kept) {
      for (let k = 1; k <= HANDS_AT_EACH_THROW; k += 1) {
        const change = { end, nth, seed: 1000 * nth + k, style: STYLES[k % STYLES.length] };
        const trial = copyOf(game);
        autopilot(change.seed, { keepsChipped: true, style: change.style }).act(trial);
        runOn(trial);
        next.push({ game: trial, changesMind: [...changesMind, change], worth: promiseOf(trial) });
      }
    }
    kept = next.sort((a, b) => b.worth - a.worth).slice(0, nth === 8 ? LOOKED_AT_LAST : POSITIONS_KEPT);
  }
  for (const { game, changesMind } of kept) {
    if (game.phase !== 'choice') continue;
    const found = playTo(copyOf(game), { ...WANTED, giveUp: (now) => now.phase !== 'choice' });
    if (found) tell({ ...found, changesMind });
  }
}

function searchOneMatch(winter, seed, tell) {
  const page = { winter, choice: { regrind: [], flood: false, rest: false } };
  payByNeed(page);
  const paid = payBills(winter, page.choice);
  const looked = new Set();
  const lookAround = (game) => {
    const { match, phase } = game;
    const lead = Math.abs(match.score[0] - match.score[1]);
    if (match.endNumber < FROM_END || phase !== 'aim' || match.nth !== 2 || match.hammer !== 0 || lead > CLOSE || looked.has(match.endNumber)) return false;
    looked.add(match.endNumber);
    tryTheEnd(game, tell);
    return false;
  };
  const game = startPlaying({ ...nextMatch(paid), luck: countedLuck(seed + paid.played * 7919) });
  const found = playTo(game, { ...WANTED, seed, giveUp: lookAround });
  if (found) tell(found);
}

if (isMainThread) {
  const [first = 1, count = 200, minutes = 10] = process.argv.slice(2).map(Number);
  const seeds = Array.from({ length: count }, (_, i) => first + i);
  const lanes = Math.min(count, Number(process.env.LANES) || Math.max(1, Math.floor((availableParallelism() * 2) / 3)));
  const stop = setTimeout(() => process.exit(0), minutes * 60000);
  let open = lanes;
  for (let lane = 0; lane < lanes; lane += 1) {
    const worker = new Worker(new URL(import.meta.url), { workerData: seeds.filter((_, i) => i % lanes === lane) });
    worker.on('message', (line) => console.log(line));
    worker.on('exit', () => {
      open -= 1;
      if (open === 0) clearTimeout(stop);
    });
  }
} else {
  const winter = JSON.parse(readFileSync(new URL('./winter-for-the-photographs.json', import.meta.url), 'utf8'))[FINAL - 1];
  const short = (_, value) => (typeof value === 'number' ? Number(value.toFixed(3)) : value);
  for (const seed of workerData) searchOneMatch(winter, seed, (found) => parentPort.postMessage(JSON.stringify({ seed, ...found }, short)));
}
