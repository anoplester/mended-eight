// Plays full skip against full skip and prints the two measured tables the skip and the hammer choice use:
//   node tests/measure-ends.mjs [matches] [share of random exploring shots]
// Take ENDS_BY_HAMMER_SCORE from a run with 0 exploring, READING from one with 0.5 and 260 matches.
// ENDS_BY_HAMMER_SCORE goes in chance-to-win-from-score-ends-and-hammer.js, READING in
// read-the-ice-before-the-end-is-over.js. The skip's play depends on both, so run it again until they settle.
import { playMatches } from './play-matches.mjs';

const count = Number(process.argv[2] ?? 240);
const matches = await playMatches(count, { explores: Number(process.argv[3] ?? 0) }, 50001);

const table = {};
for (const match of matches) for (const end of match.ends) table[end.points] = (table[end.points] ?? 0) + 1;
const total = Object.values(table).reduce((a, b) => a + b, 0);
const share = (test) => `${((100 * Object.entries(table).filter(([k]) => test(Number(k))).reduce((a, [, n]) => a + n, 0)) / total).toFixed(1)}%`;
console.log(`${count} matches, ${total} ends: hammer scores ${share((k) => k > 0)}, steals ${share((k) => k < 0)}, blanks ${share((k) => k === 0)}`);
const ordered = Object.keys(table).map(Number).sort((a, b) => a - b);
console.log(`export const ENDS_BY_HAMMER_SCORE = { ${ordered.map((k) => `${k < 0 ? `'${k}'` : k}: ${table[k]}`).join(', ')} };`);

console.log('export const READING = [');
for (let nth = 1; nth <= 9; nth += 1) {
  const rows = matches.flatMap((match) => match.signs.filter((each) => each.nth === nth).map((each) => ({ x: each.signs, inHouse: each.inHouse, y: match.ends[each.endNumber - 1].points })));
  const row = leastSquares(rows.filter(({ y }) => y !== 0));
  const spread = Math.sqrt(rows.reduce((sum, { x, y }) => sum + (y - x.reduce((s, v, i) => s + v * row[i], 0)) ** 2, 0) / rows.length);
  console.log(`  [${[...row, spread].map((v) => Number(v.toFixed(3))).join(', ')}],`);
}
console.log('];');
console.log('export const BLANKS = [');
for (let nth = 1; nth <= 9; nth += 1) {
  const seen = [0, 1, 2, 3].map(() => [0.3, 6]);
  for (const match of matches) for (const each of match.signs) if (each.nth === nth) {
    seen[each.inHouse][1] += 1;
    if (match.ends[each.endNumber - 1].points === 0) seen[each.inHouse][0] += 1;
  }
  console.log(`  [${seen.map(([blanks, all]) => Number((blanks / all).toFixed(3))).join(', ')}],`);
}
console.log('];');
console.log(`chips taken a side a match ${(matches.reduce((sum, match) => sum + match.chipsTaken[0] + match.chipsTaken[1], 0) / count / 2).toFixed(1)}`);
const slowest = Math.max(...matches.map((match) => match.slowest));
console.log(`slowest stone ${slowest.toFixed(0)} ms; shots called:`, JSON.stringify(matches.reduce((all, match) => {
  for (const side of match.kinds) for (const [kind, n] of Object.entries(side)) all[kind] = (all[kind] ?? 0) + n;
  return all;
}, {})));

/** Ordinary least squares with a light pull towards zero, by elimination. */
function leastSquares(rows) {
  const n = rows[0].x.length;
  const m = Array.from({ length: n }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === j && i > 0 ? 3 : 0)));
  for (const { x, y } of rows) for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) m[i][j] += x[i] * x[j];
    m[i][n] += x[i] * y;
  }
  for (let i = 0; i < n; i += 1) {
    if (Math.abs(m[i][i]) < 1e-9) m[i][i] = 1;
    for (let k = 0; k < n; k += 1) {
      if (k === i) continue;
      const f = m[k][i] / m[i][i];
      for (let j = i; j <= n; j += 1) m[k][j] -= f * m[i][j];
    }
  }
  return m.map((line, i) => line[n] / line[i]);
}
