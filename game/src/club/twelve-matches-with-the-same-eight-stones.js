// One winter: twelve matches with the same eight stones. Chips, tired legs and worn ice carry from each
// match to the next unless a bill is paid. Plain data in and out, so it can be saved and tested.
import { FRESH_STONE_MASS } from '../stones/struck-stones-take-the-weight.js';
import { CLUBS } from '../rivals/eight-clubs-play-eight-ways.js';
import { TIN_HOLDS, earnings, priceOf, putInTheTin } from './purse-never-pays-for-everything.js';

export const MATCHES_IN_A_WINTER = 12;
const STONES = 8;
/** Matches grow as the winter closes in: four ends, six from the ninth match, and eight in the final. */
export const endsOfMatch = (played) => (played >= MATCHES_IN_A_WINTER - 1 ? 8 : played >= 8 ? 6 : 4);
/** A regrind takes every chip off a stone, and this much granite with them, for good. */
export const REGRIND_TAKES_KG = 0.9;
export const LIGHTEST_STONE = 13;
/** Each match unrested costs the sweepers this share of their strength, down to the least they ever have. */
export const LEGS_LOST_A_MATCH = 0.3;
export const LEAST_LEGS = 0.1;
/** On worn ice chips bite harder, for both sides: mild after one match, then steep, up to the worst the ice gets. */
const CHIPS_BITE_HARDER = 0.1;
export const WORST_ICE = 3;
/** The rivals keep their pairs at this strength and pick up chips as the winter goes on. */
const RIVAL_LEGS = 0.8;
/** Early in the winter the other clubs' hands are out of practice: one of these for each third of it. */
const SHAKY_HANDS = [1.4, 1.2, 1];
/** The four who sweep also throw: tired arms make a careless release stray this many times as far. Mild at first, then steep. */
export const releaseStrays = (legs) => 1 + 1.2 * (1 - legs) ** 2;

export function startWinter(seed) {
  return {
    seed,
    played: 0,
    purse: 0,
    legs: 1,
    iceWear: 0,
    stones: Array.from({ length: STONES }, (_, i) => ({ number: i + 1, chips: 0, mass: FRESH_STONE_MASS })),
    results: [],
    /** True from the end of a match until its bills are settled. */
    billsWait: false,
  };
}

export const isWinterOver = (winter) => winter.played >= MATCHES_IN_A_WINTER;
/** Each of the eight once, then the first four again, in better practice. */
export const clubFor = (played) => CLUBS[played % CLUBS.length];
export const chipBite = (iceWear) => 1 + CHIPS_BITE_HARDER * iceWear ** 2;
export const matchesWon = (winter) => winter.results.filter((each) => each.won).length;

/** How the next match starts: everything carried over, for both sides. */
export function nextMatch(winter) {
  const club = clubFor(winter.played);
  // One more chip in the rival's set for every match of the winter gone by.
  const theirs = Array.from({ length: STONES }, (_, i) => Math.floor((winter.played + STONES - 1 - i) / STONES));
  return {
    endsToPlay: endsOfMatch(winter.played),
    hammer: winter.played % 2,
    chips: [winter.stones.map((stone) => stone.chips), theirs],
    masses: [winter.stones.map((stone) => stone.mass), []],
    legs: [winter.legs, RIVAL_LEGS],
    chipBite: chipBite(winter.iceWear),
    rivalName: club.name,
    temper: club.temper,
    shaky: [releaseStrays(winter.legs), releaseStrays(RIVAL_LEGS) * SHAKY_HANDS[Math.floor((winter.played * SHAKY_HANDS.length) / MATCHES_IN_A_WINTER)]],
  };
}

/** Put a finished match in the book. `match` is the engine's, `plans` the plans called and how they went. */
export function bookMatch(winter, match, plans) {
  const [you, them] = match.score;
  const earned = earnings({ won: you > them, points: you, plans, iceWear: winter.iceWear });
  return {
    ...winter,
    played: winter.played + 1,
    purse: putInTheTin(winter.purse, earned.total),
    legs: Math.max(LEAST_LEGS, Math.round(100 * (winter.legs - LEGS_LOST_A_MATCH)) / 100),
    iceWear: Math.min(WORST_ICE, winter.iceWear + 1),
    stones: winter.stones.map((stone, i) => ({ ...stone, chips: match.sets[0][i].chips })),
    results: [...winter.results, { rival: clubFor(winter.played).name, you, them, won: you > them, earned, plansMade: plans.filter((each) => each.made).length, paid: null }],
    billsWait: winter.played + 1 < MATCHES_IN_A_WINTER,
  };
}

/** Pay the chosen bills. Throws if the tin cannot; paying nothing is always allowed. */
export function payBills(winter, { regrind = [], flood = false, rest = false } = {}) {
  const price = priceOf({ regrind, flood, rest });
  if (!winter.billsWait) throw new Error('there are no bills to pay now');
  if (price > winter.purse) throw new Error(`the tin holds ${winter.purse}, and this costs ${price}`);
  return {
    ...winter,
    purse: winter.purse - price,
    legs: rest ? 1 : winter.legs,
    iceWear: flood ? 0 : winter.iceWear,
    stones: winter.stones.map((stone) => (regrind.includes(stone.number) ? { ...stone, chips: 0, mass: Math.max(LIGHTEST_STONE, Math.round(10 * (stone.mass - REGRIND_TAKES_KG)) / 10) } : stone)),
    results: winter.results.map((each, i) => (i === winter.results.length - 1 ? { ...each, paid: { regrind: [...regrind], flood, rest } } : each)),
    billsWait: false,
  };
}

/** Words for how the whole winter came out. */
export function howItEnded(winter) {
  const won = matchesWon(winter);
  if (won >= 9) return { title: 'CHAMPIONS OF THE ROOFTOPS', words: 'Nobody in the city wants to climb your stairs again.' };
  if (won >= 7) return { title: 'A GOOD WINTER', words: 'The eight held, and the neighbours are proud of them.' };
  if (won >= 4) return { title: 'STILL STANDING', words: 'Mended, tired and ready to try again.' };
  return { title: 'A HARD WINTER', words: 'The stones remember it. So will you.' };
}

/** Is this really a winter this version can go on with? Used on whatever the browser kept. */
export function isSoundWinter(it) {
  const isBetween = (value, least, most) => typeof value === 'number' && value >= least && value <= most;
  return (
    it !== null && typeof it === 'object' && Number.isInteger(it.played) && isBetween(it.played, 0, MATCHES_IN_A_WINTER) && isBetween(it.purse, 0, TIN_HOLDS) &&
    isBetween(it.legs, LEAST_LEGS, 1) && isBetween(it.iceWear, 0, WORST_ICE) && Number.isInteger(it.seed) && typeof it.billsWait === 'boolean' &&
    Array.isArray(it.results) && it.results.length === it.played && it.results.every((each) => typeof each?.rival === 'string' && Number.isInteger(each.you) && Number.isInteger(each.them)) &&
    Array.isArray(it.stones) && it.stones.length === STONES && it.stones.every((stone, i) => stone?.number === i + 1 && Number.isInteger(stone.chips) && isBetween(stone.chips, 0, 6) && isBetween(stone.mass, LIGHTEST_STONE, FRESH_STONE_MASS))
  );
}
