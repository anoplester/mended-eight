// How long one simulated throw takes, and a fingerprint of where stones end: node tests/time-a-slide.mjs
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { createIce, createStone, releaseStone, slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';

const lying = [[0, 0.1], [-0.9, 0.5], [0.6, -0.7], [-3, 0], [-0.8, -0.9], [0.9, 0.8], [-3.4, 0.6]];
const shots = [2.1, 2.13, 2.6, 3].flatMap((speed) => [-0.05, -0.03, -0.01, 0.01, 0.03].flatMap((angle) => [1, -1].map((turn) => ({ speed, angle, turn }))));
let print = 0;
let runs = 0;
const began = performance.now();
for (let round = 0; round < 20; round += 1) for (const shot of shots) {
  const ice = createIce(SHEET, lying.map(([x, y], i) => createStone({ x, y, team: i % 2 })));
  releaseStone(ice, createStone(), shot);
  slideUntilRest(ice);
  if (round === 0) for (const stone of ice.stones) print += stone.x * 3 + stone.y * 7 + stone.chips;
  runs += 1;
}
console.log(`${((performance.now() - began) / runs).toFixed(3)} ms a throw, fingerprint ${print.toFixed(9)}`);
