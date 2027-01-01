// Puts one frame together from what the match holds. Reads the game, never changes it.
import { FRESH_ENERGY } from '../sweeping/sweeping-bends-the-line.js';
import { SHEET } from '../sheet/sheet-dimensions.js';
import { STONES_PER_END } from '../match/five-of-eight-stones-each-end.js';
import { plansOnOffer } from '../plans/each-end-is-graded-against-your-plan.js';
import { payForPlan } from '../club/purse-never-pays-for-everything.js';
import { YOU, isYourTurn, piecesOnTheAim } from '../turns/you-and-the-rival-take-turns.js';
import { besideTheHeld, twoStonesOneAim } from '../turns/two-stones-one-aim.js';
import { howTheRoofFeels } from '../turns/the-roof-cheers-a-good-shot.js';
import { metresApart, sayWhatItMeans } from '../turns/what-each-path-means-for-the-end.js';
import { DRAWN_RADIUS, placeStones } from './bigger-stones-that-touch-truly.js';
import { drawRooftop } from './rooftop-rink-from-high-above.js';
import { drawRivalSkip, whatTheSkipLeavesClear } from './rival-skip-behind-the-house.js';
import { drawSweepersAtWork } from './sweepers-scrub-ahead-of-the-stone.js';
import { drawTape } from './tape-from-the-button-to-the-closest.js';
import { drawFlash, drawFlyingGranite } from './granite-flies-at-a-hard-hit.js';
import { drawChipsInTheAir, drawLooseChips, drawTheirPieces, drawWhatPiecesDo } from './loose-chips-on-the-ice.js';
import { drawLightOnTheIce, drawStonesInPlay, drawStreaks } from './stones-show-their-number-and-chips.js';
import { PATH_COLORS, drawBroomToAimAt, drawBroomTrail, drawCleanIcePath, drawChippedBesideFresh, drawPathToRest, drawStruckPath, drawWhereItGoes, nameARing } from './broom-trail-beside-the-unswept-path.js';
import { drawTwoPaths, nameTwoRings, sayTheQuestion } from './two-paths-with-numbered-rings.js';
import { drawChipsBesideTheStone } from './chip-label-beside-the-stone.js';
import { drawRuleLine, drawScoreboard } from './number-plates-on-the-railing.js';
import { drawCallCard, drawEndCard, drawHammerChoice, drawPlanCard, drawRack, isRackShown } from './rack-plan-and-hammer-cards.js';
import { askToSweep, drawPullOnTheScale, drawSweepersLeft, drawWeightScale, drawWhatEachMeans } from './called-weight-and-tired-sweepers.js';
import { drawBigNews, endNews, hardHitNews } from './big-news-under-the-house.js';
import { BOARD, drawMatchResult } from './match-result-by-end-and-plan.js';
import { drawTheThrow } from './throw-that-decided-the-match.js';
import { drawWholeSheet, isFarOff } from './whole-sheet-while-the-stone-is-far.js';
import { COLORS, HOUSE, RIVAL_TEXT, inHouse } from './where-things-go-on-screen.js';

/** The last stone of the last end is aimed or on its way. */
export const isLastStone = ({ phase, match }) => (phase === 'aim' || phase === 'slide') && match.nth === STONES_PER_END && match.endNumber >= match.endsToPlay;

