// Plays a match up to a moment worth a picture: in the page for the photographs, or alone to look for good ones.
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { howHard } from '../game/src/hammer/say-which-option-is-better.js';
import { distanceToButton, isMatchOver, scoreEnd, touchesHouse } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';
import { shotsWorthTrying } from '../game/src/rivals/shots-worth-trying.js';
import { STONE_RADIUS } from '../game/src/stones/struck-stones-take-the-weight.js';
import { STONES_PER_END } from '../game/src/match/five-of-eight-stones-each-end.js';
import { HOUSE } from '../game/src/screen/where-things-go-on-screen.js';
import { layPieces } from '../game/src/stones/loose-chips-bend-the-next-stone.js';
import { sayWhyUnswept, whatPiecesDoFromHere, whatPiecesDoTo } from '../game/src/turns/what-loose-chips-do-to-this-throw.js';
import { copyIce, createStone, releaseStone, slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { pullForWeight, weightFromPull } from '../game/src/shots/drag-sets-line-and-weight.js';
import { choose, flipTurn, letGo, passTime, pickStone, setAim } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { autopilot, runOn } from './autopilot.mjs';

/**
 * Play `game` on to the wanted moment. Answers what is on the ice then, or null if this match never gets there.
 * `changesMind` { end, nth, seed, style }: from that stone on, your side throws with another hand and other ideas; a list
 * changes hands more than once. The match is still played stone by stone, and comes out the same every time.
 * 'hit' stops `later` seconds after one of your stones chips, with at most `mostPieces` in view. With `clearsTheHouse` your stone must knock a
 * rival's out of the rings, for good.
 * `closeScore` is the most points a side may lead by.
 * 'cover' is a clear TAKE ONE or BLANK. 'decider' is your last stone of the match: won if swept and not if left alone, with `stones` in
 * play, `inRings` of them already in or touching the house, and at least `leastChips` on the stone thrown.
 * With `clearBy` it must also be easy to see: at most `mostStones` in play, and no two of them, nor a ring and a stone it does not
 * strike, with middles closer than that many metres. With `through` the stone is a fresh one and crosses granite an earlier hit left:
 * 'bank' is swept through it to win, and loses on it unswept; 'bend' is let go over it with the brooms up.
 */
export function playTo(game, { seed, moment, keepsChipped, keepsFresh, through = null, shownLater = 0.3, gap = 0, later = 0.1, fromEnd = 2, stones = 0, playsFor = null, style = 'full', apart = 0.15, needsOtherHardness = true, closeScore = Infinity, inRings = 0, leastChips = 0, mostStones = Infinity, clearBy = 0, mostPieces = Infinity, clearsTheHouse = false, near = [], giveUp = () => false, changesMind = null }) {
  let pilot = autopilot(seed, { keepsChipped, keepsFresh, playsFor, style });
  const { match } = game;
  const changes = [changesMind ?? []].flat();
  while (game.phase !== 'result') {
    if (giveUp(game)) return null;
    if (match.endNumber === changes[0]?.end && match.nth === changes[0].nth) {
      const { seed: other, style: otherStyle = style } = changes.shift();
      pilot = autopilot(other, { keepsChipped, keepsFresh, playsFor, style: otherStyle });
    }
    if (moment === 'cover' && game.phase === 'choice' && match.endNumber >= fromEnd && Math.abs(match.score[0] - match.score[1]) <= closeScore) {
      const found = takeTheClearlyBetterPoint(game, { stones, apart, needsOtherHardness });
      if (found?.isTaken) return found;
      if (found) near.push(found);
    }
    if (moment === 'decider' && ['choice', 'aim'].includes(game.phase) && match.nth === STONES_PER_END && match.hammer === 0 && match.endNumber === match.endsToPlay) {
      const found = through ? throwOverThePieces(game, { through, shownLater, stones, inRings, mostStones, clearBy, mostPieces }) : throwTheStoneThatDecides(game, { stones, inRings, leastChips, mostStones, clearBy });
      if (found?.isTaken) return found;
      if (found) near.push(found);
      return null;
    }
    pilot.act(game);
    if (moment === 'hit' && runOn(game, (now) => now.hardHit?.chipped.some((stone) => stone.team === 0) && now.slide?.stone.team === 0 && match.endNumber >= fromEnd && Math.abs(now.slide.touch?.gap ?? 0) >= gap && now.hardHit.x > -1.6 && match.ice.stones.filter((stone) => stone.inPlay).length >= stones
      && piecesInView(match.ice) <= mostPieces && (!clearsTheHouse || isKnockedOut(game)))) {
      // A moment later, so the stones have parted.
      passTime(game, later);
      return { chipped: game.hardHit.chipped, gap: game.slide.touch.gap, end: match.endNumber, score: match.score, lying: match.ice.stones.filter((stone) => stone.inPlay).length, pieces: piecesInView(match.ice) };
    }
    runOn(game);
  }
  return moment === 'result' ? { score: match.score, decided: game.decided, taken: match.sets[0].reduce((sum, stone) => sum + stone.chips - stone.chipsBefore, 0), plans: game.grades.map((grade) => grade.made), lying: match.ice.stones.filter((stone) => stone.inPlay).length } : null;
}

/** At a hard hit of yours: is a rival stone that lay in the rings on its way out of them, never to come back? */
function isKnockedOut({ match, slide }) {
  const inTheRings = (stones) => stones.filter((stone) => stone.team === 1 && stone.inPlay && touchesHouse(stone, SHEET)).map(({ number }) => number);
  const ice = copyIce(match.ice);
  slideUntilRest(ice);
  const after = inTheRings(ice.stones);
  return inTheRings(slide.before).some((number) => !after.includes(number)) && ice.stones.some((stone) => stone.team === 0 && stone.number === slide.stone.number && stone.inPlay);
}

/** Metres before the button: near enough to see where it goes, far enough that both paths still show. */
const PHOTOGRAPHED_AT = -2.3;
/** The brooms go on a little past the picture. */
const SWEPT_UNTIL = -1.9;
const SWEPT_FROM_SECOND = 6;
/** How much closer than any other stone the swept one must end, in metres. */
const CLEARLY = 0.2;

/**
 * At TAKE ONE or BLANK: is taking one clearly better and easier or harder than the blank, and is there a draw that
 * scores only because it is swept? Then throw it, up to the picture. Answers null when the moment is nothing special.
 */
function takeTheClearlyBetterPoint(game, { stones, apart, needsOtherHardness }) {
  const { match, choice } = game;
  const lying = match.ice.stones.filter((stone) => stone.inPlay);
  const by = choice.one.winsCountingMisses - choice.blank.winsCountingMisses;
  const [one, blank] = [howHard(choice.one.shotWorks), howHard(choice.blank.shotWorks)];
  const moment = { end: match.endNumber, score: [...match.score], one: choice.one.winsCountingMisses, blank: choice.blank.winsCountingMisses, hard: [one, blank], inPlay: lying.length + 1, yours: lying.filter((stone) => stone.team === 0).length + 1 };
  // The stone about to be thrown counts too.
  if (by < apart || (needsOtherHardness && one === blank) || lying.length + 1 < stones || moment.yours < 2 || moment.yours > lying.length) return moment;
  const throws = drawsThatNeedTheBrooms(match, lying);
  moment.draws = throws.length;
  if (throws.length === 0) return moment;
  const [{ held, turn, pull, line, seconds }] = throws;
  choose(game, 'one');
  pickStone(game, held.number);
  if (game.turn !== turn) flipTurn(game);
  setAim(game, { pull, line });
  letGo(game, 0);
  game.slide.orders = { from: SWEPT_FROM_SECOND, to: seconds };
  runOn(game, (now) => now.phase !== 'slide' || now.slide.touch !== null || now.slide.stone.x > PHOTOGRAPHED_AT, 0.02);
  if (game.phase !== 'slide' || game.slide.touch !== null || game.slide.swept === null) return moment;
  // Both rings, as the picture shows them.
  const others = Math.min(...lying.filter((stone) => stone.inPlay).map(distanceToButton));
  const [swept, unswept] = [game.slide.swept, game.slide.unswept].map((path) => distanceToButton(path.at(-1)));
  return { ...moment, isTaken: swept < others - CLEARLY && unswept > others, swept, unswept, others, number: held.number, chips: held.chips, gained: game.slide.gained };
}

/** Who has won once the end has come out as `end`: 0 or 1, or null when it is level and an extra end follows. */
export function winnerAfter(match, end) {
  const score = match.score.map((points, team) => points + (team === end.team ? end.points : 0));
  return isMatchOver(score, match.endNumber, match.endsToPlay) ? (score[0] > score[1] ? 0 : 1) : null;
}

/**
 * The last stone of the match, yours: is there a throw with a chipped stone that wins the match swept and not
 * unswept? Then throw it, up to the picture. The game's own choice of one point or a blank is taken as it comes.
 */
function throwTheStoneThatDecides(game, { stones, inRings, leastChips, mostStones, clearBy }) {
  const { match, choice } = game;
  const lying = match.ice.stones.filter((stone) => stone.inPlay);
  const moment = {
    end: match.endNumber, score: [...match.score], one: choice?.one.winsCountingMisses ?? null, blank: choice?.blank.winsCountingMisses ?? null,
    inPlay: lying.length + 1, yours: lying.filter((stone) => stone.team === 0).length + 1, inRings: lying.filter((stone) => touchesHouse(stone, SHEET)).length,
    // Where every stone lay, to the centimetre: a replay must find them there again.
    lay: lying.map(({ team, number, x, y }) => `${team ? 'rival' : 'your'} ${number}: ${x.toFixed(2)}, ${y.toFixed(2)}`),
  };
  if (moment.inPlay < stones || moment.inPlay > mostStones || moment.inRings < inRings || closestTwo(lying) < clearBy) return moment;
  const isGood = ({ end }) => winnerAfter(match, end) === 0;
  const throws = drawsThatNeedTheBrooms(match, lying, { leastChips, isGood, isKept: isGood, isBad: ({ end }) => winnerAfter(match, end) !== 0 });
  moment.draws = throws.length;
  if (throws.length === 0) return moment;
  const [{ held, turn, pull, line, seconds }] = throws;
  if (game.phase === 'choice') choose(game, 'one');
  pickStone(game, held.number);
  if (game.turn !== turn) flipTurn(game);
  setAim(game, { pull, line });
  letGo(game, 0);
  game.slide.orders = { from: SWEPT_FROM_SECOND, to: seconds };
  runOn(game, (now) => now.phase !== 'slide' || now.slide.touch !== null || now.slide.stone.x > PHOTOGRAPHED_AT, 0.02);
  const { slide } = game;
  if (game.phase !== 'slide' || slide.touch !== null || !slide.ifSwept) return moment;
  const [swept, unswept] = [slide.ifSwept, slide.ifUnswept].map(({ team, count }) => ({ team, points: count }));
  const isClear = clearBy === 0 || isEasyToSee(slide, lying, clearBy);
  const isTaken = isClear && winnerAfter(match, swept) === 0 && winnerAfter(match, unswept) !== 0;
  return { ...moment, isTaken, swept, unswept, struck: slide.ifSwept.struck.map(({ team, number }) => `${team ? 'rival' : 'your'} ${number}`), stops: [slide.ifSwept.stop, slide.ifUnswept.stop], number: held.number, chips: held.chips, freshIsAside: slide.fresh === null ? 0 : slide.unswept.at(-1).y - slide.fresh.at(-1).y };
}

/**
 * How far a stone's heading turns over its last metre, in degrees, along the way it took. A heading is taken over a stretch as long as a
 * stone's radius: every curling stone twists hard in its very last centimetres, which nobody can see and no throw can change.
 */
export function turnsInItsLastMetre(points) {
  const marks = [points.at(-1)];
  let gone = 0;
  for (let i = points.length - 2; i >= 0 && gone < 1; i -= 1) {
    const [last, point] = [marks.at(-1), points[i]];
    const long = Math.hypot(point.x - last.x, point.y - last.y);
    if (long < STONE_RADIUS) continue;
    gone += long;
    marks.push(point);
  }
  const headings = marks.slice(1).map((from, i) => (Math.atan2(marks[i].y - from.y, marks[i].x - from.x) * 180) / Math.PI);
  return Math.max(...headings) - Math.min(...headings);
}
/** The drawn way has a point every this many steps. */
const DRAWN_EVERY = 12;
/** What a way that anyone believes keeps to, in degrees. */
export const TURNS_AT_MOST = 20;
/** Pieces that lie on the ice in view. */
export const piecesInView = (ice) => ice.pieces.filter(({ x }) => x > HOUSE.fromX).length;

/** Metres before the first piece where the brooms go down for a bank, and come up for a bend. */
const BROOMS_FROM = -7.9;
/** Metres a bent stone must lose to the pieces, along the ice and to the side. */
const PLAINLY = { short: 0.5, aside: 0.25 };

/**
 * The last stone of the match, yours and without a chip, over pieces from an earlier hit. Every stop is slid for real: with the brooms
 * and without, and once more as if the ice were clean, so that the pieces are plainly the cause.
 */
function throwOverThePieces(game, { through, shownLater, stones, inRings, mostStones, clearBy, mostPieces }) {
  const { match } = game;
  const lying = match.ice.stones.filter((stone) => stone.inPlay);
  const moment = {
    through, end: match.endNumber, score: [...match.score], inPlay: lying.length + 1, inRings: lying.filter((stone) => touchesHouse(stone, SHEET)).length, pieces: piecesInView(match.ice),
    lay: lying.map(({ team, number, x, y }) => `${team ? 'rival' : 'your'} ${number}: ${x.toFixed(2)}, ${y.toFixed(2)}`),
  };
  const held = match.sets[0].find((stone) => !stone.thrown && stone.chips === 0);
  // With so few pieces such a throw is rare: other than that, less is asked of the picture.
  const isRare = mostPieces <= 5;
  const mostTurns = isRare ? 26 : TURNS_AT_MOST;
  const isMixed = isRare || [0, 1].every((team) => lying.some((stone) => stone.team === team && touchesHouse(stone, SHEET)));
  if (!held || !isMixed || match.ice.pieces.length < 3 || match.ice.pieces.length > mostPieces || moment.inPlay < stones || moment.inPlay > mostStones || moment.inRings < inRings || closestTwo(lying) < clearBy) return moment;
  const run = (shot, from, to, isClean = false) => {
    const ice = copyIce(match.ice);
    if (isClean) layPieces(ice, []);
    [ice.sweeperEnergy] = match.sweeperEnergy;
    const stone = releaseStone(ice, createStone({ ...held, team: 0 }), shot);
    const seconds = [];
    const points = [];
    let ahead = null;
    slideUntilRest(ice, (now) => {
      // What the pieces still in its way would do from where the brooms come up.
      if (points.length > 0 && points.at(-1).x < to - 0.05 && stone.x >= to - 0.05 && from < to) ahead = whatPiecesDoFromHere(now);
      points.push({ x: stone.x, y: stone.y });
      const sweeps = stone.x >= from && stone.x < to && !stone.hasTouched;
      if (sweeps) seconds.push(now.seconds);
      return sweeps;
    });
    return { wins: winnerAfter(match, scoreEnd(ice.stones, SHEET)) === 0, x: stone.x, y: stone.y, stays: stone.inPlay, touched: stone.hasTouched, points, ahead, seconds: [seconds[0], seconds.at(-1)], pushed: ice.pieces.filter((piece) => !match.ice.pieces.includes(piece)).length };
  };
  // Rings that lie in the open come first: the picture must show both.
  const inTheOpen = (one, two) => (closestTwo([one, two]) >= 2 * clearBy && lying.every((each) => closestTwo([each, one]) >= clearBy && closestTwo([each, two]) >= clearBy) ? 10 : 0);
  const found = [];
  for (const idea of shotsWorthTrying(lying, SHEET, 0, match.nth, [held], match.ice.chipBite, match.ice.pieces)) {
    if (idea.kind !== 'draw' && idea.kind !== 'freeze') continue;
    for (const less of [...(isRare ? [-0.1, -0.085, -0.07, -0.055, -0.04, -0.03] : []), -0.02, -0.01, 0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06]) for (const aside of [-0.3, -0.2, -0.15, -0.1, 0, 0.1, 0.15, 0.2, 0.3]) {
      const pull = pullForWeight(idea.weight) - less;
      const angle = idea.angle + Math.atan(aside / -SHEET.releaseLine);
      const weight = weightFromPull(pull);
      if (weight === null) continue;
      const shot = { speed: weight.speed, angle, turn: idea.turn };
      const effect = whatPiecesDoTo(match.ice, { ...held, ...shot });
      if (effect === null || !effect.path.stop || !effect.clean.stop || effect.short < PLAINLY.short || effect.from < -5 || effect.until > 0) continue;
      const line = Math.tan(angle) * -SHEET.releaseLine;
      if (through === 'bend') {
        if (effect.aside < PLAINLY.aside) continue;
        const to = effect.from - 1.35;
        const bent = run(shot, BROOMS_FROM, to);
        found.push({ turn: idea.turn, pull, line, effect, seconds: bent.seconds, photographAt: effect.from - 0.25, rank: inTheOpen(effect.path.stop, effect.clean.stop) + 2 * effect.aside + 0.5 * effect.short + (run(shot, 9, 9, true).wins ? 0.5 : 0) });
        continue;
      }
      const unswept = run(shot, 9, 9);
      if (unswept.wins || lying.some((each) => closestTwo([each, unswept]) < clearBy)) continue;
      const winsOnCleanIce = run(shot, 9, 9, true).wins;
      // The way that is drawn is the way with the brooms up from there on, so they come up right where the picture is taken.
      for (let at = effect.until + shownLater; at > effect.from; at -= 0.1) {
        const swept = run(shot, BROOMS_FROM, at + 0.05);
        // Measured on fewer points, as the drawn way has, wherever those happen to fall.
        const turns = Math.max(...[0, 3, 6, 9].map((from) => turnsInItsLastMetre([...swept.points.filter((_, i) => i % DRAWN_EVERY === from), swept.points.at(-1)])));
        // It wins by itself: it knocks nothing away, comes in on a smooth line and stops on red or white.
        if (!swept.wins || swept.touched || swept.pushed < Math.min(2, mostPieces / 5) || distanceToButton(swept) > SHEET.ringRadii[1] || turns >= mostTurns - 0.5) continue;
        // Nothing hides anything.
        // And there is still some way to go when the picture is taken.
        if (swept.x < at + 0.6) continue;
        const point = swept.points.find(({ x }) => x >= at);
        if (closestTwo([swept, unswept]) < 2 * clearBy || closestTwo([point, unswept]) < 1.2 * clearBy || lying.some((each) => closestTwo([each, swept]) < clearBy || closestTwo([each, point]) < clearBy)) continue;
        if (![-0.002, 0.002].every((slip) => run({ ...shot, speed: shot.speed * (1 + slip) }, BROOMS_FROM, at + 0.05).wins)) continue;
        const why = sayWhyUnswept(effect, swept.ahead, Math.hypot(swept.x - unswept.x, swept.y - unswept.y));
        found.push({ turn: idea.turn, pull, line, effect, winsOnCleanIce, seconds: swept.seconds, photographAt: at, rank: 0.5 * swept.pushed + 2 * Math.min(1.2, effect.short) + (winsOnCleanIce ? 20 : 0) + (why ? 8 : 0) + (at < unswept.x - 0.8 ? 4 : 0) - 0.3 * turns });
      }
    }
  }
  moment.draws = found.length;
  if (found.length === 0) return moment;
  const { turn, pull, line, seconds, photographAt, winsOnCleanIce } = found.reduce((a, b) => (b.rank > a.rank ? b : a));
  if (game.phase === 'choice') choose(game, 'one');
  pickStone(game, held.number);
  if (game.turn !== turn) flipTurn(game);
  setAim(game, { pull, line });
  letGo(game, 0);
  game.slide.orders = { from: seconds[0], to: seconds[1] };
  runOn(game, (now) => now.phase !== 'slide' || now.slide.touch !== null || now.slide.stone.x > photographAt, 0.02);
  const { slide } = game;
  if (game.phase !== 'slide' || slide.touch !== null || !slide.ifSwept) return moment;
  const told = { ...moment, number: held.number, chips: held.chips, at: slide.stone.x, pushed: match.ice.pieces.filter((piece) => !match.piecesBefore.includes(piece)).length };
  if (through === 'bend') {
    const effect = slide.piecesEffect;
    if (!effect?.path.stop || !effect.clean.stop || slide.isSwept) return moment;
    const { short, aside, path, clean } = effect;
    const isClear = isEasyToSee({ stone: slide.stone, ifSwept: { stop: clean.stop, struck: [] }, ifUnswept: { stop: path.stop } }, lying, clearBy);
    return { ...told, short, aside, stops: [path.stop, clean.stop], isTaken: isClear && Math.max(short, aside) >= 0.4 };
  }
  const [swept, unswept] = [slide.ifSwept, slide.ifUnswept].map(({ team, count }) => ({ team, points: count }));
  // The way that is drawn, not only the one that was looked for.
  const turns = slide.ifSwept.stop ? turnsInItsLastMetre(slide.ifSwept.points) : 180;
  const isBelievable = turns < mostTurns && slide.ifSwept.struck.length === 0 && slide.ifSwept.stop !== null && distanceToButton(slide.ifSwept.stop) <= SHEET.ringRadii[1];
  return { ...told, winsOnCleanIce, turns, why: slide.whyUnswept, swept, unswept, stops: [slide.ifSwept.stop, slide.ifUnswept.stop], isTaken: isBelievable && winsOnCleanIce && isEasyToSee(slide, lying, clearBy) && told.pushed >= 2 && winnerAfter(match, swept) === 0 && winnerAfter(match, unswept) === 1 };
}

const closestTwo = (stones) => Math.min(...stones.flatMap((a, i) => stones.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y))));

