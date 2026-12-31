// The rival skip. It tries its ideas on the real ice simulation, keeps the best few, throws those again
// with an ordinary hand's errors, looks at the answer each leaves the other side, and picks the one with
// the best chance to win the match. It knows only what lies on the ice, never where the player aims.
import { CHIPPING_STARTS_AT } from '../shots/drag-sets-line-and-weight.js';
import { copyIce, createStone, releaseStone, settlePieces, slideUntilRest } from '../stones/heavy-stones-slide-and-curl.js';
import { isGuard, removedSafeGuard, scoreEnd, touchesHouse } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { STONES_PER_END, stonesLeftToPick, teamUp } from '../match/five-of-eight-stones-each-end.js';
import { bellLuck, luckFromSeed, throwByHand } from '../luck/same-seed-same-luck.js';
import { chanceAfterEnd } from '../hammer/chance-to-win-from-score-ends-and-hammer.js';
import { isPlanMade } from '../plans/each-end-is-graded-against-your-plan.js';
import { MOST_POINTS, isInFrontOf, worthOfIce } from './read-the-ice-before-the-end-is-over.js';
import { shotsWorthTrying } from './shots-worth-trying.js';

/** What the skip pays, in chance to win: a new chip on its own stone, and using its best stone early. */
const A_CHIP_COSTS = 0.002;
const BEST_STONE_EARLY_COSTS = 0.001;
const TIRED_SWEEPERS_COST = 0.03;
const KEEP_AFTER_CLEAN_TRIES = 14;
const KEEP_ALIKE = 2;
/** A perfect throw hides how hard a chipped stone is to judge, so the first look marks it down. */
const FIRST_LOOK_CHIP_COSTS = 0.004;
const HANDS_TRIED = 6;
const HANDS_TRIED_WITH_THE_LAST_STONE = 24;
const KEEP_FOR_ANSWERS = 6;
const ANSWERS_TRIED = 5;
/** How well a skip reads a stone already moving, when calling the sweepers. */
const READS_SPEED_WITHIN = 0.003;
const READS_LINE_WITHIN = 0.001;

/**
 * Other tempers, used by the balance tests. `likes` adds to the worth of an idea by how the match stands ({ lead, hasHammer, nth }), `wants` to the worth of a final
 * score of the end (points for the hammer side), `bans` rules ideas out. The clubs of the winter have their own.
 */
export const TEMPERS = {
  full: {},
  'never hits': { bans: (idea) => idea.kind === 'take-out' },
  'always hits': { bans: (idea, ideas) => idea.kind !== 'take-out' && ideas.some((each) => each.kind === 'take-out') },
  'draw first': { likes: (idea) => (idea.kind === 'take-out' ? -0.03 : 0) },
  'take-out first': { likes: (idea) => (idea.kind === 'take-out' ? 0.03 : 0) },
  'worn stones first': { likes: (idea, { nth }) => (idea.chips > 0 && nth <= 6 ? 0.03 : 0) },
};

/** The worth of every final score of this end: chance to win the match, or simply the plan being made. */
function worthOfScores(match, team, plan, wants = () => 0) {
  return Array.from({ length: 2 * MOST_POINTS + 1 }, (_, i) => {
    const points = i - MOST_POINTS;
    if (plan === null) return chanceAfterEnd(match, team, points) + wants(points, team === match.hammer);
    return isPlanMade(plan, team, { hammer: match.hammer, points }) ? 1 : 0;
  });
}

/** Throw on a copy of the ice, by the rules. Answers how the stones and the loose granite lie, and the chips the throw cost. */
export function tryShot(ice, stones, team, nth, { chips, mass }, shot) {
  const trial = copyIce({ ...ice, stones });
  const thrown = releaseStone(trial, createStone({ team, chips, mass }), shot);
  slideUntilRest(trial);
  let chipsTaken = thrown.chips - chips;
  if (removedSafeGuard(stones, trial.stones, team, nth, ice.sheet)) return { stones, chipsTaken, wasPutBack: true, granite: { pieces: ice.pieces, firstPieceAt: ice.firstPieceAt } };
  stones.forEach((stone, i) => {
    if (stone.team === team) chipsTaken += trial.stones[i].chips - stone.chips;
  });
  const { pieces, firstPieceAt } = settlePieces(trial);
  return { stones: trial.stones, chipsTaken, wasPutBack: false, granite: { pieces, firstPieceAt } };
}