export function drawMatch(pen, game) {
  const { match, slide, phase } = game;
  const isPlaying = !['plan', 'end', 'result'].includes(phase);
  const yours = isPlaying && (slide ? slide.stone.team === YOU : isYourTurn(game));
  const mood = howTheRoofFeels(game);
  drawRooftop(pen, game.clock, mood, match.sets[YOU].reduce((sum, stone) => sum + stone.chips, 0), isLastStone(game), slide?.stone.inPlay ? inHouse(slide.stone.x, slide.stone.y)[0] : null);
  if (phase === 'plan' && match.endNumber === 1) drawRuleLine(pen);
  drawScoreboard(pen, match, game.rivalName, phase === 'aim');
  if (phase === 'result') {
    if (game.decidedBy.isInTheLastEnd) drawTheThrow(pen, game.decidedBy);
    drawLooseChips(pen, match.ice, null);
    drawStonesInPlay(pen, match.ice.stones, 0);
    drawTape(pen, match.ice.stones, match.sheet, BOARD.x + BOARD.width);
    return drawMatchResult(pen, game);
  }
  const two = twoStonesOneAim(game);
  if (slide) drawPathsOfTheThrow(pen, slide, match.ice.stones);
  if (phase === 'slide') drawLightOnTheIce(pen, match.ice.stones);
  drawLooseChips(pen, match.ice, game.hardHit, slide ? match.piecesBefore : null);
  if (two) {
    drawBroomToAimAt(pen, game.line);
    drawTwoPaths(pen, two, match.ice.stones);
  }
  if (game.hardHit) drawFlash(pen, game.hardHit);
  const skip = drawRivalSkip(pen, game, howTheSkipFeels(mood, slide), whatTheSkipLeavesClear(match.ice.stones, two ? waysOfTheTwo(two) : pathsShown(slide)));
  const people = isPairOut(game) ? drawSweepersAtWork(pen, slide, match.ice.sweeperEnergy / FRESH_ENERGY, match.ice.seconds, whatMustShow(game)) : [];
  // Over the brooms: these pieces are why the stone left alone stops short.
  if (people.length > 0) drawTheirPieces(pen, piecesThatExplain(game));
  // The paths lie over the brooms and the stones over everyone, so nobody ever hides them.
  if (areBothPathsShown(slide)) drawBothPaths(pen, slide);
  else if (arePiecesAhead(slide)) drawBendAndCleanIce(pen, slide.piecesEffect);
  if (phase === 'slide' && slide.struckGoes) drawWhereItGoes(pen, aheadOf(slide.struckGoes, match.ice.stones));
  if (slide) drawStreaks(pen, match.ice.stones);
  drawStonesInPlay(pen, match.ice.stones, slide?.turned ?? 0);
  if (phase === 'end') drawTape(pen, match.ice.stones, match.sheet);
  if (isPairOut(game)) nameWhatRuns(pen, slide, match.ice, [...people, ...skip]);
  if (two) nameTheTwo(pen, game, two, skip);
  if (game.hardHit) {
    drawFlyingGranite(pen, game.hardHit, match.ice.stones);
    drawChipsInTheAir(pen, game.hardHit, match.ice.stones);
  }
  drawTheSign(pen, game, yours);
  if (drawNewsOnThePlank(pen, game)) return;
  if (isRackShown(game)) drawRack(pen, match, game.held, { beside: besideTheHeld(game)?.number, isTold: two !== null });
  if (two) sayTheQuestion(pen, two);
  if (phase === 'aim') drawPullOnTheScale(pen, game.pull, game.turn);
  if (phase === 'slide') drawWeightScale(pen, slide.called, slide.thrown);
  drawTheRestOfThePlank(pen, game, yours);
}

function drawPathsOfTheThrow(pen, slide, stones) {
  drawBroomTrail(pen, slide.trail);
  if (slide.touch !== null) {
    if (slide.fresh !== null && slide.zone === 'TAKE-OUT') drawChippedBesideFresh(pen, slide, stones);
    return;
  }
}

/** Once the brooms have done something, and until the stone touches another. With the brooms up again before loose granite, the bend is what counts. */
const areBothPathsShown = (slide) => Boolean(slide?.ifSwept) && (slide.isSwept || !arePiecesAhead(slide)) && slide.touch === null && slide.stone.inPlay;

/** The ways drawn on the ice now, each { points, stop }. */
export const pathsShown = (slide) => (slide?.struckGoes ? [slide.struckGoes] : areBothPathsShown(slide) ? [slide.ifSwept, slide.ifUnswept, slide.ifSwept.decisive].filter(Boolean) : arePiecesAhead(slide) ? [slide.piecesEffect.path, slide.piecesEffect.clean] : []);

/** The way of a struck stone from where it is now. */
export function aheadOf(way, stones) {
  const stone = stones.find(({ team, number }) => team === way.team && number === way.number);
  const off = ({ x, y }) => Math.hypot(x - stone.x, y - stone.y);
  const nearest = way.points.reduce((a, b, i) => (off(b) < off(way.points[a]) ? i : a), 0);
  return { ...way, points: [{ x: stone.x, y: stone.y }, ...way.points.slice(nearest + 1)] };
}

/** The other way round from the roof. While the brooms decide a throw, by where the end would stand with them. */
export function howTheSkipFeels(mood, slide) {
  if (mood === 'gasp') return 'gasp';
  if (areBothPathsShown(slide)) return slide.ifSwept.team === YOU ? 'worry' : slide.ifSwept.team === null ? 'calm' : 'joy';
  return { cheer: 'worry', groan: 'joy' }[mood] ?? 'calm';
}

/** Until the stone has crossed the last of them. */
const arePiecesAhead = (slide) => Boolean(slide?.piecesEffect) && slide.touch === null && slide.stone.inPlay && slide.stone.x < slide.piecesEffect.until;

/** Unswept over loose granite: the way it bends, and thin and dashed the way it would have gone. */
function drawBendAndCleanIce(pen, { path, clean }) {
  drawCleanIcePath(pen, clean);
  drawPathToRest(pen, path, true);
}

function drawBothPaths(pen, { ifSwept, ifUnswept }) {
  if (ifSwept.decisive) drawStruckPath(pen, ifSwept.decisive);
  drawPathToRest(pen, ifUnswept, false);
  drawPathToRest(pen, ifSwept, true);
}

