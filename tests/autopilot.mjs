// Plays the player's side through the same functions the mouse and keys call, for the page test and the
// screenshots. It thinks like the rival skip, with its own luck, so the match's luck is untouched.
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { bellLuck, luckFromSeed, throwByHand } from '../game/src/luck/same-seed-same-luck.js';
import { CARELESS_HAND, pullForWeight } from '../game/src/shots/drag-sets-line-and-weight.js';
import { callSweepers, finishThinking, thinkOverShot } from '../game/src/rivals/rival-skip-draws-or-takes-out.js';
import { stonesLeftToPick } from '../game/src/match/five-of-eight-stones-each-end.js';
import { plansOnOffer } from '../game/src/plans/each-end-is-graded-against-your-plan.js';
import { callPlan, choose, flipTurn, goOn, letGo, passTime, pickStone, setAim } from '../game/src/turns/you-and-the-rival-take-turns.js';

/** Ways to play your side, as a player might: 'full' sees only the best shot; the others lean to what they like. */
const STYLES = {
  full: 'full',
  guards: { likes: ({ kind }) => (kind === 'guard' ? 0.07 : kind === 'draw' ? 0.03 : kind === 'take-out' ? -0.04 : 0) },
  /** Fills the sheet: draws and freezes into the rings, guards early, and as few hits as it can. */
  fills: { likes: ({ kind }, { nth }) => (kind === 'take-out' ? -0.2 : kind === 'guard' ? (nth <= 4 ? 0.06 : 0) : 0.08) },
  /** With the hammer: guards out in front, and only what stands in the rings is hit, so the last stone finds a full sheet and a nearly empty house. */
  waits: {
    likes: ({ kind, target }, { hasHammer, nth }) => {
      if (!hasHammer) return 0;
      if (kind === 'guard') return nth <= 4 ? 0.3 : 0.12;
      if (kind === 'take-out') return target && target.x < -1.95 ? -0.3 : 0.2;
      return -0.15;
    },
  },
};

/** `keepsChipped` throws fresh stones first, so a chipped one is left for curling behind guards at the end; `keepsFresh` the other way round. `playsFor` names the plans it calls and plays for with the hammer, end by end, as 'BLANK,SCORE TWO'; the last one stays, and 'BLANK,' plays end 1 for a blank and the rest in its `style`. */
export function autopilot(seed, { keepsChipped = false, keepsFresh = false, playsFor = null, style = 'full' } = {}) {
  const luck = luckFromSeed(seed * 7919 + 13);
  const wanted = playsFor?.split(',') ?? [];
  const planFor = ({ match }) => (match.hammer === 0 ? wanted[Math.min(match.endNumber, wanted.length) - 1] : null) || null;
  return {
    /** Set the aim for the skip's own idea of the best shot. */
    aim(game) {
      const call = finishThinking(thinkOverShot(game.match, luck, { plan: planFor(game), temper: planFor(game) ? 'full' : STYLES[style] }));
      if (keepsChipped) call.number = stonesLeftToPick(game.match, 0).reduce((a, b) => (b.chips < a.chips ? b : a)).number;
      if (keepsFresh) call.number = stonesLeftToPick(game.match, 0).reduce((a, b) => (b.chips > a.chips ? b : a)).number;
      // The same wandering hand as the rival's.
      const hand = throwByHand(call, luck);
      pickStone(game, call.number);
      if (game.turn !== call.turn) flipTurn(game);
      setAim(game, { pull: pullForWeight(call.weight), line: Math.tan(hand.angle) * -SHEET.releaseLine });
    },
    release(game) {
      letGo(game, 0.45 * CARELESS_HAND * bellLuck(luck));
      game.slide.orders = callSweepers(game.match, luck);
    },
    /** Answer whatever the game is asking. Answers false when it is not asking. */
    act(game) {
      if (game.phase === 'plan') callPlan(game, planFor(game) ?? plansOnOffer(game.match.hammer === 0)[game.match.hammer === 1 ? 1 : 0]);
      else if (game.phase === 'choice') choose(game, game.choice.one.winsCountingMisses >= game.choice.blank.winsCountingMisses ? 'one' : 'blank');
      else if (game.phase === 'end') goOn(game);
      else if (game.phase === 'aim') {
        this.aim(game);
        this.release(game);
      } else return false;
      return true;
    },
  };
}

/** Run the clock until the game asks for something, or `stopAt(game)` is true. */
export function runOn(game, stopAt = () => false, seconds = 0.05) {
  for (let i = 0; i < 20000; i += 1) {
    if (stopAt(game)) return true;
    if (['plan', 'choice', 'aim', 'end', 'result'].includes(game.phase)) return false;
    passTime(game, seconds, false, 1e6);
  }
  throw new Error(`stuck in ${game.phase}`);
}
