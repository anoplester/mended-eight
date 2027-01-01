// Mouse, touch and keys. Pull back from anywhere on the ice for weight, up or down for the line, let go to
// throw. Every action also has a key.
import { stonesLeftToPick } from '../match/five-of-eight-stones-each-end.js';
import { plansOnOffer } from '../plans/each-end-is-graded-against-your-plan.js';
import { YOU, callPlan, choose, flipTurn, goOn, letGo, pickStone, restTheHand, setAim, swapTheTwo, weighBeside } from '../turns/you-and-the-rival-take-turns.js';
import { twoStonesOneAim } from '../turns/two-stones-one-aim.js';
import { isOnTheOtherRing, otherButton, swapButton } from './two-paths-with-numbered-rings.js';
import { HOUSE, PICTURE } from './where-things-go-on-screen.js';
import { choiceButton, continueButton, isRackShown, planButton, rackSpot } from './rack-plan-and-hammer-cards.js';
import { turnButton } from './called-weight-and-tired-sweepers.js';
import { playAgainButton } from './match-result-by-end-and-plan.js';

const FULL_PULL_PIXELS = 420;
const HAND_SPEED_OVER_MS = 100;
const KEY_PULL = 0.01;
const KEY_LINE = 0.04;

const isIn = (box, x, y) => x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;

/** `getGame` answers the match now on screen; or null between matches; `again` closes a finished one. Answers { isSweeping() }. */
export function listenForThrows(canvas, getGame, again) {
  let drag = null;
  let sweepKey = false;
  let sweepTouch = false;

  const at = (event) => {
    const box = canvas.getBoundingClientRect();
    return [((event.clientX - box.left) * PICTURE.width) / box.width, ((event.clientY - box.top) * PICTURE.height) / box.height];
  };
  const aim = (x, y) => setAim(getGame(), { pull: (drag.x - x) / FULL_PULL_PIXELS, line: drag.line + (y - drag.y) / drag.scale });

  canvas.addEventListener('pointerdown', (event) => {
    const game = getGame();
    if (game === null) return;
    const [x, y] = at(event);
    if (press(game, x, y, again, event.shiftKey || event.button === 2)) return;
    const onIce = isIn(HOUSE, x, y);
    if (game.phase === 'aim' && onIce) {
      canvas.setPointerCapture(event.pointerId);
      drag = { x, y, line: game.line, scale: HOUSE.scale, trail: [] };
    } else if (game.phase === 'slide') sweepTouch = true;
  });
  // The right button on the rack weighs that stone beside the held one.
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', (event) => {
    if (!drag) return;
    aim(...at(event));
    drag.trail.push({ at: performance.now(), pull: getGame().pull });
  });
  canvas.addEventListener('pointerup', (event) => {
    sweepTouch = false;
    if (!drag) return;
    aim(...at(event));
    // How fast the hand was still pulling over the last tenth of a second.
    const recent = drag.trail.filter((point) => performance.now() - point.at < HAND_SPEED_OVER_MS);
    drag = null;
    letGo(getGame(), recent.length > 1 ? ((getGame().pull - recent[0].pull) * 1000) / HAND_SPEED_OVER_MS : 0);
    restTheHand(getGame());
  });
  const stop = () => {
    if (drag && getGame()) setAim(getGame(), { pull: 0 });
    if (drag && getGame()) restTheHand(getGame());
    drag = null;
    sweepKey = false;
    sweepTouch = false;
  };
  canvas.addEventListener('pointercancel', stop);
  addEventListener('blur', stop);

  addEventListener('keydown', (event) => {
    if (getGame() === null) return;
    if (event.code === 'Space') sweepKey = true;
    if (/^(Space|Arrow|Enter)/.test(event.code)) event.preventDefault();
    pressKey(getGame(), event, again);
  });
  addEventListener('keyup', (event) => {
    if (event.code === 'Space') sweepKey = false;
  });
  return { isSweeping: () => sweepKey || sweepTouch };
}

/** `isForTheOther` is a click with Shift or the right button. */
function press(game, x, y, again, isForTheOther) {
  if (game.phase === 'result') return isIn(playAgainButton(), x, y) ? (again(), true) : true;
  if (game.phase === 'plan') {
    const plans = plansOnOffer(game.match.hammer === YOU);
    const i = plans.findIndex((_, each) => isIn(planButton(each), x, y));
    if (i >= 0) {
      callPlan(game, plans[i]);
      return true;
    }
  }
  if (game.phase === 'choice') {
    const i = [0, 1].findIndex((each) => isIn(choiceButton(each), x, y));
    if (i >= 0) choose(game, ['one', 'blank'][i]);
    return i >= 0;
  }
  if (game.phase === 'end') {
    if (isIn(continueButton(), x, y)) goOn(game);
    return true;
  }
  const stone = isRackShown(game) && stonesLeftToPick(game.match, YOU).find(({ number }) => Math.hypot(rackSpot(number).x - x, rackSpot(number).y - y) < 34);
  if (stone) isForTheOther ? weighBeside(game, stone.number) : pickStone(game, stone.number);
  const onTurnButton = game.phase === 'aim' && isIn(turnButton, x, y);
  if (onTurnButton) flipTurn(game);
  const two = twoStonesOneAim(game);
  const isSwap = Boolean(two?.beside) && (isIn(swapButton, x, y) || isOnTheOtherRing(two, game.match.ice.stones, x, y));
  const isAnother = Boolean(two?.beside) && isIn(otherButton, x, y);
  if (isSwap) swapTheTwo(game);
  if (isAnother) weighBeside(game);
  return Boolean(stone) || onTurnButton || isSwap || isAnother;
}

function pressKey(game, event, again) {
  const digit = /^(?:Digit|Numpad)([1-8])$/.exec(event.code)?.[1];
  const step = event.shiftKey ? 5 : 1;
  if (event.code === 'Enter' && !event.repeat) {
    if (game.phase === 'end') goOn(game);
    else if (game.phase === 'result') again();
    else letGo(game, 0);
  } else if (event.code === 'KeyT' && !event.repeat) flipTurn(game);
  else if (event.code === 'KeyX' && !event.repeat) swapTheTwo(game);
  else if (event.code === 'KeyC' && !event.repeat) weighBeside(game);
  else if (event.code === 'ArrowLeft') setAim(game, { pull: game.pull === 0 ? 0.5 : game.pull + KEY_PULL * step });
  else if (event.code === 'ArrowRight') setAim(game, { pull: game.pull - KEY_PULL * step });
  else if (event.code === 'ArrowUp') setAim(game, { line: game.line - KEY_LINE * step });
  else if (event.code === 'ArrowDown') setAim(game, { line: game.line + KEY_LINE * step });
  else if (digit && !event.repeat) {
    const number = Number(digit);
    if (game.phase === 'plan') {
      const plan = plansOnOffer(game.match.hammer === YOU)[number - 1];
      if (plan) callPlan(game, plan);
    } else if (game.phase === 'choice') {
      if (number <= 2) choose(game, ['one', 'blank'][number - 1]);
    } else if (event.shiftKey) weighBeside(game, number);
    else pickStone(game, number);
  }
}
