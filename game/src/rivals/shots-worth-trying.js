// Every shot a skip would think of from how the stones lie: draws, draws around guards, guards, freezes,
// take-outs soft and heavy, and throwing one away.
import { dragFromChips, roughnessFrom } from '../stones/chipped-stones-curl-more.js';
import { FRESH_ENERGY } from '../sweeping/sweeping-bends-the-line.js';
import { ICE_DRAG, createIce } from '../stones/heavy-stones-slide-and-curl.js';
import { costOfCrossing, layPieces } from '../stones/loose-chips-bend-the-next-stone.js';
import { STONE_RADIUS } from '../stones/struck-stones-take-the-weight.js';
import { previewPath, weightForSpeed } from '../shots/drag-sets-line-and-weight.js';
import { FIRST_STONE_THAT_MAY_REMOVE_A_GUARD, isGuard, touchesHouse } from '../rules/closest-stones-score-and-pass-the-hammer.js';

const SOFT_TAKE_OUT = 2.5;
const HEAVY_TAKE_OUT = 2.9;
const TOUCH = 2 * STONE_RADIUS;
/** Pieces that take less run than this, in metres, are not worth allowing for. */
const WORTH_ALLOWING_FOR = 0.08;
/** The furthest a skip aims to one side for them, in metres. */
const WIDEST = 0.8;
/** How often it looks again at such a throw, and the miss it is content with. */
const LOOKS = 3;
const NEAR_ENOUGH = 0.2;
const cleanPaths = new Map();

function cleanPath(sheet, chips, speed, turn, chipBite) {
  // Worked out for the rounded speed itself, so it never matters which of two near throws was thought of first.
  const rounded = Number(speed.toFixed(3));
  const key = `${chips} ${chipBite} ${rounded} ${turn}`;
  if (!cleanPaths.has(key)) {
    const openIce = createIce({ ...sheet, halfWidth: 50, backLine: 50 }, [], FRESH_ENERGY, chipBite);
    cleanPaths.set(key, previewPath(openIce, { chips, speed: rounded, angle: 0, turn }, 6));
  }
  return cleanPaths.get(key);
}

/** The angle that brings a stone over (x, y) if nothing is in its way. */
export function angleOver(sheet, chips, speed, turn, x, y, chipBite = 1) {
  const path = cleanPath(sheet, chips, speed, turn, chipBite);
  const there = path.find((point) => point.x >= x) ?? path.at(-1);
  return Math.atan2(y - there.y, x - sheet.releaseLine);
}

/** The weight that brings a stone this rough to rest at `x`. */
export function weightToReach(sheet, roughness, x) {
  return weightForSpeed(Math.sqrt(2 * ICE_DRAG * dragFromChips(roughness) * (x - sheet.releaseLine + 0.07)));
}

/** Where a path that starts straight up the sheet lies at `x`, once turned by `angle`. */
function acrossOf(path, sheet, angle) {
  return (x) => {
    let [low, high] = [0, path.length - 1];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (path[middle].x < x) low = middle + 1;
      else high = middle;
    }
    return path[low].y + angle * (x - sheet.releaseLine);
  };
}

/**
 * The same draw thrown through the loose granite in its way: heavier, and aimed wide by just what the pieces on that wider line
 * will hook it back. Null if the way is clear.
 */
function throughThePieces(pieces, sheet, { chips, weight, turn, angle }, x, y, chipBite) {
  const path = cleanPath(sheet, chips, weight.speed, turn, chipBite);
  const costWhenWideBy = (wide) => costOfCrossing(pieces, acrossOf(path, sheet, angle - (turn * wide) / (x - sheet.releaseLine)), x, ICE_DRAG);
  let cost = costWhenWideBy(0);
  if (cost.run < WORTH_ALLOWING_FOR) return null;
  let [low, high] = [0, WIDEST];
  for (let look = 0; look < 6; look += 1) {
    const middle = (low + high) / 2;
    cost = costWhenWideBy(middle);
    if (cost.aside > middle) low = middle;
    else high = middle;
  }
  // In steps of a centimetre a second, so that the paths already worked out can be used again.
  const heavier = weightForSpeed(Math.round(100 * Math.sqrt(weight.speed ** 2 + 2 * ICE_DRAG * cost.run)) / 100);
  return { weight: heavier, angle: angleOver(sheet, chips, heavier.speed, turn, x, y - turn * low, chipBite) };
}

/** The same throw put right by how far it really stops from (`x`, `y`) over these pieces, if that brings it nearer. */
function afterALook(pieces, sheet, idea, x, y, chipBite) {
  const ice = createIce({ ...sheet, halfWidth: 50, backLine: 50 }, [], FRESH_ENERGY, chipBite);
  layPieces(ice, pieces);
  let [best, nearest] = [idea, Infinity];
  let next = idea;
  for (let look = 0; look < LOOKS; look += 1) {
    const stop = previewPath(ice, { chips: next.chips, speed: next.weight.speed, angle: next.angle, turn: next.turn }, 1e9).at(-1);
    const miss = Math.hypot(stop.x - x, stop.y - y);
    if (miss < nearest) [best, nearest] = [next, miss];
    if (miss < NEAR_ENOUGH) break;
    const weight = weightForSpeed(Math.sqrt(next.weight.speed ** 2 + 2 * ICE_DRAG * (x - stop.x)));
    next = { ...next, weight, angle: next.angle + (0.7 * (y - stop.y)) / (x - sheet.releaseLine) };
  }
  return best;
}

/**
 * All ideas for stone `nth`, thrown by `team` with each of `picks` ({ number, chips, mass }). `chipBite` is the ice's. `pieces` is the granite
 * lying loose on it: a draw that would cross some is also tried as a throw that allows for them, or `only` as that.
 */
export function shotsWorthTrying(stones, sheet, team, nth, picks, chipBite = 1, pieces = [], only = false) {
  const lying = stones.filter((stone) => stone.inPlay);
  const theirs = lying.filter((stone) => stone.team !== team);
  const guards = lying.filter((stone) => isGuard(stone, sheet) && Math.abs(stone.y) < 1.6);
  const mineInHouse = lying.filter((stone) => stone.team === team && touchesHouse(stone, sheet));
  const ideas = [];

  for (const { number, chips, mass } of picks) {
    const roughness = roughnessFrom(chips) * chipBite;
    for (const turn of [1, -1]) {
      const add = (kind, weight, x, y, target = null) =>
        ideas.push({ kind, number, chips, mass, roughness, weight, turn, target, angle: angleOver(sheet, chips, weight.speed, turn, x, y, chipBite) });
      const drawTo = (kind, x, y, target) => {
        add(kind, weightToReach(sheet, roughness, x), x, y, target);
        const through = pieces.length > 0 ? throughThePieces(pieces, sheet, ideas.at(-1), x, y, chipBite) : null;
        if (through === null) return;
        if (only) Object.assign(ideas.at(-1), through);
        else ideas.push(afterALook(pieces, sheet, { ...ideas.at(-1), ...through }, x, y, chipBite));
      };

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