const exactly = (idea) => ({ speed: idea.weight.speed, angle: idea.angle, turn: idea.turn });
const best = (list, score) => list.reduce((top, each) => (score(each) > score(top) ? each : top));

/** The freshest and the most chipped stone still in the rack. */
function stonesToConsider(match, team) {
  const left = stonesLeftToPick(match, team).sort((a, b) => a.chips - b.chips);
  return left.at(-1).chips > left[0].chips ? [left[0], left.at(-1)] : [left[0]];
}

/**
 * Think over the shot for the side whose turn it is. A generator: it stops after every few simulated
 * throws, so a page can draw between them. Returns the call: { number, weight, angle, turn, words, ... }.
 */
export function* thinkOverShot(match, luck, { temper = 'full', plan = null } = {}) {
  const team = teamUp(match);
  const { nth, hammer, sheet, ice } = match;
  const { bans, likes = () => 0, wants } = typeof temper === 'string' ? TEMPERS[temper] : temper;
  const worth = worthOfScores(match, team, plan, wants);
  const standing = { lead: match.score[team] - match.score[1 - team], hasHammer: team === hammer, nth };
  const lying = ice.stones.filter((stone) => stone.inPlay);
  const picks = stonesToConsider(match, team);
  // Only a stone with no equal left in the rack is worth keeping back.
  const isLastGoodOne = nth < STONES_PER_END - 1 && picks.length > 1 && stonesLeftToPick(match, team).filter((stone) => stone.chips === picks[0].chips).length === 1;
  const read = (after) => worthOfIce(after.stones, nth, hammer, sheet, worth) - A_CHIP_COSTS * after.chipsTaken;
  const price = (idea) => (isLastGoodOne && idea.number === picks[0].number ? -BEST_STONE_EARLY_COSTS : 0) + likes(idea, standing);

  let ideas = shotsWorthTrying(lying, sheet, team, nth, picks, ice.chipBite, ice.pieces);
  if (bans) ideas = ideas.filter((idea) => !bans(idea, ideas));

  let tries = 0;
  for (const idea of ideas) {
    idea.clean = tryShot(ice, lying, team, nth, idea, exactly(idea));
    idea.value = read(idea.clean) + price(idea) - FIRST_LOOK_CHIP_COSTS * idea.chips;
    if ((tries += 1) % 8 === 0) yield;
  }
  let kept = theBestFewOfEachKind(ideas.sort((a, b) => b.value - a.value));

  // Every idea meets the same hands, so a lucky one is never mistaken for a good one.
  const hands = Array.from({ length: nth === STONES_PER_END ? HANDS_TRIED_WITH_THE_LAST_STONE : HANDS_TRIED }, () => Math.floor(luck() * 2 ** 31));
  for (const idea of kept) {
    idea.thrown = [];
    for (const hand of hands) {
      idea.thrown.push(tryShot(ice, lying, team, nth, idea, throwByHand(idea, luckFromSeed(hand))));
      if (idea.thrown.length % 6 === 0) yield;
    }
    idea.value = idea.thrown.reduce((sum, after) => sum + read(after), 0) / hands.length + price(idea);
  }

  if (nth < STONES_PER_END) {
    kept = kept.sort((a, b) => b.value - a.value).slice(0, KEEP_FOR_ANSWERS);
    for (const idea of kept) {
      let sum = 0;
      for (const [i, after] of idea.thrown.slice(0, ANSWERS_TRIED).entries()) {
        sum += worthAfterAnswer(match, team, after, worth, luckFromSeed(hands[i] + 1)) - A_CHIP_COSTS * after.chipsTaken;
        yield;
      }
      idea.value = sum / ANSWERS_TRIED + price(idea);
    }
  }
  const call = best(kept, (idea) => idea.value);
  return { ...call, words: sayCall(call, lying, match, team) };
}

/** The top of the list, but never more than a few versions of the same idea. */
function theBestFewOfEachKind(ranked) {
  const kept = [];
  const alike = new Map();
  for (const idea of ranked) {
    const key = `${idea.kind} ${idea.target?.team} ${idea.target?.number} ${idea.number}`;
    if ((alike.get(key) ?? 0) >= KEEP_ALIKE) continue;
    alike.set(key, (alike.get(key) ?? 0) + 1);
    kept.push(idea);
    if (kept.length === KEEP_AFTER_CLEAN_TRIES) break;
  }
  return kept;
}

