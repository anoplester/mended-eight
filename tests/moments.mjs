// Runs inside the page: plays the match on screen up to a moment worth a picture.
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { running } from '../game/src/start-the-match.js';
import { pullForWeight } from '../game/src/shots/drag-sets-line-and-weight.js';
import { scoreEnd } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';
import { shotsWorthTrying } from '../game/src/rivals/shots-worth-trying.js';
import { tryShot } from '../game/src/rivals/rival-skip-draws-or-takes-out.js';
import { choose, flipTurn, letGo, passTime, pickStone, setAim } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { autopilot, runOn } from './autopilot.mjs';

const LATE = 3;

export function playTo({ seed, moment, keepsChipped, gap = 0, chips = null }) {
  const game = running();
  // A set partway through its winter.
  if (chips) game.match.sets[0].forEach((stone, i) => Object.assign(stone, { chips: chips[i], chipsBefore: chips[i] }));
  const pilot = autopilot(seed, { keepsChipped });
  const { match } = game;
  while (game.phase !== 'result') {
    if (game.phase === 'choice' && match.endNumber >= LATE && (moment === 'choice' || moment === 'cover')) {
      const { one, blank } = game.choice;
      if (moment === 'choice') return { one, blank };
      return { one, blank, ...drawForOne(game) };
    }
    pilot.act(game);
    if (moment === 'hit' && runOn(game, (now) => now.hardHit?.chipped.some((stone) => stone.team === 0) && now.slide?.stone.team === 0 && match.endNumber >= 2 && Math.abs(now.slide.touch?.gap ?? 0) >= gap)) {
      // A moment later, so the stones have parted.
      passTime(game, 0.1);
      return { ...game.hardHit, gap: game.slide.touch.gap, end: match.endNumber, score: match.score, lying: match.ice.stones.filter((stone) => stone.inPlay).length };
    }
    runOn(game);
  }
  return moment === 'result' ? game.decided : 'moment not found';
}

/** The last stone, thrown to take the point with the most chipped stone left, light enough to need the brooms. */
function drawForOne(game) {
  const { match } = game;
  choose(game, 'one');
  const held = match.sets[0].filter((stone) => !stone.thrown).reduce((a, b) => (b.chips > a.chips ? b : a));
  const lying = match.ice.stones.filter((stone) => stone.inPlay);
  const good = shotsWorthTrying(lying, SHEET, 0, match.nth, [held]).filter((idea) => {
    if (idea.kind !== 'draw' && idea.kind !== 'freeze') return false;
    const after = tryShot(match.ice, lying, 0, match.nth, held.chips, { speed: idea.weight.speed, angle: idea.angle, turn: idea.turn });
    return scoreEnd(after.stones, SHEET).team === 0;
  });
  const [idea] = good;
  if (!idea) return { nothing: 'no draw for one here' };
  pickStone(game, held.number);
  if (game.turn !== idea.turn) flipTurn(game);
  setAim(game, { pull: pullForWeight(idea.weight) - 0.05, line: Math.tan(idea.angle) * -SHEET.releaseLine });
  letGo(game, 0);
  game.slide.orders = { from: 6, to: 60 };
  runOn(game, (now) => now.phase !== 'slide' || now.slide.stone.x > -1.6, 0.02);
  return { chips: held.chips, number: held.number, score: match.score, lying: lying.length, gained: game.slide?.gained };
}