/** Metres from the way left alone within which a piece, pushed aside or not, belongs to what UNSWEPT says about it. */
const EXPLAINS_WITHIN = 0.45;

/** While UNSWEPT says that pieces stop the stone: those pieces, wherever the brooms have pushed them by now. */
export function piecesThatExplain({ match, slide }) {
  if (!slide?.whyUnswept || !areBothPathsShown(slide)) return [];
  const { from, until, path } = slide.piecesFromTheStart;
  const way = path.points.filter(({ x }) => x > from - EXPLAINS_WITHIN && x < until + EXPLAINS_WITHIN);
  return match.ice.pieces.filter((piece) => way.some(({ x, y }) => Math.hypot(x - piece.x, y - piece.y) < EXPLAINS_WITHIN));
}

/**
 * Places on the ice, [x, y, radius] in metres: `never` are the stones, where they are drawn, the end rings and the pieces that explain UNSWEPT, which no sweeper may stand on;
 * `rather` the button, the paths and the loose granite, which they keep off if they can.
 */
export function whatMustShow(game) {
  const { match, slide } = game;
  const paths = areBothPathsShown(slide) ? [slide.ifSwept, slide.ifUnswept, slide.ifSwept.decisive].filter(Boolean) : [];
  return {
    never: [...placeStones(match.ice.stones).map(({ x, y }) => [x, y, DRAWN_RADIUS]), ...paths.filter(({ stop }) => stop).map(({ stop }) => [stop.x, stop.y, DRAWN_RADIUS]), ...piecesThatExplain(game).map(({ x, y }) => [x, y, 0.08])],
    rather: [[0, 0, 0.4], ...[...match.ice.pieces, ...match.ice.newPieces].map(({ x, y }) => [x, y, 0.14]), ...paths.flatMap(({ points }) => points.filter((point) => point.x > slide.stone.x - 1).map((point) => [point.x, point.y, 0.03]))],
  };
}

/** The names of the two rings, and what the chips do beside the stone. None may cover what matters. */
function nameWhatRuns(pen, slide, { stones, pieces }, people) {
  const { ifSwept, ifUnswept, stone } = slide;
  const ring = DRAWN_RADIUS * HOUSE.scale + 4;
  const spots = (points, radius) => points.map(({ x, y }) => [...inHouse(x, y), radius]);
  const isTold = areBothPathsShown(slide);
  const struck = isTold && ifSwept.decisive ? [ifSwept.decisive] : [];
  const bend = !isTold && arePiecesAhead(slide) ? slide.piecesEffect : null;
  const drawn = isTold ? [ifSwept, ifUnswept, ...struck] : bend ? [bend.path, bend.clean] : [];
  const stops = drawn.map(({ stop }) => stop).filter(Boolean);
  const ahead = drawn.flatMap(({ points }) => points).filter((point) => point.x > HOUSE.fromX);
  const hidden = [...spots(stones.filter((each) => each.inPlay), ring), ...people, ...spots(stops, ring), ...spots(ahead, 8), [...inHouse(0, 0), ring]];
  // The ice the stone has still to cross before the house stays bare.
  const [from, y] = inHouse(stone.x, stone.y);
  const [to] = inHouse(-SHEET.houseRadius, 0);
  const lane = { from: from - ring, to, top: Math.min(y, inHouse(0, 0)[1]) - ring, bottom: Math.max(y, inHouse(0, 0)[1]) + ring };
  // A name always stands beside its ring; if it must lie over something, then never over these.
  const never = [...spots(stones.filter((each) => each.inPlay), ring), ...spots(stops, ring)];
  let taken = [];
  for (const [path, name, color] of [[ifSwept, 'SWEPT', PATH_COLORS.swept], [ifUnswept, 'UNSWEPT', PATH_COLORS.unswept]]) {
    const stop = path?.stop;
    if (isTold && stop && stop.x > HOUSE.fromX + 0.2) taken = [...taken, ...nameARing(pen, stop, name, color, hidden, lane, { why: path === ifUnswept ? slide.whyUnswept : null, never: [...never, ...taken] })];
  }
  if (bend?.clean.stop) taken = [...taken, ...nameARing(pen, bend.clean.stop, 'CLEAN ICE', PATH_COLORS.unswept, hidden, lane, { never })];
  // What lies on the ice comes first: the stone's own chips are told only if there is room for both.
  if (arePiecesAhead(slide)) taken = [...taken, ...drawWhatPiecesDo(pen, slide.piecesEffect, pieces, [...hidden, ...taken], lane)];
  drawChipsBesideTheStone(pen, slide, [...hidden, ...taken, ...spots(pieces, 14)], lane);
}

