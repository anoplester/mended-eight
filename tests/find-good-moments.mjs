// Looks through matches of the photograph winter for moments worth a picture, so the pictures come from real play
// and can be taken again: node tests/find-good-moments.mjs cover|hit|result <match 2 to 12> [first seed] [seeds] [plans to play for, or ""] [style]
// Each match starts just as openPhotoWinter starts it in the page. Set TELL=1 to see the near misses too.
import { availableParallelism } from 'node:os';
import { readFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { nextMatch, payBills } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { payByNeed } from './pay-by-need.mjs';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { touchesHouse } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';
import { playTo } from './moments.mjs';

/** The two options differ most in end 2 with nothing scored yet: hundreds of moments looked at say so. Other matches are dropped at once. */
const cannotBeACover = ({ match }) => match.endNumber > 2 || (match.endNumber === 2 && (match.hammer !== 0 || match.score[0] !== match.score[1]));

/** At your second, third and fourth stone, this many other hands are tried. */
const HANDS_TRIED = { 4: 30, 6: 24, 8: 16 };
/** Few enough stones in the rings that a blank can still be done. */
function isPromising(stones) {
  const lying = stones.filter((stone) => stone.inPlay);
  return lying.filter((stone) => touchesHouse(stone, SHEET)).length <= 2;
}

/** Luck that knows how often it was asked, so a match can be copied in the middle. */
function countedLuck(seed, asked = 0) {
  const luck = luckFromSeed(seed);
  for (let i = 0; i < asked; i += 1) luck();
  const next = () => {
    next.asked += 1;
    return luck();
  };
  return Object.assign(next, { seed, asked });
}

/** The same match at the same moment, to be played on another way. */
function copyOf({ luck, now, temper, thinker, ...plain }) {
  return { ...structuredClone(plain), luck: countedLuck(luck.seed, luck.asked), now, temper };
}

if (isMainThread) {
  const [moment = 'cover', which = 10, first = 1, count = 40, playsFor = '', style = 'full'] = process.argv.slice(2);
  const lanes = Number(process.env.LANES) || Math.max(1, Math.floor((availableParallelism() * 2) / 3));
  const seeds = Array.from({ length: Number(count) }, (_, i) => Number(first) + i);
  for (let lane = 0; lane < lanes; lane += 1) {
    new Worker(new URL(import.meta.url), { workerData: { moment, which, playsFor, style, seeds: seeds.filter((_, i) => i % lanes === lane) } }).on('message', (line) => console.log(line));
  }
} else {
  const { moment, seeds, which, style } = workerData;
  const playsFor = workerData.playsFor || null;
  const winters = JSON.parse(readFileSync(new URL('./winter-for-the-photographs.json', import.meta.url), 'utf8'));
  const say = (what, seed, it) => parentPort.postMessage(`${what} match ${which} seed ${seed} ${playsFor ?? ''} ${style} ${JSON.stringify(it, (_, value) => (typeof value === 'number' ? Number(value.toFixed(2)) : value))}`);
  for (const seed of seeds) {
    const page = { winter: winters[which - 1], choice: { regrind: [], flood: false, rest: false } };
    payByNeed(page);
    const paid = payBills(page.winter, page.choice);
    const game = startPlaying({ ...nextMatch(paid), luck: countedLuck(seed + paid.played * 7919) });
    const near = [];
    const wanted = { moment, playsFor, style, near, apart: 0.1, keepsChipped: moment !== 'hit', gap: 0.1, stones: { cover: 6, hit: 5, result: 0 }[moment] };
    const looked = new Set();
    // Stop at your middle stones of an end that could still give the picture, and see what other throws would lead to.
    const lookAround = (now) => {
      const { match, phase } = now;
      if (cannotBeACover(now)) return true;
      if (phase !== 'aim' || match.hammer !== 0 || match.endNumber !== 2 || !(match.nth in HANDS_TRIED) || looked.has(match.nth) || !isPromising(match.ice.stones)) return false;
      looked.add(match.nth);
      for (let k = 1; k <= HANDS_TRIED[match.nth]; k += 1) {
        const changesMind = { end: match.endNumber, nth: match.nth, seed: 1000 * match.nth + k };
        const nearby = [];
        const isPast = ({ match: { endNumber }, phase: at }) => endNumber > changesMind.end || at === 'end';
        const found = playTo(copyOf(now), { ...wanted, seed, near: nearby, giveUp: isPast, changesMind });
        if (process.env.TELL) for (const each of nearby) say('near', seed, { ...each, changesMind });
        if (found) say('FOUND', seed, { ...found, changesMind });
      }
      return false;
    };
    const found = playTo(game, { ...wanted, seed, giveUp: moment === 'cover' ? lookAround : undefined });
    if (process.env.TELL) for (const each of near) say('near', seed, each);
    if (found) say('FOUND', seed, found);
  }
}
