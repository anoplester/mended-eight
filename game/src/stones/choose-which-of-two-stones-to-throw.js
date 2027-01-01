// The decision of every throw: which of your own stones to send. You hold one, and one other of yours is weighed beside it for
// the very same weight, line and turn. Both are thrown again and again by the same hands, and one plain question is asked of
// both. No ice is known in here: whoever asks says how one throw is made, and that is always the real slide.

/** How many real throws of each stone stand behind a chance. */
export const THROWS_OF_EACH = 200;
/** A lead must be this many times its own margin before one stone is called better: right 19 times in 20. */
const SURE_ENOUGH = 1.96;

/** As rough as each other, and as heavy if the throw strikes anything: weight never changes how a stone slides. */
export const wouldDoTheSame = (one, two, strikes) => one.chips === two.chips && (!strikes || one.mass === two.mass);

/** The stone weighed beside the held one: the one you `wanted` while it is free, or else the one whose chips differ most, then whose weight does. */
export function stoneBeside(left, held, wanted = null) {
  const others = left.filter((stone) => stone.number !== held.number);
  const differs = (stone) => 100 * Math.abs(stone.chips - held.chips) + Math.abs(stone.mass - held.mass);
  return others.find((stone) => stone.number === wanted) ?? others.reduce((a, b) => (a === null || differs(b) > differs(a) ? b : a), null);
}

/** The next free stone round the rack, to weigh beside the held one instead. */
export function nextBeside(left, held, beside) {
  const others = left.map((stone) => stone.number).filter((number) => number !== held).sort((a, b) => a - b);
  return others.find((number) => number > beside) ?? others[0] ?? null;
}

/** Take up stone `number`. Taking up the one beside swaps the two. Answers { held, beside }; `beside` null leaves it to stoneBeside. */
export const takeUp = (number, { held, beside, wanted }) => (number === beside ? { held: number, beside: held } : { held: number, beside: wanted === number ? null : wanted });

/**
 * Throw every one of `stones` with each hand in turn, so that luck is the same for all. `works(stone, hand)` makes one real throw and
 * says whether it did what was asked. A generator, so a page can draw in between. Answers a list of yes and no for each stone.
 */
export function* throwEachStone(stones, works, throws = THROWS_OF_EACH) {
  const answers = stones.map(() => []);
  for (let hand = 1; hand <= throws; hand += 1) for (const [i, stone] of stones.entries()) {
    answers[i].push(works(stone, hand));
    yield;
  }
  return answers;
}

export const chanceFrom = (answers) => answers.filter(Boolean).length / answers.length;

/** 1 if the first stone is better, -1 if the second is, 0 if these throws cannot tell. Only the hands that came out differently can. */
export function whichIsBetter(one, two) {
  const [first, second] = [one.filter((did, i) => did && !two[i]).length, two.filter((did, i) => did && !one[i]).length];
  // One throw off the lead, since throws come whole: five hands against none are not enough, six are.
  return Math.abs(first - second) - 1 > SURE_ENOUGH * Math.sqrt(first + second) ? Math.sign(first - second) : 0;
}
