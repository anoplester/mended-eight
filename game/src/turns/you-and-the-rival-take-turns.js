// The match as it is played: call a plan, aim, throw, sweep, watch the rival answer, see what decided the
// end. It holds what the screen shows but draws nothing, so a test can play it without a page.
import { SHEET } from '../sheet/sheet-dimensions.js';
import { ICE_DRAG, STEP_SECONDS, copyIce, slideOneStep, slideUntilRest } from '../stones/heavy-stones-slide-and-curl.js';
import { angleToTee, previewPath, thrownSpeed, weightFromPull } from '../shots/drag-sets-line-and-weight.js';
import { distanceToButton, scoreEnd, touchesHouse } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { STONES_PER_END, finishThrow, startMatch, startNextEnd, stonesLeftToPick, teamUp, throwStone } from '../match/five-of-eight-stones-each-end.js';
import { throwByHand } from '../luck/same-seed-same-luck.js';
import { callSweepers, thinkOverShot } from '../rivals/rival-skip-draws-or-takes-out.js';
import { MOST_POINTS, worthOfIce } from '../rivals/read-the-ice-before-the-end-is-over.js';
import { ENDS_BY_HAMMER_SCORE, chanceAfterEnd } from '../hammer/chance-to-win-from-score-ends-and-hammer.js';
import { weighTakeOneOrBlank } from '../hammer/take-one-or-blank-for-the-hammer.js';
import { gradeEnd, isPlanMade, plansOnOffer } from '../plans/each-end-is-graded-against-your-plan.js';
import { whatChipsDoHere } from './what-chips-do-to-this-throw.js';
import { sayWhyUnswept, whatPiecesDoFromHere, whatPiecesDoTo } from './what-loose-chips-do-to-this-throw.js';
import { anotherBeside, besideTheHeld, twoStonesOneAim, weighTheTwo } from './two-stones-one-aim.js';
import { takeUp } from '../stones/choose-which-of-two-stones-to-throw.js';
import { metresApart, resultFromHere } from './what-each-path-means-for-the-end.js';
import { nameThrow, sayWhatItDid } from './say-what-a-throw-did.js';

export const YOU = 0;
export const RIVAL = 1;
/** The long slide runs this much faster, easing to real time between these two places. */
const LONG_SLIDE_PACE = 4;
const EASES_FROM = -11;
const EASED_BY = -6.4;
const READ_THE_CALL_SECONDS = 1.3;
const LOOK_AT_THE_RESULT_SECONDS = 1.6;
const SHOW_A_HARD_HIT_SECONDS = 2.6;
const TRAIL_EVERY_STEPS = 6;
const GAIN_EVERY_STEPS = 24;
const TRACK_EVERY_STEPS = 12;
/** Where the hand rests before you pull: a draw to the rings, so that there is an aim to choose a stone for. */
export const RESTING_PULL = 0.5;
/** Seconds for the sweepers to step in and get their brooms down. */
const BROOMS_DOWN_IN = 0.25;

/** Phases: plan, weighing, choice, aim, thinking, call, slide, look, end, result. */
export function startPlaying({ endsToPlay, hammer = YOU, chips, masses, legs, chipBite, leavesPieces, luck, rivalName = 'The Neighbours', temper = 'full', shaky = [1, 1], onward = 'PLAY AGAIN', opening = null, fillsThePurse = true, now = () => performance.now() }) {
  const game = { match: startMatch(SHEET, { endsToPlay, hammer, chips, masses, legs, chipBite, leavesPieces }), luck, now, rivalName, temper, shaky, onward, opening, fillsThePurse, clock: 0, phase: 'plan', wait: 0, grades: [], swings: [], turn: 1, held: 1, beside: null, hasPulled: false };
  startEnd(game);
  return game;
}

function startEnd(game) {
  Object.assign(game, { phase: 'plan', plan: null, choice: null, chosen: null, pull: 0, line: 0, slide: null, last: null, hardHit: null, call: null, stories: [], lays: [] });
  game.held = stonesLeftToPick(game.match, YOU).reduce((a, b) => (b.chips < a.chips ? b : a)).number;
}

export const isYourTurn = (game) => teamUp(game.match) === YOU;

