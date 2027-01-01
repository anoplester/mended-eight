// Three moments of real play worth a picture, found by playing seeded matches of the photograph winter, and played to again:
// 'choose' two stones with clearly different ends and chances, 'impact' your hard hit as it lands, 'last' your last stone of a
// close end on its way to a hit, with the brooms deciding. Alone it looks for them; the page uses playToMoment for the pictures.
//   node tests/moments-of-two-stones.mjs <match 2 to 12> <first seed> <seeds> [seconds] [style] [no]   (no: without looking at the two stones, which is faster)
import { nextMatch, payBills } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { removedSafeGuard, scoreEnd } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';
import { DRAWN_RADIUS } from '../game/src/screen/bigger-stones-that-touch-truly.js';
import { ringOf } from '../game/src/screen/two-paths-with-numbered-rings.js';
import { shotsWorthTrying } from '../game/src/rivals/shots-worth-trying.js';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { nameOfWeight } from '../game/src/shots/curling-names-for-the-weight.js';
import { pullForWeight } from '../game/src/shots/drag-sets-line-and-weight.js';
import { copyIce, createStone, releaseStone, slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { twoStonesOneAim, weighTheTwo } from '../game/src/turns/two-stones-one-aim.js';
import { sayWhatItMeans } from '../game/src/turns/what-each-path-means-for-the-end.js';
import { flipTurn, letGo, passTime, pickStone, setAim, startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { autopilot, runOn } from './autopilot.mjs';
import { payByNeed } from './pay-by-need.mjs';

const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lying = ({ match }) => match.ice.stones.filter((stone) => stone.inPlay);
const standing = ({ match, rivalName }) => ({ end: match.endNumber, of: match.endsToPlay, nth: match.nth, score: [...match.score], hammer: match.hammer, club: rivalName });
const sides = (stones) => [0, 1].map((team) => stones.filter((stone) => stone.team === team).length);

/** The brooms go down as the stone comes into view. */
const SWEPT_FROM = -8;

/** Two rings apart from each other, and lying where no stone lies now, are the easiest to see. */
const ringsToSee = ([swept, unswept], stones) => (swept && unswept ? 2 * Math.min(1.5, apart(swept, unswept)) + [swept, unswept].filter((stop) => stones.every((stone) => apart(stone, stop) >= 2 * DRAWN_RADIUS)).length : 0);

/**
 * Your last stone of an end: of the hits a player could call, with any free stone, the one that the brooms decide most, each slid for
 * real with them and without. Null when they decide none.
 */
function hitTheBroomsDecide(game) {
  const { match } = game;
  const free = match.sets[0].filter((stone) => !stone.thrown).sort((a, b) => a.chips - b.chips);
  const stones = lying(game);
  const slide = (held, shot, isSwept) => {
    const ice = copyIce({ ...match.ice, stones });
    [ice.sweeperEnergy] = match.sweeperEnergy;
    const stone = releaseStone(ice, createStone({ ...held, team: 0 }), shot);
    const seconds = [];
    slideUntilRest(ice, (now) => {
      const sweeps = isSwept && stone.x >= SWEPT_FROM && !stone.hasTouched;
      if (sweeps) seconds.push(now.seconds);
      return sweeps;
    });
    const { team, points } = scoreEnd(removedSafeGuard(stones, ice.stones, 0, match.nth, SHEET) ? stones : ice.stones, SHEET);
    return { yours: team === null ? 0 : team === 0 ? points : -points, stop: stone.inPlay ? { x: stone.x, y: stone.y } : null, seconds };
  };
  const found = [];
  for (const held of [free[0], free.at(-1)]) for (const idea of shotsWorthTrying(stones, SHEET, 0, match.nth, [held], match.ice.chipBite, match.ice.pieces)) {
    if (idea.kind !== 'take-out' || idea.target.team !== 1) continue;
    const shot = (slip) => ({ speed: idea.weight.speed * (1 + slip), angle: idea.angle, turn: idea.turn });
    const [swept, unswept] = [slide(held, shot(0), true), slide(held, shot(0), false)];
    // And the ice's own small luck must not change it.
    if (swept.yours < 1 || unswept.yours >= swept.yours || ![-0.002, 0.002].every((slip) => slide(held, shot(slip), true).yours === swept.yours && slide(held, shot(slip), false).yours === unswept.yours)) continue;
    found.push({ held, idea, seconds: swept.seconds, rank: swept.yours - unswept.yours + (unswept.yours < 0 ? 2 : 0) + ringsToSee([swept.stop, unswept.stop], stones) });
  }
  return found.reduce((a, b) => (a === null || b.rank > a.rank ? b : a), null);
}

/** The two stones and their chances, as the page shows them for the aim set now. */
function lookAtTheTwo(game) {
  for (let i = 0; i < 2; i += 1) weighTheTwo(game, 1e9);
  const { held, beside, better, question } = twoStonesOneAim(game);
  const stones = lying(game);
  if (!beside) return null;
  const rings = [held, beside].map((each) => ringOf(each, stones));
  const tell = ({ number, chance, ends }) => ({ number, chance, ends, chips: game.match.sets[0][number - 1].chips });
  return { ...standing(game), question: question.words, called: nameOfWeight(game.weighed.aim.weight.speed), held: tell(held), beside: tell(beside), better, ringsApart: apart(...rings), rings, stones: sides(stones), clear: Math.min(...stones.flatMap((stone) => rings.map((ring) => apart(stone, ring)))) };
}

/** Right at the hit: your stone against a rival's, granite flying, and where the struck one is bound. */
function lookAtTheHit(game) {
  const { slide, hardHit } = game;
  const way = slide.struckGoes;
  if (way === null || way.team !== 1 || hardHit === null) return null;
  const stones = lying(game);
  return { ...standing(game), chipped: hardHit.chipped, speed: hardHit.speed, called: nameOfWeight(slide.called), chips: slide.stone.chips, isPlain: slide.fresh === null, goes: apart(way.points[0], way.points.at(-1)), stop: way.stop, at: [hardHit.x, hardHit.y], stones: sides(stones), near: Math.min(...stones.filter((stone) => stone !== slide.stone && !(stone.team === way.team && stone.number === way.number)).map((stone) => apart(stone, slide.stone))) };
}

/** Your last stone, before it touches anything: what it would come to swept and unswept. */
function lookAtTheLast(game) {
  const { slide, match } = game;
  if (!slide.ifSwept || !slide.isSwept) return null;
  const [swept, unswept] = [slide.ifSwept, slide.ifUnswept];
  const stones = lying(game);
  return { ...standing(game), called: nameOfWeight(slide.called), at: slide.stone.x, swept: sayWhatItMeans(swept, match), unswept: sayWhatItMeans(unswept, match), struck: swept.struck.length, decisive: Boolean(swept.decisive), stops: [swept.stop, unswept.stop], seen: ringsToSee([swept.stop, unswept.stop], stones), stones: sides(stones), isOffered: game.choice !== null, chips: slide.stone.chips };
}

/**
 * Plays `game` with the autopilot of `seed` and shows each such moment to `take(kind, told)`. It ends at the first one taken, with
 * the match standing just there; otherwise at the result, answering null.
 */
export function playThrough(game, { seed, style = 'full', lastAt = -3.9, hits = true, looks = true }, take) {
  const pilot = autopilot(seed, { style });
  while (game.phase !== 'result') {
    if (game.phase !== 'aim') {
      pilot.act(game);
      runOn(game);
      continue;
    }
    pilot.aim(game);
    const two = looks ? lookAtTheTwo(game) : null;
    if (two && take('choose', two)) return two;
    const isLast = game.match.nth === 10;
    const decided = isLast && hits && Math.abs(game.match.score[0] - game.match.score[1]) <= 1 ? hitTheBroomsDecide(game) : null;
    if (decided) {
      const { held, idea, seconds } = decided;
      pickStone(game, held.number);
      if (game.turn !== idea.turn) flipTurn(game);
      setAim(game, { pull: pullForWeight(idea.weight), line: Math.tan(idea.angle) * -SHEET.releaseLine });
      letGo(game, 0);
      game.slide.orders = { from: seconds[0], to: seconds.at(-1) + 1 };
    } else pilot.release(game);
    if (isLast) {
      runOn(game, ({ phase, slide }) => phase !== 'slide' || slide.touch !== null || slide.stone.x > lastAt, 0.01);
      const last = game.phase === 'slide' && game.slide.touch === null ? lookAtTheLast(game) : null;
      if (last && take('last', last)) return last;
    }
    // In steps of the simulation itself, so the stones still touch.
    runOn(game, ({ phase, slide }) => phase !== 'slide' || slide.stone.x > -6, 0.05);
    runOn(game, ({ phase, slide }) => phase !== 'slide' || slide.touch !== null, 1 / 240);
    const hit = game.phase === 'slide' && game.hardHit ? lookAtTheHit(game) : null;
    if (hit && take('impact', hit)) return hit;
    runOn(game);
  }
  return null;
}

/** On to one known moment: { kind, seed, style, end, nth }. `later` seconds more may pass after it. */
export function playToMoment(game, { kind, end, nth, later = 0, ...rest }) {
  const told = playThrough(game, { ...rest, looks: kind === 'choose' }, (each, { end: at, nth: throwNumber }) => each === kind && at === end && throwNumber === nth);
  if (told && later > 0) passTime(game, later);
  return told;
}

if (globalThis.process?.argv[1]?.endsWith('moments-of-two-stones.mjs')) {
  const { readFileSync } = await import('node:fs');
  const [match, first, seeds, seconds = 50] = process.argv.slice(2, 6).map(Number);
  const style = process.argv[6] ?? 'full';
  const winter = JSON.parse(readFileSync(new URL('./winter-for-the-photographs.json', import.meta.url)))[match - 1];
  const page = { winter, choice: { regrind: [], flood: false, rest: false } };
  payByNeed(page);
  const began = performance.now();
  for (let seed = first; seed < first + seeds && performance.now() - began < 1000 * seconds; seed += 1) {
    const paid = { ...payBills(winter, page.choice), seed };
    const game = startPlaying({ ...nextMatch(paid), luck: luckFromSeed(paid.seed + paid.played * 7919) });
    playThrough(game, { seed, style, looks: process.argv[7] !== 'no' }, (kind, told) => {
      const isGood = {
        choose: () => Math.abs(told.held.chance - told.beside.chance) >= 0.15 && told.ringsApart > 3 * DRAWN_RADIUS && told.stones.every((count) => count >= 2),
        impact: () => told.isPlain && told.goes > 1.2 && told.chipped.length === 2 && told.stones.every((count) => count >= 2),
        last: () => told.swept !== told.unswept && Math.abs(told.score[0] - told.score[1]) <= 1 && told.stones.every((count) => count >= 2),
      }[kind]();
      if (isGood) console.log(JSON.stringify({ kind, match, seed, style, ...told }));
      return performance.now() - began > 1100 * seconds;
    });
  }
}
