// The balance run: real rival, seeded, seats swapped, side 0 against side 1.
//   node tests/balance.mjs <never|always|lean|self|worn> [matches]
import { playMatches } from './play-matches.mjs';

const [name, countText] = process.argv.slice(2);
const count = Number(countText ?? 200);
const pairs = {
  never: ['full', 'never hits'],
  always: ['full', 'always hits'],
  lean: ['draw first', 'take-out first'],
  self: ['full', 'full'],
  worn: ['full', 'full'],
};
const worn = () => [0, 0, 1, 1, 2, 3, 4, 5];
const chips = name === 'worn' ? [worn(), worn()] : undefined;
const [a, b] = pairs[name];
// The same seeds are played from both seats.
const [one, two] = [
  await playMatches(Math.ceil(count / 2), { tempers: [a, b], chips }, 1001),
  a === b ? [] : await playMatches(Math.floor(count / 2), { tempers: [b, a], chips }, 1001),
];
const all = [...one, ...two];
const firstWins = one.filter((m) => m.winner === 0).length + two.filter((m) => m.winner === 1).length;
const ends = all.flatMap((m) => m.ends);
const share = (test) => `${((100 * ends.filter(test).length) / ends.length).toFixed(1)}%`;
if (a !== b) console.log(`${a} beat ${b} in ${firstWins} of ${all.length} matches`);
const perSide = all.reduce((s, m) => s + m.chipsTaken[0] + m.chipsTaken[1], 0) / all.length / 2;
console.log(`${name}: ${all.length} matches, ${ends.length} ends: hammer scores ${share((e) => e.points > 0)} (two or more ${share((e) => e.points > 1)}), steals ${share((e) => e.points < 0)}, blanks ${share((e) => e.points === 0)}; chips a side ${perSide.toFixed(1)}; slowest stone ${Math.max(...all.map((m) => m.slowest)).toFixed(0)} ms`);
const hammerPoints = ends.reduce((s, e) => s + Math.max(0, e.points), 0) / ends.length;
const stolen = ends.reduce((s, e) => s + Math.max(0, -e.points), 0) / ends.length;
console.log(`points an end: hammer ${hammerPoints.toFixed(2)}, other side ${stolen.toFixed(2)}`);
const picks = all.reduce((s, m) => ({ fresh: s.fresh + m.picks.fresh, chipped: s.chipped + m.picks.chipped }), { fresh: 0, chipped: 0 });
console.log(`when the rack held both, the freshest stone was picked ${picks.fresh} times, a more chipped one ${picks.chipped}`);