export function callPlan(game, plan) {
  if (game.phase !== 'plan' || !plansOnOffer(game.match.hammer === YOU).includes(plan)) return;
  game.plan = plan;
  game.planChance = [readBeforeTheEnd(game, planWorth(game))];
  game.winChance = [readBeforeTheEnd(game, winWorth(game))];
  nextTurn(game);
}

function nextTurn(game) {
  game.slide = null;
  game.hardHit = null;
  if (isYourTurn(game)) {
    const left = stonesLeftToPick(game.match, YOU);
    if (!left.some((stone) => stone.number === game.held)) game.held = left[0].number;
    Object.assign(game, { pull: RESTING_PULL, hasPulled: false, beside: null });
    if (game.match.nth === STONES_PER_END) {
      game.phase = 'weighing';
      game.thinker = weighTakeOneOrBlank(game.match, game.luck);
    } else game.phase = 'aim';
  } else {
    game.phase = 'thinking';
    game.thinker = thinkOverShot(game.match, game.luck, { temper: game.temper });
    game.thoughtFor = 0;
  }
}

export function pickStone(game, number) {
  if (['plan', 'weighing', 'choice', 'aim', 'thinking', 'call'].includes(game.phase) && isFree(game, number)) Object.assign(game, takeUp(number, { held: game.held, beside: besideTheHeld(game)?.number ?? null, wanted: game.beside }));
}
const isFree = ({ match }, number) => match.sets[YOU].some((stone) => stone.number === number && !stone.thrown);

/** Hold the stone weighed beside the held one, and the other way round. */
export function swapTheTwo(game) {
  const beside = besideTheHeld(game);
  if (beside !== null) pickStone(game, beside.number);
}
/** Weigh another of your stones beside the held one: stone `number`, or the next one round the rack. */
export function weighBeside(game, number = anotherBeside(game)) {
  if (game.phase === 'aim' && number !== game.held && isFree(game, number)) game.beside = number;
}
export function flipTurn(game) {
  if (game.phase === 'aim') game.turn = -game.turn;
}
export function choose(game, name) {
  if (game.phase !== 'choice') return;
  game.chosen = name;
  game.phase = 'aim';
}
export function setAim(game, { pull = game.pull, line = game.line }) {
  if (game.phase !== 'aim') return;
  game.pull = Math.max(0, Math.min(1, pull));
  game.line = Math.max(-2.2, Math.min(2.2, line));
  game.hasPulled = true;
}
/** Back to where the hand rests, when a pull was too short to throw. */
export function restTheHand(game) {
  if (game.phase === 'aim' && weightFromPull(game.pull) === null) Object.assign(game, { pull: RESTING_PULL, hasPulled: false });
}

/** The path the held stone would take, for the aim line. Null while the pull is too short. */
export const aimedPath = (game) => twoStonesOneAim(game)?.held.path ?? null;

/** What the loose granite in its way does to the throw being aimed, or null. Kept until the aim or the stone changes. */
export function piecesOnTheAim(game) {
  const weight = game.phase === 'aim' ? weightFromPull(game.pull) : null;
  if (weight === null) return null;
  const { chips, mass } = game.match.sets[YOU][game.held - 1];
  const key = [game.match.endNumber, game.match.nth, game.held, game.pull, game.line, game.turn].join();
  if (game.piecesEffect?.key !== key) game.piecesEffect = { key, effect: whatPiecesDoTo(game.match.ice, { chips, mass, speed: weight.speed, angle: angleToTee(SHEET, game.line), turn: game.turn }) };
  return game.piecesEffect.effect;
}

/** Let go. `pullPerSecond` is how fast the hand was still moving. */
export function letGo(game, pullPerSecond = 0) {
  const weight = game.phase === 'aim' ? weightFromPull(game.pull) : null;
  if (weight === null) return;
  const speed = thrownSpeed(weight, pullPerSecond, game.luck() * 2 - 1, game.shaky[YOU]);
  send(game, game.held, { speed, angle: angleToTee(SHEET, game.line), turn: game.turn }, weight);
}