const waysOfTheTwo = ({ held, beside }) => [held, beside].filter(Boolean).map(({ path }) => ({ points: path, stop: path.at(-1) }));

/** The numbers and chances beside the two rings. With only one stone in question, also what the pieces in its way do to it. */
function nameTheTwo(pen, game, two, skip) {
  const taken = nameTwoRings(pen, two, game.match.ice.stones, skip, game.clock);
  const effect = two.beside ? null : piecesOnTheAim(game);
  if (effect === null) return;
  const { path } = two.held;
  const { stones, pieces } = game.match.ice;
  const ring = DRAWN_RADIUS * HOUSE.scale + 4;
  const hidden = [
    ...stones.filter((stone) => stone.inPlay).map(({ x, y }) => [...inHouse(x, y), ring]),
    ...path.filter((point) => point.x > HOUSE.fromX).map(({ x, y }) => [...inHouse(x, y), 8]),
    [...inHouse(0, 0), ring], [...inHouse(0, game.line), 20],
    ...skip, ...taken,
  ];
  drawWhatPiecesDo(pen, effect, pieces, hidden);
}

/** The thrower's pair goes with the stone until it touches another; everyone else is off the ice, so nobody ever hides a stone. */
const isPairOut = ({ phase, slide }) => phase === 'slide' && slide.stone.inPlay && slide.touch === null;

/** What the ice shows needs no words. A stone put back or taken off by a rule does: nobody can see why. */
export const isSeenAtOnce = ({ wasPutBack }, { lostTo }) => !wasPutBack && lostTo !== 'hogged';

/** One sign at most, and none while you throw. */
function drawTheSign(pen, game, yours) {
  const { match, phase, slide, last } = game;
  if (phase === 'plan') return drawPlanCard(pen, plansOnOffer(match.hammer === YOU), game.fillsThePurse && ((plan) => payForPlan(plan, match.hammer === YOU)));
  if (phase === 'end') return drawEndCard(pen, match.ends.at(-1), game.grades.at(-1).cause, match.isOver);
  if (game.choice !== null && match.ends.length < match.endNumber) return drawHammerChoice(pen, game.choice, game.chosen);
  if (phase === 'look') return isSeenAtOnce(last, slide) ? undefined : drawCallCard(pen, { title: last.team === YOU ? `YOUR ${last.number}` : `RIVAL ${last.number}`, color: last.team === YOU ? COLORS.you : RIVAL_TEXT, words: last.story });
  if (phase === 'weighing') return drawCallCard(pen, { title: 'LAST STONE', color: COLORS.you });
  if (yours) {
    const isNew = match.endNumber === 1 && match.ends.length === 0;
    if (phase === 'aim' && isNew) drawCallCard(pen, { title: 'YOUR STONE', color: COLORS.you, words: game.hasPulled ? 'Let go to throw' : 'Pull back on the ice for weight, up or down for line' });
    return;
  }
  if (phase === 'thinking') return drawCallCard(pen, { title: 'THINKING', color: RIVAL_TEXT });
  if (phase === 'call') drawCallCard(pen, { title: 'RIVAL CALLS', color: RIVAL_TEXT, words: game.call.words });
}

/** At the hit itself the scale stays, so the weight that did it can be read. */
const NEWS_WAITS_SECONDS = 0.8;

function drawNewsOnThePlank(pen, game) {
  const { match, phase, slide } = game;
  if (game.hardHit && slide && (phase !== 'slide' || game.hardHit.age > NEWS_WAITS_SECONDS)) drawBigNews(pen, hardHitNews(game.hardHit));
  else if (phase === 'end') drawBigNews(pen, endNews(game.grades.at(-1)));
  else if (phase === 'plan' && match.endNumber === 1 && game.opening) drawBigNews(pen, game.opening);
  else return false;
  return true;
}

const NEARLY_DONE = 0.35;

function drawTheRestOfThePlank(pen, { match, phase, slide, plan }, yours) {
  if (phase === 'aim') return drawSweepersLeft(pen, match.sweeperEnergy[YOU] / FRESH_ENERGY, plan);
  if (phase !== 'slide') return;
  if (isFarOff(slide)) drawWholeSheet(pen, match.ice.stones);
  else if (areBothPathsShown(slide)) {
    const said = (result) => sayWhatItMeans(result, match);
    return drawWhatEachMeans(pen, { swept: said(slide.ifSwept), unswept: said(slide.ifUnswept) }, metresApart(slide.ifSwept, slide.ifUnswept));
  }
  if (yours && slide.touch === null && match.endNumber === 1) return askToSweep(pen);
  if (yours && match.ice.sweeperEnergy / FRESH_ENERGY < NEARLY_DONE) drawSweepersLeft(pen, match.ice.sweeperEnergy / FRESH_ENERGY);
}
