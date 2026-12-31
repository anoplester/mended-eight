// The one ice simulation. Play, the aim line and the rival skip all run slideOneStep, always with the same
// fixed step and no chance inside it, so the same throw always ends in the same place.
//
// Distances are metres. x runs up the sheet with the tee at 0, y runs across it with the centre line at 0.
import { curlFromChips, dragFromChips, roughnessFrom } from './chipped-stones-curl-more.js';
import { dragFromPieces, holdOfPieces, layPieces, piecesFrom, pullFromPieces, pushPiecesAside } from './loose-chips-bend-the-next-stone.js';
import { FRESH_STONE_MASS, STONE_RADIUS, collideStones, stepsBeforeAnyTouch } from './struck-stones-take-the-weight.js';
import { FRESH_ENERGY, curlWhenSwept, dragWhenSwept, sweepStrength, tireSweepers } from '../sweeping/sweeping-bends-the-line.js';

export const STEP_SECONDS = 1 / 120;
/** How fast sliding ice slows a fresh stone, in m/s each second. */
export const ICE_DRAG = 0.0797;

/** The sideways pull at a crawl, and the speed at which it has fallen to half. */
const CURL_PULL = 0.0335;
const CURL_HALF_SPEED = 0.3;
/** A thrown stone's turn, in radians a second. Below it, a stone curls in proportion. */
export const HANDLE_SPIN = 0.6;
const LONGEST_SLIDE_SECONDS = 60;

/** A stone at rest. Its number, team, chips and mass are its own; the rest is where it is now. */
export function createStone({ number = 1, team = 0, x = 0, y = 0, chips = 0, mass = FRESH_STONE_MASS } = {}) {
  return { number, team, chips, mass, x, y, vx: 0, vy: 0, spin: 0, inPlay: true, movedNow: false, isThrown: false, hasTouched: false };
}

/**
 * The ice during one slide. `sheet` holds the lines (sheet/sheet-dimensions.js). `chipBite` is how hard chips
 * bite: 1 on good ice, more on worn ice, the same for both sides. `pieces` of granite lie loose on it; `newPieces`
 * are what this slide broke off, which lie still from the next throw on.
 */
export function createIce(sheet, stones = [], sweeperEnergy = FRESH_ENERGY, chipBite = 1) {
  return { sheet, stones, sweeperEnergy, sweepStrength: 0, seconds: 0, events: [], thrownIndex: -1, aloneUntil: -Infinity, quietSteps: 0, chipBite, pieces: [], firstPieceAt: Infinity, newPieces: [] };
}

/** A copy that can slide on without touching the original. */
export function copyIce(ice) {
  return { ...ice, stones: ice.stones.map((stone) => ({ ...stone })), events: [], newPieces: [] };
}

/** Once everything lies still, what broke off joins the pieces on the ice. */
export function settlePieces(ice) {
  if (ice.newPieces.length > 0) layPieces(ice, [...ice.pieces, ...ice.newPieces]);
  ice.newPieces = [];
  return ice;
}

/** Put a stone in motion from the near hog line. `turn` is 1 for an in-turn and -1 for an out-turn. */
export function releaseStone(ice, stone, { speed, angle, turn }) {
  for (const other of ice.stones) {
    other.isThrown = false;
    other.hasTouched = false;
  }
  Object.assign(stone, {
    x: ice.sheet.releaseLine,
    y: 0,
    vx: speed * Math.cos(angle),
    vy: speed * Math.sin(angle),
    spin: HANDLE_SPIN * turn,
    inPlay: true,
    isThrown: true,
    hasTouched: false,
  });
  if (!ice.stones.includes(stone)) ice.stones.push(stone);
  ice.seconds = 0;
  ice.quietSteps = 0;
  ice.thrownIndex = ice.stones.indexOf(stone);
  // Up to here the thrown stone has the ice to itself: no other stone is near enough to touch, even a step later.
  ice.aloneUntil = ice.stones.reduce((x, other) => (other.inPlay && other !== stone ? Math.min(x, other.x) : x), Infinity) - 2.6 * STONE_RADIUS;
  return stone;
}