function send(game, number, shot, called) {
  const { match } = game;
  const before = match.ice.stones.map((stone) => ({ ...stone }));
  const { chips, mass } = match.sets[teamUp(match)][number - 1];
  const chipEffect = whatChipsDoHere(match.ice, { ...shot, chips, mass });
  const stone = throwStone(match, number, shot);
  const unswept = pathOf(match.ice);
  const fresh = stone.chips > 0 ? pathOf(freshCopy(match.ice)) : null;
  const piecesEffect = whatPiecesDoFromHere(match.ice);
  game.slide = {
    stone, before, called: called.speed, thrown: shot.speed, zone: called.zone.name, unswept, fresh, chipEffect, piecesEffect, piecesFromTheStart: piecesEffect, whyUnswept: null,
    openStop: stopOnOpenIce(match.ice), gained: null, swept: null, trail: [], track: [{ x: stone.x, y: stone.y }], touch: null, struckGoes: null, ifUnswept: resultFromHere(match), ifSwept: null, heading: { x: 1, y: 0 }, reach: 0, isSwept: false, steps: 0, owed: 0, hits: 0, knocks: [], lostTo: null, orders: null, turned: 0,
  };
  game.phase = 'slide';
}

function freshCopy(ice) {
  const copy = copyIce(ice);
  copy.stones.find((stone) => stone.isThrown).chips = 0;
  return copy;
}

/** Where the moving stone goes from here if nobody sweeps, up to its first touch. */
function pathOf(ice) {
  const trial = copyIce(ice);
  const stone = trial.stones.find((each) => each.isThrown);
  const points = [{ x: stone.x, y: stone.y }];
  for (let step = 1; slideOneStep(trial) && stone.inPlay && !stone.hasTouched; step += 1) if (step % 12 === 0) points.push({ x: stone.x, y: stone.y });
  points.push({ x: stone.x, y: stone.y });
  return points;
}

/** How far the stone would run with nothing in its way: the fair measure of what sweeping adds. */
function stopOnOpenIce(ice) {
  const stone = { ...ice.stones.find((each) => each.isThrown) };
  const open = { ...copyIce(ice), stones: [stone], thrownIndex: 0, aloneUntil: Infinity, sheet: { ...ice.sheet, backLine: 99, halfWidth: 99, farHogLine: -99 } };
  slideUntilRest(open);
  return stone.x;
}

/** Move the game on by `seconds` of real time. `isSweeping` is the player's brooms. */
export function passTime(game, seconds, isSweeping = false, thinkingMs = 9) {
  game.clock += seconds;
  if (game.hardHit) game.hardHit.age += seconds;
  if (game.phase === 'thinking' || game.phase === 'weighing') return think(game, thinkingMs);
  if (game.phase === 'aim') return weighTheTwo(game, thinkingMs);
  if (game.phase === 'slide') return slideOn(game, seconds, isSweeping);
  if (game.phase === 'call' || game.phase === 'look') {
    game.wait -= seconds;
    if (game.wait > 0) return;
    if (game.phase === 'look') afterLook(game);
    else {
      const { call } = game;
      const shot = throwByHand(call, game.luck, game.shaky[RIVAL]);
      send(game, call.number, shot, call.weight);
      game.slide.orders = callSweepers(game.match, game.luck, { temper: game.temper });
    }
  }
}

function think(game, thinkingMs) {
  const until = game.now() + thinkingMs;
  const from = game.now();
  let step;
  do step = game.thinker.next();
  while (!step.done && game.now() < until);
  game.thoughtFor += game.now() - from;
  if (!step.done) return;
  if (game.phase === 'weighing') {
    game.choice = step.value;
    game.phase = step.value === null ? 'aim' : 'choice';
    return;
  }
  game.call = step.value;
  game.phase = 'call';
  game.wait = READ_THE_CALL_SECONDS;
}

function paceAt(stone) {
  if (stone.hasTouched || !stone.inPlay) return 1;
  const eased = Math.max(0, Math.min(1, (stone.x - EASES_FROM) / (EASED_BY - EASES_FROM)));
  return LONG_SLIDE_PACE + (1 - LONG_SLIDE_PACE) * eased;
}

function slideOn(game, seconds, isSweeping) {
  const { slide, match } = game;
  slide.owed += seconds * paceAt(slide.stone);
  while (slide.owed >= STEP_SECONDS) {
    slide.owed -= STEP_SECONDS;
    const sweeping = slide.orders === null ? isSweeping : match.ice.seconds >= slide.orders.from && match.ice.seconds < slide.orders.to;
    const moving = slideOneStep(match.ice, sweeping);
    slide.steps += 1;
    slide.turned += slide.stone.spin * STEP_SECONDS;
    noteSweeping(slide, match);
    noteEvents(game);
    noteWhereItIs(slide);
    if (!moving) return comeToRest(game);
  }
  const down = slide.isSwept ? 1 : -1;
  slide.reach = Math.max(0, Math.min(1, slide.reach + (down * seconds) / BROOMS_DOWN_IN));
}

