// Plays a match up to a moment worth a picture: in the page for the photographs, or alone to look for good ones.
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { pullForWeight } from '../game/src/shots/drag-sets-line-and-weight.js';
import { scoreEnd } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';
import { shotsWorthTrying } from '../game/src/rivals/shots-worth-trying.js';
import { tryShot } from '../game/src/rivals/rival-skip-draws-or-takes-out.js';
import { choose, flipTurn, letGo, passTime, pickStone, setAim } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { viewFor } from '../game/src/screen/camera-closes-in-on-the-house.js';
import { autopilot, runOn } from './autopilot.mjs';

/** Play `game` on to the wanted moment. Answers what is on the ice then, or null if this match never gets there. */
export function playTo(game, { seed, moment, keepsChipped, gap = 0, fromEnd = 2, stones = 0, playsFor = null }) {
  const pilot = autopilot(seed, { keepsChipped, playsFor });
  const { match } = game;
  while (game.phase !== 'result') {
    if (moment === 'cover' && game.phase === 'choice' && match.endNumber >= fromEnd) {
      const lying = match.ice.stones.filter((stone) => stone.inPlay);
      // The stone about to be thrown counts too.
      if (lying.length + 1 >= stones && [0, 1].every((team) => lying.filter((stone) => stone.team === team).length + (team === 0 ? 1 : 0) >= 2)) {
        const { one, blank } = game.choice;
        const thrown = drawForOne(game);
        if (thrown !== null) return { end: match.endNumber, one: one.winsCountingMisses, blank: blank.winsCountingMisses, ...thrown };
        continue;
      }
    }
    pilot.act(game);
    if (moment === 'hit' && runOn(game, (now) => now.hardHit?.chipped.some((stone) => stone.team === 0) && now.slide?.stone.team === 0 && match.endNumber >= fromEnd && Math.abs(now.slide.touch?.gap ?? 0) >= gap && now.hardHit.x > -1.6 && match.ice.stones.filter((stone) => stone.inPlay).length >= stones)) {
      // A moment later, so the stones have parted.
      passTime(game, 0.1);
      return { closeness: Math.round(viewFor(game).scale), chipped: game.hardHit.chipped, gap: game.slide.touch.gap, end: match.endNumber, score: match.score, lying: match.ice.stones.filter((stone) => stone.inPlay).length };
    }
    runOn(game);
  }
  return moment === 'result' ? { score: match.score, decided: game.decided, taken: match.sets[0].reduce((sum, stone) => sum + stone.chips - stone.chipsBefore, 0), plans: game.grades.map((grade) => grade.made), lying: match.ice.stones.filter((stone) => stone.inPlay).length } : null;
}

/** Metres before the button: near enough to see where it goes, far enough that both paths still show. */
const PHOTOGRAPHED_AT = -2.3;

/** The last stone, thrown to take the point with the most chipped stone left, light enough to need the brooms. */
function drawForOne(game) {
  const { match } = game;
  choose(game, 'one');
  const held = match.sets[0].filter((stone) => !stone.thrown).reduce((a, b) => (b.chips > a.chips ? b : a));
  const lying = match.ice.stones.filter((stone) => stone.inPlay);
  const good = shotsWorthTrying(lying, SHEET, 0, match.nth, [held]).filter((idea) => {
    if (idea.kind !== 'draw' && idea.kind !== 'freeze') return false;
    const after = tryShot(match.ice, lying, 0, match.nth, held, { speed: idea.weight.speed, angle: idea.angle, turn: idea.turn });
    return scoreEnd(after.stones, SHEET).team === 0;
  });
  const [idea] = good;
  if (!idea) return null;
  pickStone(game, held.number);
  if (game.turn !== idea.turn) flipTurn(game);
  setAim(game, { pull: pullForWeight(idea.weight) - 0.05, line: Math.tan(idea.angle) * -SHEET.releaseLine });
  letGo(game, 0);
  game.slide.orders = { from: 6, to: 60 };
  runOn(game, (now) => now.phase !== 'slide' || now.slide.touch !== null || now.slide.stone.x > PHOTOGRAPHED_AT, 0.02);
  if (game.phase !== 'slide' || game.slide.touch !== null || !(game.slide.gained > 0.6)) return null;
  return { closeness: Math.round(viewFor(game).scale), chips: held.chips, number: held.number, score: match.score, inPlay: lying.length + 1, gained: game.slide.gained };
}
