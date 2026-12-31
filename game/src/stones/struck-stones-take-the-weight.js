// Stone against stone: the struck stone takes most of the thrown stone's weight along the line between
// their centres, a little rub turns their handles, and touching stones never sink into each other.
import { chipStoneOnHardHit } from './hard-hits-chip-the-stone.js';

export const STONE_RADIUS = 0.145;
export const FRESH_STONE_MASS = 19;

/** Share of the closing speed the two stones part with: granite is lively, but never adds energy. */
const BOUNCE = 0.84;
const RUB = 0.06;
const TOUCHING = 2 * STONE_RADIUS;
const HIT_ROUNDS = 12;
const SEPARATE_ROUNDS = 200;
const HAIR = 1e-7;

/** Resolve every contact among the stones in play. Adds one hit event per clack to `events`. Answers whether any touched. */
export function collideStones(stones, events) {
  if (!anyMovingStoneTouches(stones)) return false;
  const pairs = touchingPairs(stones);
  for (let round = 0; round < HIT_ROUNDS; round += 1) {
    let anyHit = false;
    for (const [a, b] of pairs) anyHit = hitStones(a, b, events) || anyHit;
    if (!anyHit) break;
  }
  separateStones(stones);
  return true;
}

const NEAR = (TOUCHING + 2 * HAIR) ** 2;

/** How many steps of `seconds` must pass before any two of these stones could touch, going by the gaps and how fast they move now. */
export function stepsBeforeAnyTouch(stones, seconds) {
  let [nearest, fastest, moving] = [Infinity, 0, 0];
  for (const a of stones) {
    if (!a.inPlay || (a.vx === 0 && a.vy === 0)) continue;
    moving += 1;
    fastest = Math.max(fastest, a.vx * a.vx + a.vy * a.vy);
    for (const b of stones) {
      if (b === a || !b.inPlay) continue;
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      nearest = Math.min(nearest, dx * dx + dy * dy);
    }
  }
  if (moving === 0) return 0;
  // Two stones close in at no more than twice the fastest speed, and ice only ever slows them.
  return Math.max(0, Math.floor((0.95 * (Math.sqrt(nearest) - TOUCHING - 1e-4)) / (Math.min(2, moving) * Math.sqrt(fastest) * seconds)));
}

/** Quick look before the full one: stones at rest cannot start touching by themselves. */
function anyMovingStoneTouches(stones) {
  for (const a of stones) {
    if (!a.inPlay || (a.vx === 0 && a.vy === 0)) continue;
    for (const b of stones) {
      if (b === a || !b.inPlay) continue;
      const dx = b.x - a.x;
      if (dx > TOUCHING + HAIR * 9 || dx < -TOUCHING - HAIR * 9) continue;
      const dy = b.y - a.y;
      if (dx * dx + dy * dy <= NEAR) return true;
    }
  }
  return false;
}

function touchingPairs(stones) {
  const pairs = [];
  for (let i = 0; i < stones.length; i += 1) {
    const a = stones[i];
    if (!a.inPlay) continue;
    for (let j = i + 1; j < stones.length; j += 1) {
      const b = stones[j];
      if (!b.inPlay) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (dx * dx + dy * dy <= NEAR) pairs.push([a, b]);
    }
  }
  return pairs;
}

/** Swap momentum between two touching stones that are closing in. Answers whether they were. */
function hitStones(a, b, events) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy) || HAIR;
  const nx = dx / distance;
  const ny = dy / distance;
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (closing <= 1e-6) return false;

  const lightness = 1 / a.mass + 1 / b.mass;
  const push = ((1 + BOUNCE) * closing) / lightness;
  // The rub acts across the line of centres. A disc's spin answers a rub twice as readily as its travel.
  const tx = -ny;
  const ty = nx;
  const slip = (a.vx - b.vx) * tx + (a.vy - b.vy) * ty + (a.spin + b.spin) * STONE_RADIUS;
  const rub = Math.max(-RUB * push, Math.min(RUB * push, slip / (3 * lightness)));

  // Which way the faster of the two was going: loose granite flies on that way.
  const striker = a.vx * a.vx + a.vy * a.vy > b.vx * b.vx + b.vy * b.vy ? a : b;
  const speedOfStriker = Math.hypot(striker.vx, striker.vy);
  const heading = { x: striker.vx / speedOfStriker, y: striker.vy / speedOfStriker };

  a.vx -= (push * nx + rub * tx) / a.mass;
  a.vy -= (push * ny + rub * ty) / a.mass;
  b.vx += (push * nx + rub * tx) / b.mass;
  b.vy += (push * ny + rub * ty) / b.mass;
  a.spin -= (2 * rub) / (a.mass * STONE_RADIUS);
  b.spin -= (2 * rub) / (b.mass * STONE_RADIUS);
  a.hasTouched = true;
  b.hasTouched = true;

  const chipped = [a, b].filter((stone) => chipStoneOnHardHit(stone, closing));
  events.push({ type: 'hit', speed: closing, x: a.x + dx / 2, y: a.y + dy / 2, heading, stones: [a, b], chipped });
  return true;
}

/** Slide overlapping stones apart until none overlap. Moves stones only; it never adds speed. */
function separateStones(stones) {
  for (let round = 0; round < SEPARATE_ROUNDS; round += 1) {
    let clean = true;
    for (const [a, b] of touchingPairs(stones)) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy) || HAIR;
      const overlap = TOUCHING - distance;
      if (overlap <= 0) continue;
      clean = false;
      const share = b.mass / (a.mass + b.mass);
      const gap = overlap + HAIR;
      a.x -= (dx / distance) * gap * share;
      a.y -= (dy / distance) * gap * share;
      b.x += (dx / distance) * gap * (1 - share);
      b.y += (dy / distance) * gap * (1 - share);
    }
    if (clean) return;
  }
}
