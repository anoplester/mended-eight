// How often each plan is made by a skip that plays only for it (for a blank, by hitting everything): node tests/measure-plans.mjs [matches per plan]
import { playMatches } from './play-matches.mjs';

const count = Number(process.argv[2] ?? 24);
for (const plan of [null, 'SCORE TWO', 'STEAL', 'BLANK']) {
  const ends = (await playMatches(count, { plans: [plan, null], tempers: [plan === 'BLANK' ? 'always hits' : 'full', 'full'] }, 70001)).flatMap((match) => match.planned);
  const line = [true, false].map((withHammer) => {
    const some = ends.filter((end) => end.withHammer === withHammer);
    const names = Object.keys(some[0].made).filter((name) => plan === null || name === plan);
    return `${withHammer ? 'with' : 'without'} hammer: ${names.map((name) => `${name} ${some.filter((end) => end.made[name]).length} of ${some.length}`).join(', ') || '-'}`;
  });
  console.log(`playing for ${plan ?? 'the match'}: ${line.join(' | ')}`);
}
