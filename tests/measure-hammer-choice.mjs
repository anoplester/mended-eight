// How often the last stone really offers "take one" and "blank": node tests/measure-hammer-choice.mjs [matches]
import { shareOf as share } from './margin-of-error.mjs';
import { playMatches } from './play-matches.mjs';

const all = await playMatches(Number(process.argv[2] ?? 60), { weighsHammer: true }, 4001);
const choices = all.flatMap((match) => match.choices);
const real = choices.filter(Boolean);
const ends = all.flatMap((match) => match.ends);
console.log(`both options real before ${share(real.length, choices.length)} last stones, in ${share(all.filter((m) => m.choices.some(Boolean)).length, all.length)} matches`);
console.log(`hammer side scores in ${share(ends.filter((end) => end.points > 0).length, ends.length)} ends`);
console.log(`blank ends ${share(ends.filter((end) => end.points === 0).length, ends.length)}, steals ${share(ends.filter((end) => end.points < 0).length, ends.length)}`);
console.log(`blanking wins more often afterwards in ${share(real.filter((each) => each.blank.winsAfter > each.one.winsAfter).length, real.length)} of those choices`);
const gains = real.map((each) => each.blank.winsCountingMisses - each.one.winsCountingMisses);
console.log(`with missed shots counted, blanking is better in ${share(gains.filter((gain) => gain > 0).length, real.length)}; the two are within 3 points in ${gains.filter((gain) => Math.abs(gain) < 0.03).length}; mean difference ${((100 * gains.reduce((a, b) => a + b, 0)) / real.length).toFixed(1)} points`);
for (const each of real.slice(0, 6)) console.log(`  end ${each.endNumber}, lead ${each.lead}: one works ${each.one.shotWorks.toFixed(2)} then wins ${each.one.winsAfter.toFixed(2)}; blank works ${each.blank.shotWorks.toFixed(2)} then wins ${each.blank.winsAfter.toFixed(2)}`);
