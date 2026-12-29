// The club's money. A match fills the tin a little; three bills wait to empty it. The tin holds less than
// the three bills together come to, so something is always left unpaid.
import { HOW_OFTEN_MADE } from '../plans/each-end-is-graded-against-your-plan.js';

export const REGRIND_ONE_STONE = 10;
export const FLOOD_THE_ICE = 25;
export const REST_THE_SWEEPERS = 30;
/** One less than the least that all three can cost. */
export const TIN_HOLDS = REGRIND_ONE_STONE + FLOOD_THE_ICE + REST_THE_SWEEPERS - 1;

/** The neighbours always pay this at the door: enough to regrind one stone after even the worst night. */
export const AT_THE_DOOR = 10;
/** Good ice draws a crowd. What it adds at the door, by how many matches the ice has gone unflooded. */
const CROWD_PAYS = [12, 8, 3, 0];
export const crowdPays = (iceWear) => CROWD_PAYS[Math.min(CROWD_PAYS.length - 1, iceWear)];
export const FOR_A_WIN = 10;
export const FOR_A_POINT = 2;
const MOST_FOR_A_PLAN = 15;

/** The rarer a plan comes off, the more it pays. */
export const payForPlan = (plan, hasHammer) => Math.min(MOST_FOR_A_PLAN, Math.round(2 / HOW_OFTEN_MADE[hasHammer ? 'with' : 'without'][plan]));

/** What one match earns. `plans` is a list of { plan, hasHammer, made }, `iceWear` the ice it was played on. */
export function earnings({ won, points, plans, iceWear }) {
  const forPlans = plans.reduce((sum, { plan, hasHammer, made }) => sum + (made ? payForPlan(plan, hasHammer) : 0), 0);
  const parts = { door: AT_THE_DOOR + crowdPays(iceWear), win: won ? FOR_A_WIN : 0, points: FOR_A_POINT * points, plans: forPlans };
  return { ...parts, total: parts.door + parts.win + parts.points + parts.plans };
}

export const putInTheTin = (purse, earned) => Math.min(TIN_HOLDS, purse + earned);

/** The price of a choice of bills: { regrind: [stone numbers], flood, rest }. */
export const priceOf = ({ regrind = [], flood = false, rest = false }) => regrind.length * REGRIND_ONE_STONE + (flood ? FLOOD_THE_ICE : 0) + (rest ? REST_THE_SWEEPERS : 0);