/** Both rings on the ice, apart from each other, clear of every stone that stays put, and the stone itself with nothing beside it. */
function isEasyToSee({ stone, ifSwept, ifUnswept }, lying, clearBy) {
  if (!ifSwept.stop || !ifUnswept.stop || closestTwo([ifSwept.stop, ifUnswept.stop]) < 2 * clearBy || closestTwo([stone, ifUnswept.stop]) < clearBy) return false;
  const moves = (each) => ifSwept.struck.some(({ team, number }) => team === each.team && number === each.number);
  return lying.every((each) => closestTwo([each, stone]) >= clearBy && closestTwo([each, ifUnswept.stop]) >= clearBy && (moves(each) || closestTwo([each, ifSwept.stop]) >= clearBy));
}

/** Every draw that is `isGood` when swept and `isBad` when not, the surest first: by itself, that takes the point swept and loses the end unswept. */
function drawsThatNeedTheBrooms(match, lying, { leastChips = 0, isGood = ({ isClosest, by }) => isClosest && by >= CLEARLY + 0.05, isBad = ({ isMine }) => !isMine, isKept = ({ isClosest }) => isClosest } = {}) {
  const found = [];
  const slide = (held, shot, isSwept, until) => {
    const ice = copyIce(match.ice);
    ice.events = [];
    [ice.sweeperEnergy] = match.sweeperEnergy;
    const stone = releaseStone(ice, createStone({ ...held, team: 0 }), shot);
    let seconds = 0;
    slideUntilRest(ice, (now) => {
      const sweeps = isSwept && now.seconds >= SWEPT_FROM_SECOND && stone.x < until && !stone.hasTouched;
      if (sweeps) seconds = now.seconds;
      return sweeps;
    });
    const end = scoreEnd(ice.stones, SHEET);
    const others = Math.min(...ice.stones.filter((each) => each !== stone && each.inPlay).map(distanceToButton));
    return { seconds, end, isMine: end.team === 0, isClosest: stone.inPlay && !stone.hasTouched && end.team === 0, by: others - distanceToButton(stone) };
  };
  for (const held of match.sets[0].filter((stone) => !stone.thrown && stone.chips >= leastChips)) {
    for (const idea of shotsWorthTrying(lying, SHEET, 0, match.nth, [held], match.ice.chipBite)) {
      if (idea.kind !== 'draw' && idea.kind !== 'freeze') continue;
      // A person can pull a little less, and aim a little to either side.
      for (const [less, aside] of [0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.075, 0.09].flatMap((pulled) => [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45].map((metres) => [pulled, metres]))) {
        const pull = pullForWeight(idea.weight) - less;
        const angle = idea.angle + Math.atan(aside / -SHEET.releaseLine);
        const weight = weightFromPull(pull);
        if (weight === null) continue;
        const shot = (slip) => ({ speed: weight.speed * (1 + slip), angle, turn: idea.turn });
        const swept = slide(held, shot(0), true, SWEPT_UNTIL);
        if (!isGood(swept) || !isBad(slide(held, shot(0), false))) continue;
        // It must hold for the ice's own small luck too.
        if (![-0.002, 0.002].every((slip) => isKept(slide(held, shot(slip), true, SWEPT_UNTIL)))) continue;
        found.push({ held, turn: idea.turn, pull, line: Math.tan(angle) * -SHEET.releaseLine, seconds: swept.seconds, by: swept.by + 0.1 * held.chips });
      }
    }
  }
  return found.sort((a, b) => b.by - a.by);
}
