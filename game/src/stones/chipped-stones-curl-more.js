// What chips do to a slide: the rough edge drags, so the stone stops sooner, and it bites the ice,
// so the stone curls more.

const EXTRA_DRAG_PER_CHIP = 0.025;
const EXTRA_CURL_PER_CHIP = 0.26;

/** How rough a stone is. Damage compounds: the first chip is mild, the fourth is not. Two chips count as two. */
export function roughnessFrom(chips) {
  return chips * (0.6 + 0.2 * chips);
}

/** How many times a fresh stone's friction this much roughness causes. */
export function dragFromChips(roughness) {
  return 1 + EXTRA_DRAG_PER_CHIP * roughness;
}

/** How many times a fresh stone's sideways pull this much roughness causes. */
export function curlFromChips(roughness) {
  return 1 + EXTRA_CURL_PER_CHIP * roughness;
}
