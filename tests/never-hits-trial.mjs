// Early balance trial: whole four-end matches between simple skips on the real physics and rules.
//   node tests/never-hits-trial.mjs [matches per pairing]
// The skips are stand-ins for this trial, not the game's rival. Both throw with the same human-sized error.
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { ICE_DRAG, copyIce, createIce, createStone, releaseStone, slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { previewPath } from '../game/src/shots/drag-sets-line-and-weight.js';
import { distanceToButton, isGuard, isMatchOver, nextHammer, removedSafeGuard, scoreEnd, teamToThrow } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';

const MATCHES = Number(process.argv[2] ?? 100);
const LINE_ERROR = 0.0025;
const WEIGHT_ERROR = 0.007;
const TAKE_OUT_SPEEDS = [2.5, 2.9];

let state = 20261229;
const random = () => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
const bell = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

const paths = new Map();
/** The angle that brings this throw over (x, y) on clean ice. */
function angleOver(chips, speed, turn, x, y) {
  const key = `${chips} ${speed.toFixed(4)} ${turn}`;
  if (!paths.has(key)) paths.set(key, previewPath(createIce({ ...SHEET, halfWidth: 50, backLine: 50 }), { chips, speed, angle: 0, turn }, 6));
  const path = paths.get(key);
  const near = path.find((point) => point.x >= x) ?? path.at(-1);
  return Math.atan2(y - near.y, x - SHEET.releaseLine);
}

function shotsFor(ice, team, chips, style) {
  const draws = [];
  const hits = [];
  const speedTo = (x) => Math.sqrt(2 * ICE_DRAG * (1 + 0.012 * chips) * (x - SHEET.releaseLine + 0.07));
  for (const turn of [1, -1]) {
    for (const [x, y] of [[0, 0], [-0.5, 0], [0.2, 0.5], [0.2, -0.5], [-1.1, 0], [-3.2, 0], [-3.2, 0.7], [-3.2, -0.7]]) {
      const speed = speedTo(x);
      draws.push({ speed, turn, angle: angleOver(chips, speed, turn, x, y) });
    }
    for (const stone of ice.stones) {
      if (!stone.inPlay || stone.team === team) continue;
      for (const speed of TAKE_OUT_SPEEDS) {
        for (const off of [-0.1, 0, 0.1]) hits.push({ speed, turn, angle: angleOver(chips, speed, turn, stone.x - 0.29, stone.y + off) });
      }
    }
  }
  if (style === 'never hits') return draws;
  if (style === 'always hits') return hits.length > 0 ? hits : draws;
  return [...draws, ...hits];
}

function throwIt(ice, team, nth, chips, shot) {
  const before = copyIce(ice);
  const stone = releaseStone(ice, createStone({ team, chips }), shot);
  slideUntilRest(ice);
  if (!removedSafeGuard(before.stones, ice.stones, team, nth, ice.sheet)) return { ice, stone };
  stone.inPlay = false;
  before.stones.push(stone);
  return { ice: before, stone };
}

function worth(ice, team, nth, hammer) {
  const result = scoreEnd(ice.stones, ice.sheet);
  const signed = result.team === null ? 0 : result.team === team ? result.points : -result.points;
  if (nth === 10) return signed + (nextHammer(hammer, result) === team ? 0.45 : -0.45);
  let value = 0.55 * signed;
  for (const stone of ice.stones) {
    if (!stone.inPlay) continue;
    const mine = stone.team === team ? 1 : -1;
    value += isGuard(stone, ice.sheet) ? 0.12 * mine : 0.35 * mine * Math.exp(-(distanceToButton(stone) ** 2) / 1.3);
  }
  return value;
}

const withError = (shot) => ({ ...shot, speed: shot.speed * (1 + WEIGHT_ERROR * bell()), angle: shot.angle + LINE_ERROR * bell() });

function choose(ice, team, nth, hammer, chips, style) {
  const tried = (shot) => worth(throwIt(copyIce(ice), team, nth, chips, shot).ice, team, nth, hammer);
  const ranked = shotsFor(ice, team, chips, style).map((shot) => ({ shot, value: tried(shot) })).sort((a, b) => b.value - a.value).slice(0, 7);
  for (const each of ranked) {
    each.value = 0;
    for (let i = 0; i < 4; i += 1) each.value += tried(withError(each.shot));
  }
  return ranked.sort((a, b) => b.value - a.value)[0].shot;
}

function playMatch(styles, startChips, firstHammer, tally) {
  const sets = startChips.map((make) => Array.from({ length: 8 }, (_, i) => make(i)));
  const score = [0, 0];
  let hammer = firstHammer;
  for (let ends = 0; !isMatchOver(score, ends, 4) && ends < 9; ends += 1) {
    let ice = createIce(SHEET);
    // Each side brings its five least chipped stones.
    const picks = sets.map((set) => set.map((chips, i) => ({ chips, i })).sort((a, b) => a.chips - b.chips).slice(0, 5));
    const thrown = [];
    for (let nth = 1; nth <= 10; nth += 1) {
      const team = teamToThrow(hammer, nth);
      const pick = picks[team][Math.floor((nth - 1) / 2)];
      const shot = choose(ice, team, nth, hammer, pick.chips, styles[team]);
      tally.hits[team] += shot.speed >= 2.45 ? 1 : 0;
      tally.throws[team] += 1;
      const done = throwIt(ice, team, nth, pick.chips, withError(shot));
      ice = done.ice;
      ice.events = [];
      thrown.push({ team, i: pick.i, at: ice.stones.length - 1 });
    }
    for (const each of thrown) sets[each.team][each.i] = ice.stones[each.at].chips;
    const result = scoreEnd(ice.stones, SHEET);
    if (result.team === null) tally.blanks += 1;
    else {
      score[result.team] += result.points;
      tally[result.team === hammer ? 'hammerPoints' : 'steals'] += result.points;
    }
    tally.ends += 1;
    hammer = nextHammer(hammer, result);
  }
  tally.chips += sets[1].reduce((a, b) => a + b, 0);
  return score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1;
}

const fresh = () => 0;
const worn = (i) => 1 + (i % 3);
const trials = [
  ['never hits', 'normal', fresh, fresh, 'both sets fresh'],
  ['never hits', 'normal', fresh, worn, 'normal skip starts with 15 chips, never-hits with none'],
  ['always hits', 'normal', fresh, fresh, 'both sets fresh'],
];
for (const [a, b, chipsA, chipsB, note] of trials) {
  const tally = { hits: [0, 0], throws: [0, 0], ends: 0, blanks: 0, hammerPoints: 0, steals: 0, chips: 0 };
  let wins = 0;
  let level = 0;
  for (let match = 0; match < MATCHES; match += 1) {
    const winner = playMatch([a, b], [chipsA, chipsB], match % 2, tally);
    if (winner === null) level += 1;
    else if (winner === 0) wins += 1;
  }
  const share = (n, of) => `${((100 * n) / of).toFixed(0)}%`;
  console.log(`${a} v ${b} (${note}): ${a} won ${wins} of ${MATCHES}${level ? `, ${level} level` : ''}`);
  console.log(`  take-outs called ${share(tally.hits[0], tally.throws[0])} v ${share(tally.hits[1], tally.throws[1])}; per end: hammer side ${(tally.hammerPoints / tally.ends).toFixed(2)}, other side ${(tally.steals / tally.ends).toFixed(2)}, blank ${share(tally.blanks, tally.ends)}; ${b} skip's chips after a match ${(tally.chips / MATCHES).toFixed(1)}`);
}
