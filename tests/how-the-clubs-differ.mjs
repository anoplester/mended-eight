// Shows that each club really plays its own way: node tests/how-the-clubs-differ.mjs [matches each]
import { CLUBS } from '../game/src/rivals/four-clubs-play-four-ways.js';
import { playMatches } from './play-matches.mjs';

const count = Number(process.argv[2] ?? 80);
for (const { name } of CLUBS) {
  const matches = await playMatches(count, { tempers: ['full', name] }, 9001);
  const kinds = {};
  for (const match of matches) for (const [kind, times] of Object.entries(match.kinds[1])) kinds[kind] = (kinds[kind] ?? 0) + times;
  const all = Object.values(kinds).reduce((a, b) => a + b);
  const ends = matches.flatMap((match) => match.ends);
  const chips = matches.reduce((sum, match) => sum + match.chipsTaken[1], 0) / count;
  console.log(`${name}: won ${matches.filter((match) => match.winner === 1).length} of ${count}; ${['take-out', 'guard', 'draw', 'freeze', 'through'].map((kind) => `${kind} ${Math.round((100 * (kinds[kind] ?? 0)) / all)}%`).join(', ')}; chips taken ${chips.toFixed(1)}; blank ends ${ends.filter((end) => end.points === 0).length} of ${ends.length}`);
}
