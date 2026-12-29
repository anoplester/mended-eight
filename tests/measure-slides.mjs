// Prints how stones slide, for tuning and reports: node tests/measure-slides.mjs
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { ICE_DRAG, createIce, createStone, releaseStone, slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';

const DRAW_SPEED = Math.sqrt(2 * ICE_DRAG * 28.35);
const openSheet = { ...SHEET, halfWidth: 50, backLine: 50 };

function show(label, { speed = DRAW_SPEED, chips = 0, sweep = false }) {
  const ice = createIce(openSheet);
  const stone = releaseStone(ice, createStone({ chips }), { speed, angle: 0, turn: 1 });
  let hog = null;
  let tee = null;
  slideUntilRest(ice, () => sweep, () => {
    if (hog === null && stone.x >= SHEET.farHogLine) hog = { t: ice.seconds, y: stone.y };
    if (tee === null && stone.x >= 0) tee = { v: Math.hypot(stone.vx, stone.vy), y: stone.y };
  });
  const atTee = tee ? `at tee ${tee.v.toFixed(2)} m/s, curl ${tee.y.toFixed(2)} m` : '';
  console.log(`${label.padEnd(22)} hog-hog ${hog?.t.toFixed(1)} s  stops ${stone.x.toFixed(2)} m from tee  curl ${stone.y.toFixed(2)} m (${hog?.y.toFixed(2)} by hog)  ${atTee}`);
}

show('draw, fresh', {});
show('draw, fully swept', { sweep: true });
for (const chips of [1, 2, 3, 6]) show(`draw, ${chips} chips`, { chips });
show('take-out 2.45, fresh', { speed: 2.45 });
show('take-out 2.45, 3 chips', { speed: 2.45, chips: 3 });
show('take-out 3.2, fresh', { speed: 3.2 });
