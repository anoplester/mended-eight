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

/** Resolve every contact among the stones in play. Adds one hit event per clack to `events`. */
export function collideStones(stones, events) {
  const pairs = touchingPairs(stones);
  if (pairs.length === 0) return;
  for (let round = 0; round < HIT_ROUNDS; round += 1) {
    let anyHit = false;
    for (const [a, b] of pairs) anyHit = hitStones(a, b, events) || anyHit;
    if (!anyHit) break;
  }
  separateStones(stones);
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
      if (dx * dx + dy * dy <= (TOUCHING + 2 * HAIR) ** 2) pairs.push([a, b]);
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

  a.vx -= (push * nx + rub * tx) / a.mass;
  a.vy -= (push * ny + rub * ty) / a.mass;
  b.vx += (push * nx + rub * tx) / b.mass;
  b.vy += (push * ny + rub * ty) / b.mass;
  a.spin -= (2 * rub) / (a.mass * STONE_RADIUS);
  b.spin -= (2 * rub) / (b.mass * STONE_RADIUS);
  a.hasTouched = true;
  b.hasTouched = true;

  const chipped = [a, b].filter((stone) => chipStoneOnHardHit(stone, closing));
  events.push({ type: 'hit', speed: closing, x: a.x + dx / 2, y: a.y + dy / 2, stones: [a, b], chipped });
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