/** Move everything on by one fixed step. Answers whether any stone was still moving. */
export function slideOneStep(ice, isSweeping = false) {
  let moving = false;
  ice.sweepStrength = 0;
  const alone = ice.stones[ice.thrownIndex];
  if (alone !== undefined && alone.x < ice.aloneUntil) {
    moving = moveOn(ice, alone, isSweeping);
    if (moving) takeOffIfLost(ice, alone);
  } else {
    ice.aloneUntil = -Infinity;
    for (const stone of ice.stones) moving = moveOn(ice, stone, isSweeping) || moving;
    if (moving) {
      const heard = ice.events.length;
      // While no two stones can be near enough to touch, there is nothing to look for.
      const touched = ice.quietSteps > 0 ? false : collideStones(ice.stones, ice.events);
      ice.quietSteps = ice.quietSteps > 0 ? ice.quietSteps - 1 : touched ? 0 : Math.min(1e6, stepsBeforeAnyTouch(ice.stones, STEP_SECONDS));
      if (touched) for (const event of ice.events.slice(heard)) if (event.chipped.length > 0) ice.newPieces.push(...(event.pieces = piecesFrom(event, ice.sheet)));
      for (const stone of ice.stones) if (stone.inPlay && (touched || stone.movedNow)) takeOffIfLost(ice, stone);
    }
  }
  ice.seconds += STEP_SECONDS;
  return moving;
}

function moveOn(ice, stone, isSweeping) {
  stone.movedNow = stone.inPlay && (stone.vx !== 0 || stone.vy !== 0);
  if (!stone.movedNow) return false;
  let strength = 0;
  if (stone.isThrown && isSweeping) {
    strength = sweepStrength(true, ice.sweeperEnergy);
    ice.sweeperEnergy = tireSweepers(ice.sweeperEnergy, STEP_SECONDS);
    ice.sweepStrength = strength;
    if (ice.pieces.length > 0) ice.sweeperEnergy = Math.max(0, ice.sweeperEnergy - pushPiecesAside(ice, stone));
  }
  slideStone(stone, strength, roughnessFrom(stone.chips) * ice.chipBite, stone.x < ice.firstPieceAt ? 0 : holdOfPieces(ice, stone.x, stone.y));
  return true;
}

function slideStone(stone, strength, roughness, hold) {
  const speed = Math.sqrt(stone.vx * stone.vx + stone.vy * stone.vy);
  const drag = ICE_DRAG * dragFromChips(roughness) * dragWhenSwept(strength) + ICE_DRAG * dragFromPieces(hold);
  const slower = Math.max(0, speed - drag * STEP_SECONDS);

  const handle = Math.max(-1, Math.min(1, stone.spin / HANDLE_SPIN));
  const pull = ((CURL_PULL / (1 + speed / CURL_HALF_SPEED)) * curlFromChips(roughness) * curlWhenSwept(strength) + pullFromPieces(hold, speed)) * handle;
  // Curl only turns the direction of travel, so it can never add speed.
  const turned = Math.max(-0.05, Math.min(0.05, (pull * STEP_SECONDS) / speed));
  // Short forms of cosine and sine: exact to a billionth for turns this small, and never above length 1.
  const cos = 1 - (turned * turned) / 2;
  const sin = turned - (turned * turned * turned) / 6;
  const ux = (stone.vx * cos - stone.vy * sin) / speed;
  const uy = (stone.vx * sin + stone.vy * cos) / speed;

  const travelled = ((speed + slower) / 2) * STEP_SECONDS;
  stone.x += ux * travelled;
  stone.y += uy * travelled;
  stone.vx = ux * slower;
  stone.vy = uy * slower;
  if (slower === 0) stone.spin = 0;
}

/** Side: touching is out. Back line: out once wholly past. Far hog line: a stone that stops short is out. */
function takeOffIfLost(ice, stone) {
  const { halfWidth, backLine, farHogLine } = ice.sheet;
  const stopped = stone.vx === 0 && stone.vy === 0;
  const reason =
    Math.abs(stone.y) + STONE_RADIUS >= halfWidth ? 'side'
    : stone.x - STONE_RADIUS > backLine ? 'back'
    : stopped && !stone.hasTouched && stone.x - STONE_RADIUS <= farHogLine ? 'hogged'
    : null;
  if (reason === null) return;
  Object.assign(stone, { inPlay: false, vx: 0, vy: 0, spin: 0 });
  ice.events.push({ type: 'out', reason, stone });
}

/** Run a slide to its end. `sweepAt(ice)` says, step by step, whether the sweepers work. */
export function slideUntilRest(ice, sweepAt = () => false, eachStep = () => {}) {
  while (ice.seconds < LONGEST_SLIDE_SECONDS && slideOneStep(ice, sweepAt(ice))) eachStep(ice);
  return ice;
}
