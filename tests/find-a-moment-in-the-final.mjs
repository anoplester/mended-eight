// Looks for a picture of the final (match 12), with your last stone of an end:
//   choice   end 5 or later, a close score, TAKE ONE and BLANK IT both open
//   decider  the last end: swept you win the match, unswept you do not, with a full house and a chipped stone
//   bank     the last end of the single eight-end match, where stones start fresh, with a stone without chips: pushed through loose granite it wins you the match, unswept it loses on it
//   bend     the same with the brooms up: it bends on the granite, beside its way on clean ice
//   clear    the same with five to seven stones in play, none touching or hiding another, and both rings in the open
// Run by hand:
//   node tests/find-a-moment-in-the-final.mjs choice|decider|clear|bank|bend [first seed] [seeds] [minutes]
// Every stone is really played. At each of your throws several hands are tried from where the match stands, and the
// positions with the most promise are played on. `changesMind` in the answer is the hands that got there, so
// tests/moments.mjs plays the same match again. Each match has a worker of its own, and only what comes out the same
// from a clean start is told. Stops when the minutes are up. LANES=4 uses fewer cores; TELL=1 tells the near misses too;
// STYLE=waits has your side play the ends before in another way.
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { nextMatch, payBills, startWinter } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { oneLongMatch } from '../game/src/club/one-match-of-eight-ends.js';
import { distanceToButton, touchesHouse } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { autopilot, runOn } from './autopilot.mjs';
import { playTo } from './moments.mjs';
import { payByNeed } from './pay-by-need.mjs';

const FINAL = 12;
const LOOKED_AT_LAST = 14;
/** `ends` are looked at when you have the hammer and lead by `lead[0]` to `lead[1]`. `promiseOf` ranks the positions to play on from. */
const SEARCHES = {
  choice: {
    wanted: { moment: 'cover', style: 'waits', keepsChipped: true, stones: 6, apart: 0, needsOtherHardness: false, closeScore: 2, fromEnd: 5 },
    ends: [5, 9], lead: [-2, 2], styles: ['guards', 'waits', 'full'], hands: 9, kept: 4,
    /** Many stones of both sides, but rings that one throw can still empty: without that there is no blank to choose. */
    promiseOf(lying) {
      const inRings = [0, 1].map((team) => lying.filter((stone) => stone.team === team && touchesHouse(stone, SHEET)).length);
      return lying.length - [0, 0, 1.2, 4, 7, 9][Math.min(5, inRings[1])] - 2.5 * inRings[0] + 0.5 * Math.min(...bothSides(lying), 2);
    },
  },
  decider: {
    wanted: { moment: 'decider', style: 'waits', keepsChipped: true, stones: 6, inRings: 3, leastChips: 2 },
    ends: [8, 8], lead: [-2, 1], styles: ['fills', 'full', 'guards'], hands: 12, kept: 6,
    /** As many stones as can be, in or touching the rings, with the button still open and theirs lying closest. */
    promiseOf(lying) {
      const byDistance = [...lying].sort((a, b) => distanceToButton(a) - distanceToButton(b));
      const open = byDistance.length === 0 || (byDistance[0].team === 1 && distanceToButton(byDistance[0]) > 0.4) ? 1.5 : 0;
      return lying.length + 0.6 * lying.filter((stone) => touchesHouse(stone, SHEET)).length + 0.3 * Math.min(...bothSides(lying), 3) + open;
    },
  },
  clear: {
    wanted: { moment: 'decider', style: 'waits', keepsChipped: true, stones: 5, mostStones: 7, inRings: 2, leastChips: 2, clearBy: 0.5 },
    ends: [8, 8], lead: [-2, 1], styles: ['full', 'waits', 'fills', 'guards'], hands: 12, kept: 6, looked: 24, endBefore: 8,
    /** Four to six stones of both sides, well apart, theirs closest and the button open. */
    promiseOf(lying) {
      const byDistance = [...lying].sort((a, b) => distanceToButton(a) - distanceToButton(b));
      const open = byDistance.length > 0 && byDistance[0].team === 1 && distanceToButton(byDistance[0]) > 0.25 ? 2 : 0;
      const close = lying.flatMap((a, i) => lying.slice(i + 1).filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < 0.5)).length;
      return Math.min(lying.length, 6) - 1.5 * Math.max(0, lying.length - 6) - 1.5 * close + 0.5 * Math.min(...bothSides(lying), 2) + open;
    },
  },
};
for (const through of ['bank', 'bend']) {
  SEARCHES[through] = {
    ...SEARCHES.clear, isLong: true,
    wanted: { moment: 'decider', through, style: process.env.STYLE ?? 'full', keepsFresh: true, stones: 4, mostStones: 8, inRings: 2, clearBy: 0.42 },
    mostPieces: 18,
    lead: [-2, 1], styles: ['full', 'waits', 'fills', 'guards'],
    /** As for `clear`, with granite on the way to the button. */
    promiseOf: (lying, pieces) => SEARCHES.clear.promiseOf(lying) + 0.5 * Math.min(5, pieces.filter(({ x, y }) => x > -4.5 && x < -0.3 && Math.abs(y) < 0.8).length) - 0.5 * Math.max(0, pieces.length - 12),
  };
}
// The same as `bank`, in the last end of the first match of a winter: four ends, so few pieces lie there.
SEARCHES.few = {
  ...SEARCHES.bank, isLong: false, isFirst: true, ends: [4, 4], mostPieces: 5, hands: 8, kept: 3, looked: 10, endBefore: 8,
  wanted: { ...SEARCHES.bank.wanted, stones: 4, mostStones: 9, inRings: 1, clearBy: 0.36, mostPieces: 5, shownLater: 1.4 },
  lead: [0, 1],
  /** Pieces on the way in, and no rival stone so near the button that a draw cannot beat it. */
  promiseOf: (lying, pieces) => SEARCHES.clear.promiseOf(lying)
    + (pieces.length > 2 && pieces.filter(({ x, y }) => x > -4.6 && x < -1.4 && Math.abs(y) < 0.8).length > 1 ? 6 : 0)
    - (lying.some((stone) => stone.team === 1 && distanceToButton(stone) < 0.55) ? 4 : 0),
};
const bothSides = (lying) => [0, 1].map((team) => lying.filter((stone) => stone.team === team).length);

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

