// Is loose granite worth having? The same seeds with it and without: how often the skip plays another way because of it, how
// often it lies there, whether a mixed player still beats the two one-sided ones, and what is thrown.
//   node tests/do-loose-chips-matter.mjs <with|without> <self|never|always> [matches] [first seed]     (parts to run side by side; LANES=4 each)
import { playMatches } from './play-matches.mjs';

const [which = 'with', part = 'self', countText = '200', firstText = '1001'] = process.argv.slice(2);
const [count, first, leavesPieces] = [Number(countText), Number(firstText), which === 'with'];
const total = (list, of) => list.reduce((sum, each) => sum + of(each), 0);
const share = (some, whole) => `${((100 * some) / whole).toFixed(1)}% (${some} of ${whole})`;

if (part === 'self') {
  const all = await playMatches(count, { leavesPieces, comparesCalls: leavesPieces }, first);
  const sum = (name) => total(all, (match) => match.pieces[name]);
  const throws = sum('throws');
  if (leavesPieces) {
    console.log(`another shot, weight or line: ${share(sum('otherShot') + sum('otherWeightOrLine'), throws)}; another shot ${share(sum('otherShot'), throws)}`);
    console.log(`pieces on the ice: ${share(sum('lying'), throws)}; crossed ${share(sum('crossed'), throws)}; pushed ${share(sum('pushed'), throws)}; ${(sum('atTheEnd') / count).toFixed(1)} at the end of a match`);
  }
  const kinds = (...names) => total(all, (match) => total(match.kinds, (each) => total(names, (name) => each[name] ?? 0)));
  console.log(`${which}: draws and freezes ${share(kinds('draw', 'freeze'), throws)}; take-outs ${share(kinds('take-out'), throws)}; guards ${share(kinds('guard'), throws)}`);
  const ends = all.flatMap((match) => match.ends);
  console.log(`${which}: steals ${share(ends.filter((end) => end.points < 0).length, ends.length)}; blanks ${share(ends.filter((end) => end.points === 0).length, ends.length)}; chips a side ${(total(all, (match) => match.chipsTaken[0] + match.chipsTaken[1]) / count / 2).toFixed(1)}`);
} else {
  const temper = `${part} hits`;
  const one = await playMatches(count / 2, { tempers: ['full', temper], leavesPieces }, first);
  const two = await playMatches(count / 2, { tempers: [temper, 'full'], leavesPieces }, first);
  console.log(`${which}: the full skip beats ${temper} in ${share(one.filter((match) => match.winner === 0).length + two.filter((match) => match.winner === 1).length, count)}`);
}
