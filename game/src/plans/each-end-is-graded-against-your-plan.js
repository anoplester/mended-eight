// Before an end the player calls a plan. After it, the plan is graded against the real score, and the one
// throw that moved the end most is named as the cause.

export const PLANS = {
  'SCORE TWO': 'two points or more',
  STEAL: 'score without the hammer',
  BLANK: 'nobody scores: hit everything',
};

/** How often a skip that plays only for a plan makes it, with and without the hammer (tests/measure-plans.mjs). */
export const HOW_OFTEN_MADE = {
  with: { 'SCORE TWO': 0.51, BLANK: 0.15 },
  without: { 'SCORE TWO': 0.06, STEAL: 0.2, BLANK: 0.5 },
};

/** Steal only means something without the hammer. */
export const plansOnOffer = (hasHammer) => Object.keys(PLANS).filter((plan) => plan !== 'STEAL' || !hasHammer);

/** `points` is the hammer side's score, minus when the other side scored. */
export function isPlanMade(plan, team, { hammer, points }) {
  const mine = team === hammer ? points : -points;
  if (plan === 'SCORE TWO') return mine >= 2;
  if (plan === 'STEAL') return team !== hammer && mine >= 1;
  return points === 0;
}

/**
 * Grade an end. `readings` is the chance the plan was made, read before the first stone and after each of
 * the ten. The cause is the throw that moved that chance furthest towards how the end came out.
 */
export function gradeEnd(plan, team, end, readings) {
  const points = end.team === null ? 0 : end.team === end.hammer ? end.points : -end.points;
  const made = isPlanMade(plan, team, { hammer: end.hammer, points });
  let cause = null;
  for (const [i, done] of end.throws.entries()) {
    const moved = (readings[i + 1] - readings[i]) * (made ? 1 : -1);
    if (cause === null || moved > cause.moved) cause = { ...done, moved };
  }
  return { plan, made, cause };
}
