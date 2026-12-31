// Is pushing the pieces aside always right? Real throws from real matches, slid twice from the same release: brooms down only while pieces
// are just ahead, and no brooms at all. What each is worth is the chance to win the match, counted by the skip.
//   node tests/push-or-leave.mjs [matches] [first seed]
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { copyIce, slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { luckFromSeed, throwByHand } from '../game/src/luck/same-seed-same-luck.js';
import { finishThrow, startMatch, startNextEnd, teamUp, throwStone } from '../game/src/match/five-of-eight-stones-each-end.js';
import { callSweepers, finishThinking, thinkOverShot } from '../game/src/rivals/rival-skip-draws-or-takes-out.js';
import { MOST_POINTS, worthOfIce } from '../game/src/rivals/read-the-ice-before-the-end-is-over.js';
import { chanceAfterEnd } from '../game/src/hammer/chance-to-win-from-score-ends-and-hammer.js';
import { removedSafeGuard, scoreEnd } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';

const [count, first] = [Number(process.argv[2] ?? 6), Number(process.argv[3] ?? 1001)];
const nearAhead = (ice, stone) => ice.pieces.some((piece) => piece.x - stone.x > -0.1 && piece.x - stone.x < 1 && Math.abs(piece.y - stone.y) < 0.35);
const found = [];
for (let seed = first; seed < first + count; seed += 1) {
  const luck = luckFromSeed(seed * 7919 + 13);
  const match = startMatch(SHEET, { hammer: seed % 2 });
  while (true) {
    const team = teamUp(match);
    const { nth, hammer, endNumber } = match;
    const call = finishThinking(thinkOverShot(match, luck));
    throwStone(match, call.number, throwByHand(call, luck));
    if (match.ice.pieces.length > 0) {
      const worth = Array.from({ length: 2 * MOST_POINTS + 1 }, (_, i) => chanceAfterEnd(match, team, i - MOST_POINTS));
      const [left, pushed] = [false, true].map((pushes) => {
        const trial = copyIce(match.ice);
        const stone = trial.stones.find((each) => each.isThrown);
        slideUntilRest(trial, () => pushes && nearAhead(trial, stone));
        const stones = removedSafeGuard(match.before, trial.stones, team, nth, SHEET) ? match.before : trial.stones;
        const end = scoreEnd(stones, SHEET);
        return { wins: worthOfIce(stones, nth, hammer, SHEET, worth), x: stone.x, y: stone.y, inPlay: stone.inPlay, count: end.team === null ? 0 : end.team === team ? end.points : -end.points, moved: trial.pieces !== match.ice.pieces };
      });
      if (pushed.moved) found.push({ seed, endNumber, nth, kind: call.kind, score: match.score.join('-'), left, pushed, by: pushed.wins - left.wins });
    }
    const order = callSweepers(match, luck);
    slideUntilRest(match.ice, (now) => now.seconds >= order.from && now.seconds < order.to);
    if (finishThrow(match).end !== null) {
      if (match.isOver || match.endNumber >= 12) break;
      startNextEnd(match);
    }
  }
}
const better = found.filter(({ by }) => by > 0.02);
const worse = found.filter(({ by }) => by < -0.02);
console.log(`${found.length} throws with pieces in the way: pushing better in ${better.length}, worse in ${worse.length}, about the same in ${found.length - better.length - worse.length}`);
found.sort((a, b) => b.by - a.by);
const tell = ({ seed, endNumber, nth, kind, score, left, pushed }) => {
  const at = (each) => `${each.inPlay ? `stops at ${each.x.toFixed(2)}, ${each.y.toFixed(2)}` : 'off the ice'}, counts ${each.count}, wins ${(100 * each.wins).toFixed(0)}%`;
  return `  seed ${seed}, end ${endNumber}, stone ${nth}, ${kind}, ${score}: pushed aside: ${at(pushed)}; left lying: ${at(left)}`;
};
for (const each of [...found.slice(0, 3), ...found.slice(-3)]) console.log(tell(each));