function noteWhereItIs(slide) {
  const { stone } = slide;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed > 0.02) slide.heading = { x: stone.vx / speed, y: stone.vy / speed };
  if (slide.touch === null && slide.steps % TRACK_EVERY_STEPS === 0) slide.track.push({ x: stone.x, y: stone.y });
}

/** How far across a path is at `x`, or null if it never gets there. */
function acrossAt(path, x) {
  const i = path.findIndex((point) => point.x >= x);
  if (i < 0) return null;
  if (i === 0) return path[0].y;
  const [a, b] = [path[i - 1], path[i]];
  return a.y + ((b.y - a.y) * (x - a.x)) / Math.max(1e-6, b.x - a.x);
}

/**
 * Where the stone first hit another, and how far to the side a fresh stone's line was. If the fresh stone would
 * have stopped or hit something sooner, the gap is the one where its line ends.
 */
export function firstTouch({ stone, fresh, track }) {
  const { x, y } = stone;
  track.push({ x, y });
  if (fresh === null) return { x, y, gap: 0 };
  const there = acrossAt(fresh, x);
  return { x, y, gap: there !== null ? y - there : acrossAt(track, fresh.at(-1).x) - fresh.at(-1).y };
}

function noteSweeping(slide, match) {
  const { ice } = match;
  const swept = ice.sweepStrength > 0;
  // The trail ends at a hit: from there the stone is not led by the brooms.
  if (swept && !slide.isSwept) slide.trail.push([]);
  if (swept && slide.touch === null && (slide.steps % TRAIL_EVERY_STEPS === 0 || !slide.isSwept)) slide.trail.at(-1).push({ x: slide.stone.x, y: slide.stone.y });
  if (swept && !slide.stone.hasTouched && slide.stone.inPlay && slide.steps % GAIN_EVERY_STEPS === 0) {
    slide.gained = Math.max(0, stopOnOpenIce(ice) - slide.openStop);
    slide.swept = pathOf(ice);
    slide.ifSwept = resultFromHere(match);
    // Pushed aside, the pieces ahead do less, or nothing.
    slide.piecesEffect = whatPiecesDoFromHere(ice);
    slide.whyUnswept = slide.ifUnswept.stop && slide.ifSwept.stop ? sayWhyUnswept(slide.piecesFromTheStart, slide.piecesEffect, metresApart(slide.ifSwept, slide.ifUnswept)) : null;
  }
  if (!swept && slide.isSwept && slide.touch === null) slide.piecesEffect = whatPiecesDoFromHere(ice);
  slide.isSwept = swept;
}

function noteEvents(game) {
  const { slide, match } = game;
  for (const event of match.ice.events.splice(0)) {
    if (event.type === 'out') {
      if (event.stone === slide.stone) slide.lostTo = event.reason;
      continue;
    }
    // Closing speeds of every contact of this throw, for the ear.
    slide.knocks.push(event.speed);
    if (event.stones.includes(slide.stone)) {
      slide.hits += 1;
      if (slide.touch === null) {
        slide.touch = firstTouch(slide);
        const struck = event.stones.find((stone) => stone !== slide.stone);
        slide.struckGoes = resultFromHere(match).struck.find(({ team, number }) => team === struck.team && number === struck.number) ?? null;
      }
    }
    if (event.chipped.length === 0) continue;
    const chipped = event.chipped.map(({ team, number, chips }) => ({ team, number, chips })).sort((a, b) => a.team - b.team);
    game.hardHit = { age: 0, speed: event.speed, x: event.x, y: event.y, pieces: event.pieces, chipped, effect: whatAChipDoes(chipped[0].chips, match.chipBite) };
  }
}

/** What the newest chip changes, measured by sliding the same draw with and without it. */
export function whatAChipDoes(chips, chipBite = 1) {
  const [now, before] = [chips, chips - 1].map((count) => {
    const ice = { ...startMatch(SHEET, { chipBite }).ice, sheet: { ...SHEET, backLine: 99, halfWidth: 99, farHogLine: -99 } };
    return previewPath(ice, { chips: count, speed: Math.sqrt(2 * ICE_DRAG * -SHEET.releaseLine), angle: 0, turn: 1 }, 1e9).at(-1);
  });
  return { curlsMore: now.y - before.y, stopsShorter: before.x - now.x };
}

