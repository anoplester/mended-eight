// What chips do to a slide: the rough edge drags, so the stone stops sooner, and it bites the ice,
// so the stone curls more.

const EXTRA_DRAG_PER_CHIP = 0.012;
const EXTRA_CURL_PER_CHIP = 0.13;

/** How many times a fresh stone's friction this many chips cause. */
export function dragFromChips(chips) {
  return 1 + EXTRA_DRAG_PER_CHIP * chips;
}

/** How many times a fresh stone's sideways pull this many chips cause. */
export function curlFromChips(chips) {
  return 1 + EXTRA_CURL_PER_CHIP * chips;
}