function tryTheEnd(start, { looked = LOOKED_AT_LAST, wanted, styles, hands, kept: most, promiseOf }, tell, before = []) {
  const { endNumber: end } = start.match;
  let kept = [{ game: start, changesMind: before }];
  for (const nth of [2, 4, 6, 8]) {
    const next = [];
    for (const { game, changesMind } of kept) {
      for (let k = 1; k <= hands; k += 1) {
        const change = { end, nth, seed: 1000 * nth + k, style: styles[k % styles.length] };
        const trial = copyOf(game);
        autopilot(change.seed, { keepsChipped: wanted.keepsChipped, keepsFresh: wanted.keepsFresh, style: change.style }).act(trial);
        runOn(trial);
        next.push({ game: trial, changesMind: [...changesMind, change], worth: promiseOf(trial.match.ice.stones.filter((stone) => stone.inPlay), trial.match.ice.pieces) });
      }
    }
    kept = next.filter(({ game }) => game.match.ice.pieces.length <= (wanted.mostPieces ?? Infinity)).sort((a, b) => b.worth - a.worth).slice(0, nth === 8 ? looked : most);
  }
  for (const { game, changesMind } of kept) {
    const asked = game.phase;
    const near = [];
    const found = playTo(copyOf(game), { ...wanted, near, giveUp: (now) => now.phase !== asked || now.match.nth !== start.match.nth + 8 });
    if (found) tell({ ...found, changesMind });
    else if (process.env.TELL) for (const each of near) tell({ missed: true, ...each, changesMind });
  }
}

function startTheFinal(winter, seed) {
  const page = { winter, choice: { regrind: [], flood: false, rest: false } };
  payByNeed(page);
  const paid = payBills(winter, page.choice);
  return startPlaying({ ...nextMatch(paid), luck: countedLuck(seed + paid.played * 7919) });
}

/** The same match as the page plays at ?seed=<seed> once E is pressed. */
const startTheLongMatch = (seed) => startPlaying({ ...oneLongMatch(seed), luck: countedLuck(seed) });
/** The same match as the page plays first at ?seed=<seed>. */
const startTheFirstMatch = (seed) => startPlaying({ ...nextMatch(startWinter(seed)), luck: countedLuck(seed) });
const startOf = ({ isLong, isFirst }, winter, seed) => (isFirst ? startTheFirstMatch(seed) : isLong ? startTheLongMatch(seed) : startTheFinal(winter, seed));

