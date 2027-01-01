// What each of the two stones in question would do with the throw being aimed: the real way it goes on the ice as it lies, and
// how often it does what is asked when an ordinary hand throws it. No sweeping, no formula, and the match's own luck is not touched.
import { chanceFrom, nextBeside, stoneBeside, throwEachStone, whichIsBetter, wouldDoTheSame } from '../stones/choose-which-of-two-stones-to-throw.js';
import { roughnessFrom } from '../stones/chipped-stones-curl-more.js';
import { STONE_RADIUS } from '../stones/struck-stones-take-the-weight.js';
import { luckFromSeed, throwByHand } from '../luck/same-seed-same-luck.js';
import { stonesLeftToPick, teamUp } from '../match/five-of-eight-stones-each-end.js';
import { tryShot } from '../rivals/rival-skip-draws-or-takes-out.js';
import { isGuard, scoreEnd } from '../rules/closest-stones-score-and-pass-the-hammer.js';
import { nameOfWeight } from '../shots/curling-names-for-the-weight.js';
import { angleToTee, previewPath, weightFromPull } from '../shots/drag-sets-line-and-weight.js';

/** The one question asked of both stones. Each looks at how the stones lie after the throw, by the rules; `thrown` is null if it was taken back. */
export const QUESTIONS = {
  front: { words: 'CHANCE TO STAY IN FRONT', isDone: (stones, thrown, team, sheet) => thrown !== null && isGuard(thrown, sheet) },
  closest: { words: 'CHANCE TO LIE CLOSEST', isDone: (stones, thrown, team, sheet) => scoreEnd(stones, sheet).team === team },
};
export const questionFor = (weight) => (nameOfWeight(weight.speed) === 'GUARD' ? QUESTIONS.front : QUESTIONS.closest);

/** One real throw of `stone` by hand number `hand`, by the rules, unswept. Answers whether it did what `question` asks. */
export function throwOnce(match, aim, question, stone, hand, shaky = 1) {
  const { ice, sheet, nth } = match;
  const lying = ice.stones.filter((each) => each.inPlay);
  const { chips, mass } = stone;
  const shot = throwByHand({ ...aim, roughness: roughnessFrom(chips) * ice.chipBite }, luckFromSeed(hand), shaky);
  const after = tryShot(ice, lying, teamUp(match), nth, { chips, mass }, shot);
  return question.isDone(after.stones, after.wasPutBack ? null : after.stones.at(-1), teamUp(match), sheet);
}

/** The same hands for both stones, and other ones for every throw of the match. */
const firstHand = ({ endNumber, nth }) => 1e6 * endNumber + 1e4 * nth;

const aimOf = ({ pull, line, turn, match }) => {
  const weight = weightFromPull(pull);
  return weight && { weight, angle: angleToTee(match.sheet, line), turn };
};

/** How a way ends: 'stops' by itself, 'touches' another stone, or 'leaves' the ice. */
export function howItEnds({ x, y }, { stones, sheet }) {
  if (stones.some((stone) => stone.inPlay && Math.hypot(stone.x - x, stone.y - y) < 2 * STONE_RADIUS + 1e-4)) return 'touches';
  return Math.abs(y) + STONE_RADIUS >= sheet.halfWidth || x - STONE_RADIUS > sheet.backLine || x - STONE_RADIUS <= sheet.farHogLine ? 'leaves' : 'stops';
}

/** All that is known about the aim as it is this moment. Any change of aim starts an empty page, so nothing old can be read from it. */
function pageOf(game) {
  const { match, pull, line, turn } = game;
  const key = [match.endNumber, match.nth, pull, line, turn].join();
  if (game.weighed?.key !== key || game.weighed.match !== match) game.weighed = { key, match, aim: aimOf(game), ways: new Map(), answers: new Map(), isStill: false, thinker: null, thinksOf: '' };
  return game.weighed;
}

function wayOf(game, { number, chips, mass }) {
  const { aim, ways } = pageOf(game);
  if (!ways.has(number)) {
    const path = previewPath(game.match.ice, { chips, mass, speed: aim.weight.speed, angle: aim.angle, turn: aim.turn });
    ways.set(number, { path, ends: howItEnds(path.at(-1), game.match.ice) });
  }
  return ways.get(number);
}

const theHeld = ({ match, held }) => match.sets[0][held - 1];
const wouldDiffer = (game, other) => !wouldDoTheSame(theHeld(game), other, [theHeld(game), other].some((stone) => wayOf(game, stone).ends === 'touches'));

/** The stone weighed beside the held one while there is an aim: { number, differs }. One that would do just the same is only there if you asked for it. */
export function besideTheHeld(game) {
  if (game.phase !== 'aim' || pageOf(game).aim === null) return null;
  const other = stoneBeside(stonesLeftToPick(game.match, 0), theHeld(game), game.beside);
  if (other === null) return null;
  const differs = wouldDiffer(game, other);
  return differs || other.number === game.beside ? { number: other.number, differs } : null;
}

/** The next stone round the rack that would do anything else than the held one, or null. */
export function anotherBeside(game) {
  const now = besideTheHeld(game);
  return now && nextBeside(stonesLeftToPick(game.match, 0).filter((stone) => wouldDiffer(game, stone)), game.held, now.number);
}

/**
 * While you aim: { question, held, beside, better }. `held` and `beside` are each { number, path, ends, chance }, the chance null until it is
 * worked out for this very aim. `beside` is null when it would do the same as the held one. `better` is the number of the
 * stone that is plainly better, or null. Null altogether while there is no aim.
 */
export function twoStonesOneAim(game) {
  if (game.phase !== 'aim') return null;
  const { aim, answers } = pageOf(game);
  if (aim === null) return null;
  const set = game.match.sets[0];
  const tell = (stone) => ({ number: stone.number, ...wayOf(game, stone), chance: answers.has(stone.number) ? chanceFrom(answers.get(stone.number)) : null });
  const held = theHeld(game);
  const other = besideTheHeld(game);
  const beside = other?.differs ? tell(set[other.number - 1]) : null;
  const lead = beside && answers.has(held.number) && answers.has(other.number) ? whichIsBetter(answers.get(held.number), answers.get(other.number)) : 0;
  return { question: questionFor(aim.weight), held: tell(held), beside, better: lead === 0 ? null : lead > 0 ? held.number : other.number };
}

/** Work on the chances for `ms` of real time. It waits until the hand has held still for a frame: an aim on its way somewhere is not worth it. */
export function weighTheTwo(game, ms) {
  const page = pageOf(game);
  const two = twoStonesOneAim(game);
  if (two === null) return;
  if (!page.isStill) {
    page.isStill = true;
    return;
  }
  const missing = [two.held, two.beside].filter((each) => each && each.chance === null).map(({ number }) => number);
  if (missing.length === 0) return;
  const thinksOf = [...missing].sort().join();
  if (page.thinksOf !== thinksOf) {
    const from = firstHand(game.match);
    page.thinksOf = thinksOf;
    page.numbers = missing;
    page.thinker = throwEachStone(missing.map((number) => game.match.sets[0][number - 1]), (stone, hand) => throwOnce(game.match, page.aim, two.question, stone, from + hand, game.shaky[0]));
  }
  const until = game.now() + ms;
  let step;
  do step = page.thinker.next();
  while (!step.done && game.now() < until);
  if (step.done) step.value.forEach((answers, i) => page.answers.set(page.numbers[i], answers));
}
