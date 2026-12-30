// Plays the player's side through the same functions the mouse and keys call, for the page test and the
// screenshots. It thinks like the rival skip, with its own luck, so the match's luck is untouched.
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { bellLuck, luckFromSeed, throwByHand } from '../game/src/luck/same-seed-same-luck.js';
import { CARELESS_HAND, pullForWeight } from '../game/src/shots/drag-sets-line-and-weight.js';
import { callSweepers, finishThinking, thinkOverShot } from '../game/src/rivals/rival-skip-draws-or-takes-out.js';
import { stonesLeftToPick } from '../game/src/match/four-ends-five-of-eight-stones.js';
import { plansOnOffer } from '../game/src/plans/each-end-is-graded-against-your-plan.js';
import { callPlan, choose, flipTurn, goOn, letGo, passTime, pickStone, setAim } from '../game/src/turns/you-and-the-rival-take-turns.js';

/** `keepsChipped` throws fresh stones first, so a chipped one is left for curling behind guards at the end. `playsFor` is a plan it plays for with the hammer. */
export function autopilot(seed, { keepsChipped = false, playsFor = null } = {}) {
  const luck = luckFromSeed(seed * 7919 + 13);
  return {
    /** Set the aim for the skip's own idea of the best shot. */
    aim(game) {
      const call = finishThinking(thinkOverShot(game.match, luck, { plan: game.match.hammer === 0 ? playsFor : null }));
      if (keepsChipped) call.number = stonesLeftToPick(game.match, 0).reduce((a, b) => (b.chips < a.chips ? b : a)).number;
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
      if (game.phase === 'plan') callPlan(game, plansOnOffer(game.match.hammer === 0)[game.match.hammer === 1 ? 1 : 0]);
      else if (game.phase === 'choice') choose(game, game.choice.one.shotWorks * game.choice.one.winsAfter > game.choice.blank.shotWorks * game.choice.blank.winsAfter ? 'one' : 'blank');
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
