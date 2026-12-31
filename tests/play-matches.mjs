// Plays whole matches skip against skip, split over worker threads. Used by the balance runs.
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { holdOfPieces } from '../game/src/stones/loose-chips-bend-the-next-stone.js';
import { luckFromSeed, throwByHand } from '../game/src/luck/same-seed-same-luck.js';
import { finishThrow, startMatch, startNextEnd, stonesLeftToPick, teamUp, throwStone } from '../game/src/match/five-of-eight-stones-each-end.js';
import { callSweepers, finishThinking, thinkOverShot } from '../game/src/rivals/rival-skip-draws-or-takes-out.js';
import { weighTakeOneOrBlank } from '../game/src/hammer/take-one-or-blank-for-the-hammer.js';
import { CLUBS } from '../game/src/rivals/eight-clubs-play-eight-ways.js';
import { shotsWorthTrying } from '../game/src/rivals/shots-worth-trying.js';
import { isPlanMade, plansOnOffer } from '../game/src/plans/each-end-is-graded-against-your-plan.js';
import { signsOnTheIce, stonesInHouse } from '../game/src/rivals/read-the-ice-before-the-end-is-over.js';

const sum = (list) => list.reduce((a, b) => a + b, 0);

function randomIdea(match, team, luck) {
  const pick = stonesLeftToPick(match, team)[0];
  const ideas = shotsWorthTrying(match.ice.stones, SHEET, team, match.nth, [pick], match.ice.chipBite, match.ice.pieces);
  const kinds = [...new Set(ideas.map((idea) => idea.kind))].filter((kind) => kind !== 'through');
  const kind = kinds[Math.floor(luck() * kinds.length)];
  const some = ideas.filter((idea) => idea.kind === kind);
  return some[Math.floor(luck() * some.length)];
}