/** What the end is worth to `team` once the other side has thrown its best answer, by an ordinary hand. */
function worthAfterAnswer(match, team, { stones, granite }, worth, luck) {
  const { nth, hammer, sheet } = match;
  const ice = match.leavesPieces ? { ...match.ice, ...granite } : match.ice;
  const other = 1 - team;
  const lying = stones.filter((stone) => stone.inPlay);
  const pick = stonesLeftToPick(match, other).reduce((a, b) => (b.chips < a.chips ? b : a));
  const mine = scoreEnd(lying, sheet).counting.filter((stone) => stone.team === team).slice(0, 2);
  const answers = shotsWorthTrying(lying, sheet, other, nth + 1, [pick], ice.chipBite, ice.pieces, true).filter(
    (idea) =>
      (idea.kind === 'draw' && Math.abs(idea.target?.y ?? 0) < 0.6) ||
      (idea.kind === 'take-out' && (mine.includes(idea.target) || (mine.length === 0 && idea.target.x > -2))),
  );
  const read = (after) => worthOfIce(after.stones, nth + 1, hammer, sheet, worth);
  // Every other idea is plenty to find a good answer.
  const tried = answers.filter((_, i) => i % 2 === 0).map((idea) => ({ idea, value: read(tryShot(ice, lying, other, nth + 1, idea, exactly(idea))) }));
  const { idea } = best(tried, (each) => -each.value);
  let sum = 0;
  for (let hand = 0; hand < 3; hand += 1) sum += read(tryShot(ice, lying, other, nth + 1, idea, throwByHand(idea, luck)));
  return sum / 3;
}

/** Run a thinker to its answer without stopping. */
export function finishThinking(thinker) {
  let step = thinker.next();
  while (!step.done) step = thinker.next();
  return step.value;
}

/**
 * Call the sweepers for a stone just released: from which second to which. The skip judges the moving
 * stone by eye, so it can be a little wrong, and it weighs how tired the sweepers will be.
 */
export function callSweepers(match, luck, { plan = null, temper = 'full' } = {}) {
  const team = teamUp(match);
  const { nth, hammer, sheet, ice, before } = match;
  const worth = worthOfScores(match, team, plan, (typeof temper === 'string' ? TEMPERS[temper] : temper).wants);
  const speedSeen = 1 + READS_SPEED_WITHIN * bellLuck(luck);
  const lineSeen = READS_LINE_WITHIN * bellLuck(luck);
  const orders = [[0, 0], [0, 4], [0, 8], [0, 13], [0, 40], [8, 40], [14, 40]].map(([from, to]) => {
    const trial = copyIce(ice);
    const stone = trial.stones.find((each) => each.isThrown);
    const { vx, vy } = stone;
    Object.assign(stone, { vx: speedSeen * (vx - vy * lineSeen), vy: speedSeen * (vy + vx * lineSeen) });
    slideUntilRest(trial, (now) => now.seconds >= from && now.seconds < to);
    const stones = removedSafeGuard(before, trial.stones, team, nth, sheet) ? before : trial.stones;
    const tired = ice.sweeperEnergy - trial.sweeperEnergy;
    return { from, to, value: worthOfIce(stones, nth, hammer, sheet, worth) - TIRED_SWEEPERS_COST * tired };
  });
  return best(orders, (order) => order.value);
}

/** The call in a few plain words, said to the player. */
function sayCall(call, lying, match, team) {
  const { sheet, nth, hammer } = match;
  const now = scoreEnd(lying, sheet);
  if (nth === STONES_PER_END) {
    const end = scoreEnd(call.clean.stones, sheet);
    if (end.team === null) return 'Blanking to keep the hammer';
    if (end.team === hammer && end.points === 1) return 'Taking the one point';
  }
  if (call.kind === 'take-out') {
    const how = call.weight.speed >= CHIPPING_STARTS_AT ? 'hard' : 'softly';
    if (isGuard(call.target, sheet)) return `Clearing your guard, ${how}`;
    if (now.team !== team && call.target === now.counting[0]) return `Taking out your best stone, ${how}`;
    return `Taking out your stone, ${how}`;
  }
  if (call.kind === 'freeze') return 'Freezing to your stone';
  if (call.kind === 'through') return 'Throwing this one away';
  if (call.kind === 'guard') return call.target !== null ? 'Guarding our stone' : 'Putting up a guard';
  const lands = call.clean.stones.at(-1);
  if (lands.inPlay && lying.some((stone) => isGuard(stone, sheet) && isInFrontOf(stone, lands))) return 'Drawing around the guard';
  return lands.inPlay && touchesHouse(lands, sheet) ? 'Drawing into the house' : 'Coming up short, in front';
}