function comeToRest(game) {
  const { match, slide } = game;
  const done = finishThrow(match);
  const story = sayWhatItDid({ thrown: slide.stone, before: slide.before, after: match.ice.stones, hits: slide.hits, lostTo: slide.lostTo, wasPutBack: done.wasPutBack, sheet: SHEET });
  game.stories.push(story);
  game.lays.push({ team: slide.stone.team, number: slide.stone.number, track: slide.track, stones: match.ice.stones.filter((stone) => stone.inPlay).map((stone) => ({ ...stone })) });
  game.last = { ...done, story };
  const nth = done.nth;
  // The end is settled by its last stone, so the score used here is the one before it was added.
  const settled = done.end === null ? match : { ...match, score: match.ends.at(-2)?.score ?? [0, 0] };
  game.planChance.push(worthOfIce(match.ice.stones, nth, match.hammer, SHEET, planWorth(game)));
  game.winChance.push(worthOfIce(match.ice.stones, nth, match.hammer, SHEET, winWorth({ match: settled })));
  game.phase = 'look';
  game.wait = LOOK_AT_THE_RESULT_SECONDS + (game.hardHit ? SHOW_A_HARD_HIT_SECONDS - LOOK_AT_THE_RESULT_SECONDS : 0);
}

function afterLook(game) {
  const { match, last } = game;
  if (last.end === null) return nextTurn(game);
  const grade = gradeEnd(game.plan, YOU, last.end, game.planChance);
  const cause = `${nameThrow(grade.cause)} ${game.stories[grade.cause.nth - 1]}`;
  game.grades.push({ ...grade, cause, measured: measure(match.ice.stones) });
  for (let i = 1; i < game.winChance.length; i += 1) {
    game.swings.push({ endNumber: last.end.endNumber, throw: last.end.throws[i - 1], story: game.stories[i - 1], lay: game.lays[i - 1], moved: game.winChance[i] - game.winChance[i - 1] });
  }
  game.hardHit = null;
  game.slide = null;
  game.phase = 'end';
}

/** The best stones of each side, in metres from the button. */
function measure(stones) {
  return scoreEnd(stones, SHEET).team === null
    ? []
    : stones.filter((stone) => touchesHouse(stone, SHEET)).sort((a, b) => distanceToButton(a) - distanceToButton(b)).slice(0, 3).map((stone) => ({ team: stone.team, number: stone.number, metres: distanceToButton(stone) }));
}

/** From the end card on to the next end, or to the result. */
export function goOn(game) {
  if (game.phase !== 'end') return;
  if (game.match.isOver) {
    game.phase = 'result';
    const top = whatDecidedIt(game);
    game.decided = `${top.endNumber > game.match.endsToPlay ? 'Extra end' : `End ${top.endNumber}`}: ${nameThrow(top.throw).toLowerCase()} ${top.story}.`;
    game.decidedBy = { ...top.lay, isInTheLastEnd: top.endNumber === game.match.endNumber };
    return;
  }
  startNextEnd(game.match);
  startEnd(game);
}

/** The one throw that moved the chance to win the match furthest towards the side that won it. */
function whatDecidedIt({ match, swings }) {
  const won = match.score[YOU] > match.score[RIVAL] ? 1 : -1;
  return swings.reduce((a, b) => (b.moved * won > a.moved * won ? b : a));
}

const everyScore = Array.from({ length: 2 * MOST_POINTS + 1 }, (_, i) => i - MOST_POINTS);
const planWorth = ({ plan, match }) => everyScore.map((points) => (isPlanMade(plan, YOU, { hammer: match.hammer, points }) ? 1 : 0));
const winWorth = ({ match }) => everyScore.map((points) => chanceAfterEnd(match, YOU, points));

/** Before a stone is thrown, the measured table of ends is the best reading there is. */
function readBeforeTheEnd(game, worth) {
  const table = Object.entries(ENDS_BY_HAMMER_SCORE);
  const played = table.reduce((sum, [, count]) => sum + count, 0);
  return table.reduce((sum, [points, count]) => sum + count * worth[Math.max(0, Math.min(2 * MOST_POINTS, Number(points) + MOST_POINTS))], 0) / played;
}
