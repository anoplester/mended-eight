// Is the advice in a club's line true? The same seeds against one club, with different habits on your side:
//   node tests/what-beats-each-club.mjs [matches each] [club] [your chips, like 00002222] [temper,temper...]
// Also: how often each side wins after leading at the end of the first end that scored.
import { playMatches } from './play-matches.mjs';

const [count = 80, club = 'Bakers Arch', set = '00000000', tempers = 'full,draw first,take-out first'] = process.argv.slice(2);
const yours = [...set].map(Number);
for (const temper of tempers.split(',')) {
  const matches = await playMatches(Number(count), { tempers: [temper, club], chips: [yours, Array(8).fill(0)] }, 20001);
  const lost = matches.reduce((sum, match) => sum + match.chipsTaken[0], 0) / matches.length;
  const first = matches.map(({ ends, winner }) => {
    const end = ends.find(({ points }) => points !== 0);
    return end && { leader: end.points > 0 ? end.hammer : 1 - end.hammer, winner };
  }).filter(Boolean);
  const kept = [0, 1].map((side) => first.filter(({ leader }) => leader === side)).map((led, side) => `${led.filter(({ winner }) => winner === side).length} of ${led.length}`);
  console.log(`${temper} against ${club}: you won ${matches.filter(({ winner }) => winner === 0).length} of ${matches.length}; chips on your stones ${lost.toFixed(1)}; led first and won: you ${kept[0]}, they ${kept[1]}`);
}