/** One seeded match. `tempers`, `chips` and `plans` are per side. */
export function playMatch(seed, { tempers = ['full', 'full'], chips, plans = [null, null], hammer = seed % 2, explores = 0, weighsHammer = false, masses, legs, chipBite, endsToPlay, shaky = [1, 1], leavesPieces, comparesCalls = false } = {}) {
  let drawn = 0;
  const source = luckFromSeed(seed * 7919 + 13);
  const luck = () => {
    drawn += 1;
    return source();
  };
  /** The same luck again from after its first `skipped` numbers. */
  const luckAgain = (skipped) => {
    const again = luckFromSeed(seed * 7919 + 13);
    for (let i = 0; i < skipped; i += 1) again();
    return again;
  };
  const pieces = { throws: 0, lying: 0, otherShot: 0, otherWeightOrLine: 0, crossed: 0, pushed: 0, atTheEnd: 0 };
  const match = startMatch(SHEET, { endsToPlay, hammer, chips, masses, legs, chipBite, leavesPieces });
  const temperOf = (temper) => CLUBS.find((club) => club.name === temper)?.temper ?? temper;
  const kinds = [{}, {}];
  const picks = { fresh: 0, chipped: 0 };
  const signs = [];
  const choices = [];
  let slowest = 0;
  while (true) {
    const team = teamUp(match);
    const plan = plansOnOffer(match.hammer === team).includes(plans[team]) ? plans[team] : null;
    const side = { temper: temperOf(tempers[team]), plan };
    if (weighsHammer && match.nth === 10) {
      const choice = finishThinking(weighTakeOneOrBlank(match, luckFromSeed(seed + match.endNumber)));
      choices.push(choice && { ...choice, endNumber: match.endNumber, lead: match.score[team] - match.score[1 - team] });
    }
    const drawnBefore = drawn;
    const began = performance.now();
    // An exploring skip throws a random idea now and then, so the tables learn what its habits would hide.
    const call = luck() < explores ? randomIdea(match, team, luck) : finishThinking(thinkOverShot(match, luck, side));
    slowest = Math.max(slowest, performance.now() - began);
    pieces.throws += 1;
    if (match.ice.pieces.length > 0) pieces.lying += 1;
    if (comparesCalls && match.ice.pieces.length > 0) {
      // The same skip with the same luck, and only the granite lying there now taken away.
      const clean = finishThinking(thinkOverShot({ ...match, ice: { ...match.ice, pieces: [], firstPieceAt: Infinity } }, luckAgain(drawnBefore + 1), side));
      const isSame = (...names) => names.every((name) => call[name] === clean[name]);
      if (!isSame('kind', 'target', 'turn', 'number')) pieces.otherShot += 1;
      else if (!isSame('angle') || call.weight.speed !== clean.weight.speed) pieces.otherWeightOrLine += 1;
    }
    kinds[team][call.kind] = (kinds[team][call.kind] ?? 0) + 1;
    const left = stonesLeftToPick(match, team).map((stone) => stone.chips);
    if (Math.max(...left) > Math.min(...left)) picks[call.chips > Math.min(...left) ? 'chipped' : 'fresh'] += 1;
    throwStone(match, call.number, throwByHand(call, luck, shaky[team]));
    const order = callSweepers(match, luck, side);
    const lay = match.ice.pieces;
    const thrown = match.ice.stones.find((stone) => stone.isThrown);
    let isCrossing = false;
    slideUntilRest(match.ice, (now) => now.seconds >= order.from && now.seconds < order.to, (now) => (isCrossing ||= thrown.inPlay && holdOfPieces(now, thrown.x, thrown.y) > 0.2));
    if (isCrossing) pieces.crossed += 1;
    if (match.ice.pieces !== lay) pieces.pushed += 1;
    const { hammer: withHammer, nth, endNumber } = match;
    const done = finishThrow(match);
    if (nth < 10) signs.push({ endNumber, nth, signs: signsOnTheIce(match.ice.stones, withHammer, SHEET), inHouse: Math.min(3, stonesInHouse(match.ice.stones, SHEET)) });
    if (done.end !== null) {
      if (match.isOver || match.endNumber >= match.endsToPlay + 8) break;
      startNextEnd(match);
    }
  }
  // How each end came out against every plan side 0 could have called.
  const planned = match.ends.map((end) => {
    const points = end.team === null ? 0 : end.team === end.hammer ? end.points : -end.points;
    return { withHammer: end.hammer === 0, made: Object.fromEntries(plansOnOffer(end.hammer === 0).map((plan) => [plan, isPlanMade(plan, 0, { hammer: end.hammer, points })])) };
  });
  return {
    planned,
    choices,
    sets: match.sets,
    winner: match.score[0] === match.score[1] ? null : match.score[0] > match.score[1] ? 0 : 1,
    score: match.score,
    ends: match.ends.map((end) => ({ hammer: end.hammer, points: end.team === null ? 0 : end.team === end.hammer ? end.points : -end.points })),
    chipsTaken: match.sets.map((set) => sum(set.map((stone) => stone.chips - stone.chipsBefore))),
    kinds,
    picks,
    pieces: { ...pieces, atTheEnd: match.ice.pieces.length },
    signs,
    slowest,
  };
}

/** Play seeds `first` to `first + count - 1` side by side, leaving a third of the processor free. */
export async function playMatches(count, setup = {}, first = 1) {
  const lanes = Math.max(1, Math.min(count, Number(process.env.LANES) || Math.floor((availableParallelism() * 2) / 3)));
  const lots = await Promise.all(
    Array.from({ length: lanes }, (_, lane) => {
      const seeds = Array.from({ length: count }, (_, i) => first + i).filter((_, i) => i % lanes === lane);
      return new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { seeds, setup } });
        worker.once('message', resolve);
        worker.once('error', reject);
      });
    }),
  );
  return lots.flat();
}

if (!isMainThread && workerData?.seeds && workerData.setup) {
  parentPort.postMessage(workerData.seeds.map((seed) => playMatch(seed, workerData.setup)));
}
