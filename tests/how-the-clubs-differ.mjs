// Shows that each club really plays its own way: node tests/how-the-clubs-differ.mjs [matches each] [club,club...] [your temper]
import { CLUBS } from '../game/src/rivals/eight-clubs-play-eight-ways.js';
import { shareOf } from './margin-of-error.mjs';
import { playMatches } from './play-matches.mjs';

const count = Number(process.argv[2] ?? 80);
const names = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : CLUBS.map(({ name }) => name);
const yours = process.argv[4] ?? 'full';
for (const name of names) {
  const matches = await playMatches(count, { tempers: [yours, name] }, 9001);
  const kinds = {};
  for (const match of matches) for (const [kind, times] of Object.entries(match.kinds[1])) kinds[kind] = (kinds[kind] ?? 0) + times;
  const all = Object.values(kinds).reduce((a, b) => a + b);
  const ends = matches.flatMap((match) => match.ends);
  const lost = matches.reduce((sum, match) => sum + match.chipsTaken[0], 0) / count;
  const big = ends.filter((end) => Math.abs(end.points) >= 3).length;
  const chips = matches.reduce((sum, match) => sum + match.chipsTaken[1], 0) / count;
  const won = matches.filter((match) => match.winner === 1).length;
  const flag = won / count < 0.25 ? ' TOO WEAK' : won / count > 0.55 ? ' TOO STRONG' : '';
  console.log(`${name}: won ${shareOf(won, count)}${flag}; ${['take-out', 'guard', 'draw', 'freeze', 'through'].map((kind) => `${kind} ${Math.round((100 * (kinds[kind] ?? 0)) / all)}%`).join(', ')}; chips taken ${chips.toFixed(1)}; chips on your stones ${lost.toFixed(1)}; ends of three or more ${big}; blank ends ${ends.filter((end) => end.points === 0).length} of ${ends.length}`);
}
