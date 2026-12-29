// Every shot a skip would think of from how the stones lie: draws, draws around guards, guards, freezes,
// take-outs soft and heavy, and throwing one away.
import { dragFromChips } from '../stones/chipped-stones-curl-more.js';
import { ICE_DRAG, createIce } from '../stones/heavy-stones-slide-and-curl.js';
import { STONE_RADIUS } from '../stones/struck-stones-take-the-weight.js';
import { previewPath, weightForSpeed } from '../shots/drag-sets-line-and-weight.js';
import { FIRST_STONE_THAT_MAY_REMOVE_A_GUARD, isGuard, touchesHouse } from '../rules/closest-stones-score-and-pass-the-hammer.js';

const SOFT_TAKE_OUT = 2.5;
const HEAVY_TAKE_OUT = 2.9;
const TOUCH = 2 * STONE_RADIUS;
const cleanPaths = new Map();

function cleanPath(sheet, chips, speed, turn) {
  const key = `${chips.toFixed(2)} ${speed.toFixed(3)} ${turn}`;
  if (!cleanPaths.has(key)) {
    const openIce = createIce({ ...sheet, halfWidth: 50, backLine: 50 });
    cleanPaths.set(key, previewPath(openIce, { chips, speed, angle: 0, turn }, 6));
  }
  return cleanPaths.get(key);
}

/** The angle that brings a stone over (x, y) if nothing is in its way. */
export function angleOver(sheet, chips, speed, turn, x, y) {
  const path = cleanPath(sheet, chips, speed, turn);
  const there = path.find((point) => point.x >= x) ?? path.at(-1);
  return Math.atan2(y - there.y, x - sheet.releaseLine);
}

/** The weight that brings a stone with these chips to rest at `x`. */
export function weightToReach(sheet, chips, x) {
  return weightForSpeed(Math.sqrt(2 * ICE_DRAG * dragFromChips(chips) * (x - sheet.releaseLine + 0.07)));
}

/** All ideas for stone `nth`, thrown by `team` with each of `picks` ({ number, chips, mass }). `chipBite` is the ice's. */
export function shotsWorthTrying(stones, sheet, team, nth, picks, chipBite = 1) {
  const lying = stones.filter((stone) => stone.inPlay);
  const theirs = lying.filter((stone) => stone.team !== team);
  const guards = lying.filter((stone) => isGuard(stone, sheet) && Math.abs(stone.y) < 1.6);
  const mineInHouse = lying.filter((stone) => stone.team === team && touchesHouse(stone, sheet));
  const ideas = [];

  for (const { number, chips, mass } of picks) {
    const roughness = chips * chipBite;
    for (const turn of [1, -1]) {
      const add = (kind, weight, x, y, target = null) =>
        ideas.push({ kind, number, chips, mass, roughness, weight, turn, target, angle: angleOver(sheet, roughness, weight.speed, turn, x, y) });
      const drawTo = (kind, x, y, target) => add(kind, weightToReach(sheet, roughness, x), x, y, target);

      for (const [x, y] of [[0, 0], [-0.55, 0], [-1.1, 0], [0.15, 0.6], [0.15, -0.6]]) drawTo('draw', x, y);
      for (const guard of guards) for (const x of [-0.6, 0.1]) drawTo('draw', x, guard.y * 0.95, guard);
      for (const [x, y] of [[-3, 0], [-3, 0.75], [-3, -0.75]]) drawTo('guard', x, y);
      for (const stone of mineInHouse) drawTo('guard', -2.75, stone.y, stone);
      for (const stone of theirs) {
        if (touchesHouse(stone, sheet)) for (const past of [0, 0.12]) drawTo('freeze', stone.x - TOUCH + past, stone.y, stone);
        if (nth < FIRST_STONE_THAT_MAY_REMOVE_A_GUARD && isGuard(stone, sheet)) continue;
        for (const [speed, offsets] of [[SOFT_TAKE_OUT, [-0.16, -0.07, 0, 0.07, 0.16]], [HEAVY_TAKE_OUT, [-0.18, -0.09, 0, 0.09, 0.18]]]) {
          for (const off of offsets) add('take-out', weightForSpeed(speed), stone.x - TOUCH, stone.y + off, stone);
        }
      }
      for (const y of [1.4, -1.4]) add('through', weightForSpeed(HEAVY_TAKE_OUT), 0, y);
    }
  }
  return ideas;
}
