// Puts one frame together from what the match holds. Reads the game, never changes it.
import { FRESH_ENERGY } from '../sweeping/sweeping-bends-the-line.js';
import { teamUp } from '../match/four-ends-five-of-eight-stones.js';
import { weightFromPull } from '../shots/drag-sets-line-and-weight.js';
import { HOW_OFTEN_MADE, plansOnOffer } from '../plans/each-end-is-graded-against-your-plan.js';
import { YOU, aimedPath, isYourTurn } from '../turns/you-and-the-rival-take-turns.js';
import { drawRooftop } from './rooftop-rink-at-dusk.js';
import { drawStonesInPlay } from './stones-show-their-number-and-chips.js';
import { drawAimLine, drawBroomTrail, drawFaintPath } from './broom-trail-beside-the-unswept-path.js';
import { drawRuleLine, drawScoreboard } from './number-plates-on-the-railing.js';
import { drawCallCard, drawEndCard, drawHammerChoice, drawPlanCard, drawRack } from './rack-plan-and-hammer-cards.js';
import { drawBottomRow } from './weight-scale-and-tired-sweepers.js';
import { drawBigNews, endNews, hardHitNews } from './big-news-under-the-house.js';
import { drawMatchResult } from './match-result-by-end-and-plan.js';
import { COLORS } from './where-things-go-on-screen.js';

export function drawMatch(pen, game) {
  const { match, slide, phase } = game;
  const yours = phase !== 'plan' && phase !== 'end' && phase !== 'result' && (slide ? slide.stone.team === YOU : isYourTurn(game));
  drawRooftop(pen);
  drawRuleLine(pen);
  drawScoreboard(pen, match);
  if (slide) drawPathsOfTheThrow(pen, slide);
  const path = aimedPath(game);
  if (path) drawAimLine(pen, path, game.line);
  drawStonesInPlay(pen, match.ice.stones, slide?.turned ?? 0);
  drawRack(pen, match, slide && yours ? slide.stone.number : game.held, yours);
  drawRightCard(pen, game, yours);
  drawUnderTheHouse(pen, game, yours);
  if (phase === 'result') drawMatchResult(pen, match, game.grades, game.decided);
}

function drawPathsOfTheThrow(pen, slide) {
  const isBeside = slide.gained !== null;
  if (isBeside) drawFaintPath(pen, slide.unswept, 'UNSWEPT', '#5d6b86', slide.fresh !== null || slide.unswept.at(-1).y > slide.stone.y);
  if (slide.fresh) drawFaintPath(pen, slide.fresh, 'FRESH STONE', '#1f7a4d', slide.gained === null && slide.fresh.at(-1).y > slide.stone.y);
  drawBroomTrail(pen, slide.trail);
}

function drawRightCard(pen, game, yours) {
  const { match, phase, slide, last } = game;
  if (phase === 'plan') {
    const offered = plansOnOffer(match.hammer === YOU);
    return drawPlanCard(pen, offered, HOW_OFTEN_MADE[match.hammer === YOU ? 'with' : 'without']);
  }
  if (phase === 'end') return drawEndCard(pen, match.ends.at(-1), game.grades.at(-1), game.grades.at(-1).cause, match.isOver);
  if (game.choice !== null && match.ends.length < match.endNumber) return drawHammerChoice(pen, game.choice, game.chosen);
  const plan = game.plan;
  if (phase === 'look') return drawCallCard(pen, { title: last.team === YOU ? 'YOU' : 'RIVAL', color: last.team === YOU ? COLORS.you : '#d2a8ff', words: `Stone ${last.number} ${last.story}`, plan });
  if (yours) {
    if (slide) return drawCallCard(pen, { title: slide.zone, color: COLORS.you, words: slide.stone.hasTouched ? 'Contact!' : 'Hold SPACE to sweep: further and straighter', plan });
    if (phase === 'weighing') return drawCallCard(pen, { title: 'LAST STONE', color: COLORS.you, words: 'Weighing it up', plan });
    const weight = weightFromPull(game.pull);
    return drawCallCard(pen, { title: 'YOUR STONE', color: COLORS.you, words: weight ? `${weight.zone.name}: let go to throw` : 'Pull back on the ice, then let go', hints: ['Up or down sets the line', 'Pick a stone: 1 to 8'], plan });
  }
  const words = phase === 'thinking' ? 'Thinking it over' : game.call.words;
  drawCallCard(pen, { title: 'RIVAL CALLS', color: '#d2a8ff', words, plan });
}

function drawUnderTheHouse(pen, game, yours) {
  const { match, phase, slide } = game;
  if (game.hardHit && slide) return drawBigNews(pen, hardHitNews(game.hardHit, slide));
  if (phase === 'end') return drawBigNews(pen, endNews(match.ends.at(-1), game.grades.at(-1)));
  if (phase === 'choice') return drawBigNews(pen, { headline: 'TAKE ONE, OR KEEP THE HAMMER?', below: 'Both numbers come from simulated throws and ends, from this very position.' });
  const moving = phase === 'slide';
  const team = slide ? slide.stone.team : phase === 'plan' ? YOU : teamUp(match);
  const energy = (moving ? match.ice.sweeperEnergy : match.sweeperEnergy[team]) / FRESH_ENERGY;
  drawBottomRow(pen, {
    nth: moving ? match.nth : match.nth - (phase === 'look' ? 1 : 0),
    pull: phase === 'aim' ? game.pull : 0,
    turn: game.turn,
    called: slide?.called ?? weightFromPull(phase === 'aim' ? game.pull : 0)?.speed,
    thrown: slide?.thrown,
    energy,
    gained: slide?.gained ?? null,
    isSweeping: moving && match.ice.sweepStrength > 0,
    isYours: team === YOU,
  });
}
