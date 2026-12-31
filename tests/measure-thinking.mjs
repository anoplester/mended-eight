// How long the rival thinks, against an older build, one position after another on one core. The positions are from real matches, granite and all.
//   node tests/measure-thinking.mjs <folder of the older build> [matches]
import { pathToFileURL } from 'node:url';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { luckFromSeed, throwByHand } from '../game/src/luck/same-seed-same-luck.js';
import { finishThrow, startMatch, startNextEnd, throwStone } from '../game/src/match/five-of-eight-stones-each-end.js';
import * as now from '../game/src/rivals/rival-skip-draws-or-takes-out.js';

const before = await import(pathToFileURL(`${process.argv[2]}/game/src/rivals/rival-skip-draws-or-takes-out.js`).href);
const spent = { now: [], before: [] };
const time = (skip, match, seed) => {
  const began = performance.now();
  const call = skip.finishThinking(skip.thinkOverShot(match, luckFromSeed(seed)));
  return [call, performance.now() - began];
};
for (let seed = 2001; seed < 2001 + Number(process.argv[3] ?? 3); seed += 1) {
  const match = startMatch(SHEET, { hammer: seed % 2 });
  while (!match.isOver && match.endNumber <= 4) {
    // Turn about, so neither always goes first.
    const older = () => time(before, match, seed + match.nth)[1];
    let took = match.nth % 2 ? older() : null;
    const [call, mine] = time(now, match, seed + match.nth);
    took ??= older();
    spent.now.push(mine);
    spent.before.push(took);
    throwStone(match, call.number, throwByHand(call, luckFromSeed(seed * 31 + match.nth)));
    slideUntilRest(match.ice);
    if (finishThrow(match).end !== null && !match.isOver) startNextEnd(match);
  }
}
const sum = (list) => list.reduce((a, b) => a + b, 0);
console.log(`${spent.now.length} throws: now ${(sum(spent.now) / spent.now.length).toFixed(0)} ms, before ${(sum(spent.before) / spent.before.length).toFixed(0)} ms, ${(sum(spent.now) / sum(spent.before)).toFixed(2)} times as long; longest ${Math.max(...spent.now).toFixed(0)} against ${Math.max(...spent.before).toFixed(0)} ms`);
