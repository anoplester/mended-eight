// Does damage hurt? A fresh set against a worn one, both with the full skip: node tests/worn-against-fresh.mjs [matches]
import { playMatches } from './play-matches.mjs';

const count = Number(process.argv[2] ?? 100);
for (const worn of (process.argv[3] ?? "2,4").split(",").map(Number)) {
  const old = () => Array.from({ length: 8 }, () => worn);
  const fresh = () => old().map(() => 0);
  const half = Math.ceil(count / 2);
  const one = await playMatches(half, { chips: [fresh(), old()] }, 2001);
  const two = await playMatches(half, { chips: [old(), fresh()] }, 2001);
  const wins = one.filter((m) => m.winner === 0).length + two.filter((m) => m.winner === 1).length;
  console.log(`a fresh set beat a set with ${worn} chips on every stone in ${wins} of ${2 * half} matches`);
}
