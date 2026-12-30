// Puts one frame together from what the match holds. Reads the game, never changes it.
import { FRESH_ENERGY } from '../sweeping/sweeping-bends-the-line.js';
import { teamUp } from '../match/five-of-eight-stones-each-end.js';
import { weightFromPull } from '../shots/drag-sets-line-and-weight.js';
import { plansOnOffer } from '../plans/each-end-is-graded-against-your-plan.js';
import { payForPlan } from '../club/purse-never-pays-for-everything.js';
import { YOU, aimedPath, isYourTurn } from '../turns/you-and-the-rival-take-turns.js';
import { howTheRoofFeels } from '../turns/the-roof-cheers-a-good-shot.js';
import { moveCamera } from './camera-closes-in-on-the-house.js';
import { DRAWN_RADIUS } from './bigger-stones-that-touch-truly.js';
import { drawRooftop } from './rooftop-rink-at-dusk.js';
import { drawSweepersAtWork, drawSweepersWaiting, isWaitingPlaceNear } from './sweepers-scrub-ahead-of-the-stone.js';
import { drawTape } from './tape-from-the-button-to-the-closest.js';
import { drawFlash, drawFlyingGranite } from './granite-flies-at-a-hard-hit.js';
import { drawStonesInPlay } from './stones-show-their-number-and-chips.js';
import { PATH_COLORS, drawAimLine, drawBroomTrail, drawChippedBesideFresh, drawPathToRest, nameAPlace } from './broom-trail-beside-the-unswept-path.js';
import { drawRuleLine, drawScoreboard } from './number-plates-on-the-railing.js';
import { drawCallCard, drawEndCard, drawHammerChoice, drawPlanCard, drawRack, isRackShown } from './rack-plan-and-hammer-cards.js';
import { drawCalledAndThrown, drawSweepersLeft, drawWeightScale } from './called-weight-and-tired-sweepers.js';
import { drawBigNews, endNews, hardHitNews } from './big-news-under-the-house.js';
import { BOARD, drawMatchResult } from './match-result-by-end-and-plan.js';
import { COLORS, HOUSE, RIVAL_TEXT, inHouse } from './where-things-go-on-screen.js';

export function drawMatch(pen, game) {
  const { match, slide, phase } = game;
  const isPlaying = !['plan', 'end', 'result'].includes(phase);
  const yours = isPlaying && (slide ? slide.stone.team === YOU : isYourTurn(game));
  moveCamera(game);
  drawRooftop(pen, game.clock, howTheRoofFeels(game), match.sets[YOU].reduce((sum, stone) => sum + stone.chips, 0));
  if (phase === 'plan' && match.endNumber === 1) drawRuleLine(pen);
  drawScoreboard(pen, match, game.rivalName, game.plan, phase === 'aim');
  if (phase === 'result') {
    drawStonesInPlay(pen, match.ice.stones, 0);
    drawTape(pen, match.ice.stones, match.sheet, BOARD.x + BOARD.width);
    return drawMatchResult(pen, game);
  }
  drawPairsWaiting(pen, game);
  if (slide) drawPathsOfTheThrow(pen, slide);
  const path = aimedPath(game);
  if (path) drawAimLine(pen, path, game.line);
  if (game.hardHit) drawFlash(pen, game.hardHit);
  drawStonesInPlay(pen, match.ice.stones, slide?.turned ?? 0);
  if (phase === 'end') drawTape(pen, match.ice.stones, match.sheet);
  const people = isPairOut(game) ? drawSweepersAtWork(pen, slide, match.ice.sweeperEnergy / FRESH_ENERGY, match.ice.seconds) : [];
  if (slide?.swept && slide.touch === null) nameThePaths(pen, slide, match.ice.stones, people);
  if (game.hardHit) drawFlyingGranite(pen, game.hardHit);
  drawTheSign(pen, game, yours);
  if (drawNewsOnThePlank(pen, game)) return;
  if (isRackShown(game)) drawRack(pen, match, game.held);
  if (phase === 'aim') drawWeightScale(pen, game.pull, game.turn);
  if (phase === 'slide') drawCalledAndThrown(pen, slide.called, slide.thrown);
  if (phase !== 'plan') drawPairOnThePlank(pen, game, yours);
}

function drawPathsOfTheThrow(pen, slide) {
  drawBroomTrail(pen, slide.trail);
  if (slide.touch !== null) {
    if (slide.fresh !== null && slide.zone === 'TAKE-OUT') drawChippedBesideFresh(pen, slide);
    return;
  }
  if (slide.gained === null) return;
  drawPathToRest(pen, slide.unswept, PATH_COLORS.unswept);
  drawPathToRest(pen, slide.swept, PATH_COLORS.swept);
}

function nameThePaths(pen, { swept, unswept }, stones, people) {
  const ring = DRAWN_RADIUS * HOUSE.scale + 4;
  const rings = [swept, unswept].map((path) => [...inHouse(path.at(-1).x, path.at(-1).y), ring]);
  const hidden = [...stones.filter((stone) => stone.inPlay).map((stone) => [...inHouse(stone.x, stone.y), ring]), ...people, ...rings, [...inHouse(0, 0), ring]];
  const named = nameAPlace(pen, unswept.at(-1), 'UNSWEPT', PATH_COLORS.unswept, hidden);
  nameAPlace(pen, swept.at(-1), 'SWEPT', PATH_COLORS.swept, [...hidden, ...named]);
}

/** The thrower's pair goes with the stone until it touches another; everyone else waits at the edge, yours near, theirs far, and steps off for a stone. */
const isPairOut = ({ phase, slide }) => phase === 'slide' && slide.stone.inPlay && slide.touch === null;

function drawPairsWaiting(pen, game) {
  const lying = game.match.ice.stones.filter((stone) => stone.inPlay);
  const inTheWay = [...lying, ...(game.slide?.track ?? [])];
  for (const team of [0, 1]) if ((!isPairOut(game) || game.slide.stone.team !== team) && !isWaitingPlaceNear(team, inTheWay)) drawSweepersWaiting(pen, team, game.clock, game.match.sweeperEnergy[team] / FRESH_ENERGY);
}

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
    if (phase === 'aim' && isNew) drawCallCard(pen, { title: 'YOUR STONE', color: COLORS.you, words: weightFromPull(game.pull) ? 'Let go to throw' : 'Pull back on the ice for weight, up or down for line' });
    return;
  }
  if (phase === 'thinking') return drawCallCard(pen, { title: 'RIVAL THINKS', color: RIVAL_TEXT });
  if (phase === 'call') drawCallCard(pen, { title: 'RIVAL CALLS', color: RIVAL_TEXT, words: game.call.words });
}

function drawNewsOnThePlank(pen, game) {
  const { match, phase, slide } = game;
  if (game.hardHit && slide) drawBigNews(pen, hardHitNews(game.hardHit));
  else if (phase === 'end') drawBigNews(pen, endNews(game.grades.at(-1)));
  else if (phase === 'plan' && match.endNumber === 1 && game.opening) drawBigNews(pen, game.opening);
  else return false;
  return true;
}

function drawPairOnThePlank(pen, { match, phase, slide }, yours) {
  const team = slide ? slide.stone.team : teamUp(match);
  const isMoving = phase === 'slide';
  drawSweepersLeft(pen, {
    energy: (isMoving ? match.ice.sweeperEnergy : match.sweeperEnergy[team]) / FRESH_ENERGY,
    gained: slide?.gained ?? null,
    isYours: yours,
    asksToSweep: isMoving && yours && slide.touch === null && match.endNumber === 1,
  });
}