function searchOneMatch(winter, seed, search, tell) {
  const { wanted, ends, lead, endBefore = 0, mostPieces = Infinity } = search;
  const looked = new Set();
  const isAStart = ({ match, phase }) => {
    const ahead = match.score[0] - match.score[1];
    return phase === 'aim' && match.nth === 2 && match.ice.pieces.length <= mostPieces && match.hammer === 0 && ahead >= lead[0] && ahead <= lead[1];
  };
  const lookAround = (game) => {
    const { match, phase } = game;
    if (match.ice.pieces.length > mostPieces) return true;
    if (endBefore > 0 && match.endNumber === ends[0] - 1 && phase === 'aim' && match.nth <= 2 && !looked.has(match.endNumber)) {
      // Other hands in the end before bring many more matches to a last end worth looking at.
      looked.add(match.endNumber);
      for (let k = 1; k <= endBefore; k += 1) {
        const change = { end: match.endNumber, nth: match.nth, seed: 700 + k, style: search.styles[k % search.styles.length] };
        const trial = copyOf(game);
        const pilot = autopilot(change.seed, { keepsChipped: wanted.keepsChipped, keepsFresh: wanted.keepsFresh, style: change.style });
        while (trial.phase !== 'result' && !(trial.match.endNumber === ends[0] && trial.phase === 'aim')) {
          pilot.act(trial);
          runOn(trial);
        }
        if (isAStart(trial)) tryTheEnd(trial, search, tell, [change]);
      }
    }
    if (match.endNumber < ends[0] || match.endNumber > ends[1] || !isAStart(game) || looked.has(match.endNumber)) return false;
    looked.add(match.endNumber);
    tryTheEnd(game, search, tell);
    return match.endNumber === ends[1];
  };
  const found = playTo(startOf(search, winter, seed), { ...wanted, seed, giveUp: lookAround });
  if (found) tell({ ...found, changesMind: [] });
}

const short = (_, value) => (typeof value === 'number' ? Number(value.toFixed(3)) : value);

/** One job in a new worker, so nothing is remembered from another match. Hands on everything it tells. */
const inANewWorker = (job, hear) =>
  new Promise((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: job });
    worker.on('message', hear);
    worker.on('error', fail);
    worker.on('exit', done);
  });

if (isMainThread) {
  const [which, ...numbers] = process.argv.slice(2);
  if (!(which in SEARCHES)) throw new Error('say which: choice, decider, clear, bank, bend or few');
  const [first = 1, count = 200, minutes = 10] = numbers.map(Number);
  const lanes = Math.min(count, Number(process.env.LANES) || Math.max(1, Math.floor((availableParallelism() * 2) / 3)));
  const stop = setTimeout(() => process.exit(0), minutes * 60000);
  let next = first;
  const runALane = async () => {
    while (next < first + count) {
      const seed = next;
      next += 1;
      const finds = [];
      await inANewWorker({ which, seed }, (found) => {
        if (found.missed || process.env.TELL) console.log(JSON.stringify(found.missed ? found : { unproved: true, ...found }, short));
        if (!found.missed) finds.push(found);
      });
      for (const { changesMind } of finds) await inANewWorker({ which, seed, changesMind }, (again) => console.log(JSON.stringify(again, short)));
      if (process.env.TELL) console.log(JSON.stringify({ seed, found: finds.length }));
    }
  };
  await Promise.all(Array.from({ length: lanes }, runALane));
  clearTimeout(stop);
} else {
  const { which, seed, changesMind } = workerData;
  const winter = JSON.parse(readFileSync(new URL('./winter-for-the-photographs.json', import.meta.url), 'utf8'))[FINAL - 1];
  if (changesMind) {
    const found = playTo(startOf(SEARCHES[which], winter, seed), { ...SEARCHES[which].wanted, seed, changesMind });
    if (found) parentPort.postMessage({ seed, ...found, changesMind });
  } else searchOneMatch(winter, seed, SEARCHES[which], (found) => parentPort.postMessage({ seed, ...found }));
}
