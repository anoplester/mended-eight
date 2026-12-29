// What each kind of wear costs one side over many matches: node tests/what-wear-costs.mjs [matches] [name,name...]
import { playMatches } from './play-matches.mjs';

const all = (value) => Array(8).fill(value);
const fresh = all(0);
const WEAR = {
  'legs at 0.4': { legs: [0.4, 1] },
  'legs at 0.6': { legs: [0.6, 1] },
  'legs at 0.1': { legs: [0.1, 0.8] },
  'hand 1.6 times as unsteady': { shaky: [1.6, 1] },
  'hand 2.4 times as unsteady': { shaky: [2.4, 1] },
  'stones at 14 kg': { masses: [all(14), []] },
  'stones at 16 kg': { masses: [all(16), []] },
  'two chips a stone on good ice': { chips: [all(2), fresh] },
  'two chips a stone on the worst ice': { chips: [all(2), fresh], chipBite: 1.9 },
};
const count = Number(process.argv[2] ?? 100);
for (const name of process.argv[3]?.split(',') ?? Object.keys(WEAR)) {
  const matches = await playMatches(count, WEAR[name], 7001);
  console.log(`with ${name}, a side won ${matches.filter((match) => match.winner === 0).length} of ${count}`);
}
