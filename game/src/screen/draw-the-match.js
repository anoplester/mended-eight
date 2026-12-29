// Puts one frame together from what the match holds. Reads the game, never changes it.
import { FRESH_ENERGY } from '../sweeping/sweeping-bends-the-line.js';
import { teamUp } from '../match/four-ends-five-of-eight-stones.js';
import { weightFromPull } from '../shots/drag-sets-line-and-weight.js';
import { HOW_OFTEN_MADE, plansOnOffer } from '../plans/each-end-is-graded-against-your-plan.js';
import { payForPlan } from '../club/purse-never-pays-for-everything.js';
import { YOU, aimedPath, isYourTurn } from '../turns/you-and-the-rival-take-turns.js';
import { STONE_RADIUS } from '../stones/struck-stones-take-the-weight.js';
import { drawRooftop } from './rooftop-rink-at-dusk.js';
import { drawSweepersAtWork, drawSweepersWaiting } from './sweepers-scrub-ahead-of-the-stone.js';
import { drawTape } from './tape-from-the-button-to-the-closest.js';
import { drawFlash, drawFlyingGranite } from './granite-flies-at-a-hard-hit.js';
import { drawStonesInPlay } from './stones-show-their-number-and-chips.js';
import { PATH_COLORS, drawAimLine, drawBroomTrail, drawChippedBesideFresh, drawPathToRest, nameAPlace } from './broom-trail-beside-the-unswept-path.js';
import { drawRuleLine, drawScoreboard } from './number-plates-on-the-railing.js';
import { drawCallCard, drawEndCard, drawHammerChoice, drawPlanCard, drawRack } from './rack-plan-and-hammer-cards.js';
import { drawWeightAndSweepers } from './called-weight-and-tired-sweepers.js';
import { drawBigNews, endNews, hardHitNews } from './big-news-under-the-house.js';
import { BOARD, drawMatchResult } from './match-result-by-end-and-plan.js';
import { COLORS, HOUSE, RIVAL_TEXT, inHouse } from './where-things-go-on-screen.js';

export function drawMatch(pen, game) {
  const { match, slide, phase } = game;
  const isPlaying = !['plan', 'end', 'result'].includes(phase);
  const yours = isPlaying && (slide ? slide.stone.team === YOU : isYourTurn(game));
  drawRooftop(pen, game.clock, game.hardHit !== null);
  drawRuleLine(pen, game.opening?.whichMatch);
  drawScoreboard(pen, match, game.rivalName, game.plan);
  if (phase === 'result') {
    drawStonesInPlay(pen, match.ice.stones, 0);
    drawTape(pen, match.ice.stones, match.sheet, BOARD.x + BOARD.width);
    return drawMatchResult(pen, game);
  }
  if (slide) drawPathsOfTheThrow(pen, slide);
  const path = aimedPath(game);
  if (path) drawAimLine(pen, path, game.line);
  if (game.hardHit) drawFlash(pen, game.hardHit);
  drawStonesInPlay(pen, match.ice.stones, slide?.turned ?? 0);
  if (phase === 'end') drawTape(pen, match.ice.stones, match.sheet);
  const people = drawPeople(pen, game);
  if (slide?.swept && slide.touch === null) nameThePaths(pen, slide, match.ice.stones, people);
  if (game.hardHit) drawFlyingGranite(pen, game.hardHit);
  drawTheSign(pen, game, yours);
  if (drawNewsOnThePlank(pen, game)) return;
  drawRack(pen, match, slide && yours ? slide.stone.number : game.held, yours);
  if (phase === 'aim' || phase === 'slide') drawWeight(pen, game, yours);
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
  const ring = STONE_RADIUS * HOUSE.scale + 4;
  const rings = [swept, unswept].map((path) => [...inHouse(path.at(-1).x, path.at(-1).y), ring]);
  const hidden = [...stones.filter((stone) => stone.inPlay).map((stone) => [...inHouse(stone.x, stone.y), ring]), ...people, ...rings, [...inHouse(0, 0), ring]];
  nameAPlace(pen, unswept.at(-1), 'UNSWEPT', PATH_COLORS.unswept, hidden);
  nameAPlace(pen, swept.at(-1), 'SWEPT', PATH_COLORS.swept, hidden);
}

/** Your pair waits at the near side, theirs at the far side. The thrower's pair goes with the stone. Answers where those two are. */
function drawPeople(pen, { match, slide, phase, clock }) {
  const isOut = phase === 'slide' && slide.stone.inPlay && slide.touch === null;
  for (const team of [0, 1]) if (!isOut || slide.stone.team !== team) drawSweepersWaiting(pen, team, clock);
  return !isOut ? [] : drawSweepersAtWork(pen, slide, match.ice.sweeperEnergy / FRESH_ENERGY, match.ice.seconds);
}

/** One sign at most, and none while you throw. */
function drawTheSign(pen, game, yours) {
  const { match, phase, slide, last } = game;
  if (phase === 'plan') return drawPlanCard(pen, plansOnOffer(match.hammer === YOU), HOW_OFTEN_MADE[match.hammer === YOU ? 'with' : 'without'], (plan) => payForPlan(plan, match.hammer === YOU));
  if (phase === 'end') return drawEndCard(pen, match.ends.at(-1), game.grades.at(-1), game.grades.at(-1).cause, match.isOver);
  if (game.choice !== null && match.ends.length < match.endNumber) return drawHammerChoice(pen, game.choice, game.chosen);
  if (phase === 'look') return drawCallCard(pen, { title: last.team === YOU ? `YOUR ${last.number}` : `RIVAL ${last.number}`, color: last.team === YOU ? COLORS.you : RIVAL_TEXT, words: last.story });
  if (phase === 'weighing') return drawCallCard(pen, { title: 'LAST STONE', color: COLORS.you, words: 'Weighing it up' });
  if (yours) {
    const isNew = match.endNumber === 1 && match.ends.length === 0;
    if (phase === 'aim' && isNew) drawCallCard(pen, { title: 'YOUR STONE', color: COLORS.you, words: weightFromPull(game.pull) ? 'Let go to throw' : 'Pull back on the ice for weight, up or down for line' });
    return;
  }
  const words = phase === 'thinking' ? 'Thinking it over' : game.call.words;
  if (!slide?.stone.hasTouched) drawCallCard(pen, { title: 'RIVAL CALLS', color: RIVAL_TEXT, words });
}

function drawNewsOnThePlank(pen, game) {
  const { match, phase, slide } = game;
  if (game.hardHit && slide) drawBigNews(pen, hardHitNews(game.hardHit, slide));
  else if (phase === 'end') drawBigNews(pen, endNews(match.ends.at(-1), game.grades.at(-1)));
  else if (phase === 'plan' && match.endNumber === 1 && game.opening) drawBigNews(pen, game.opening);
  else if (phase === 'choice') drawBigNews(pen, { headline: 'TAKE ONE, OR KEEP THE HAMMER?', below: 'Both numbers come from simulated throws and ends, from this very position.' });
  else return false;
  return true;
}

function drawWeight(pen, game, yours) {
  const { match, phase, slide } = game;
  const isMoving = phase === 'slide';
  const team = slide ? slide.stone.team : teamUp(match);
  drawWeightAndSweepers(pen, {
    pull: phase === 'aim' ? game.pull : 0,
    turn: game.turn,
    called: slide?.called ?? weightFromPull(game.pull)?.speed,
    thrown: slide?.thrown,
    energy: (isMoving ? match.ice.sweeperEnergy : match.sweeperEnergy[team]) / FRESH_ENERGY,
    gained: slide?.gained ?? null,
    isYours: yours,
  });
}
