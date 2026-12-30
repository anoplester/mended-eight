// How sure a measured number is: every margin is 95%, two standard errors either way.

/** "36 of 80 (45% ±11)". */
export function shareOf(times, count) {
  const share = times / count;
  return `${times} of ${count} (${(100 * share).toFixed(0)}% ±${(196 * Math.sqrt((share * (1 - share)) / count)).toFixed(1)})`;
}

/** The mean of a list and its margin. */
export function meanOf(list) {
  const mean = list.reduce((a, b) => a + b, 0) / list.length;
  const spread = Math.sqrt(list.reduce((sum, value) => sum + (value - mean) ** 2, 0) / Math.max(1, list.length - 1));
  return { mean, margin: (1.96 * spread) / Math.sqrt(list.length) };
}

export const say = ({ mean, margin }, digits = 1) => `${mean.toFixed(digits)} ±${margin.toFixed(digits)}`;
