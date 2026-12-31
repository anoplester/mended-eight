// Loose chips: where the pieces come from, how long they lie, what they do to a stone, what brooms do to them, and that the aim line,
// the results on the paths and the rival all know of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { STEP_SECONDS, createIce, createStone, releaseStone, slideUntilRest } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { LANE_HALF_WIDTH, PIECE_REACHES, layPieces, piecesFrom } from '../game/src/stones/loose-chips-bend-the-next-stone.js';
import { STONE_RADIUS } from '../game/src/stones/struck-stones-take-the-weight.js';
import { finishThrow, startMatch, startNextEnd, teamUp, throwStone } from '../game/src/match/five-of-eight-stones-each-end.js';
import { previewPath, weightForSpeed } from '../game/src/shots/drag-sets-line-and-weight.js';
import { resultFromHere } from '../game/src/turns/what-each-path-means-for-the-end.js';
import { angleOver, shotsWorthTrying } from '../game/src/rivals/shots-worth-trying.js';
import { finishThinking, thinkOverShot } from '../game/src/rivals/rival-skip-draws-or-takes-out.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';

const OPEN = { ...SHEET, backLine: 99, halfWidth: 99, farHogLine: -99 };
const DRAW = { speed: 2.126, angle: 0, turn: 1 };

/** One throw down an empty sheet over these pieces, with every step of the way. */
function slide(pieces, { sweeps = () => false, shot = DRAW, sheet = OPEN } = {}) {
  const ice = createIce(sheet);
  layPieces(ice, pieces);
  const stone = releaseStone(ice, createStone({}), shot);
  const steps = [];
  slideUntilRest(ice, () => sweeps(stone), () => steps.push({ x: stone.x, y: stone.y, vx: stone.vx, vy: stone.vy }));
  return { ice, stone, steps };
}
const clean = slide([]);
const acrossAt = (steps, x) => steps.find((step) => step.x >= x).y;
/** What a hard hit leaves on the way of a clean draw. */
const scatter = (x, speed = 1.8) => piecesFrom({ x: x - 0.3, y: acrossAt(clean.steps, x), speed, heading: { x: 1, y: 0 } }, SHEET);

/** A match with one stone lying at (x, y), struck hard by the first throw. */
function afterAHardHit({ x = 0, y = 0, nth = 1 } = {}) {
  const match = startMatch(SHEET, { hammer: 0 });
  match.nth = nth;
  match.ice.stones.push(createStone({ number: 8, team: 1 - teamUp(match), x, y }));
  const speed = 3.1;
  throwStone(match, 1, { speed, angle: angleOver(SHEET, 0, speed, 1, x - 2 * STONE_RADIUS, y), turn: 1 });
  slideUntilRest(match.ice);
  return match;
}

test('a hard hit leaves three to five pieces, on in the direction of the hit, and the same hit the same pieces', () => {
  const [one, two] = [afterAHardHit(), afterAHardHit()];
  const hit = one.ice.events.find((event) => event.type === 'hit' && event.chipped.length > 0);
  assert.equal(one.ice.pieces.length, 0, 'they lie still only once the throw is over');
  for (const match of [one, two]) finishThrow(match);
  assert.deepEqual(one.ice.pieces, two.ice.pieces);
  assert.deepEqual([...hit.pieces].sort((a, b) => a.x - b.x), one.ice.pieces, 'where they are seen to land is where they lie');
  for (let i = 0; i < 300; i += 1) {
    const heading = { x: Math.cos(i), y: Math.sin(i) };
    const pieces = piecesFrom({ x: -3 + i / 200, y: (i % 11) / 10 - 0.5, speed: 1.6 + i / 900, heading }, SHEET);
    assert.ok(pieces.length >= 3 && pieces.length <= 5);
    for (const piece of pieces) {
      const [dx, dy] = [piece.x - (-3 + i / 200), piece.y - ((i % 11) / 10 - 0.5)];
      assert.ok(dx * heading.x + dy * heading.y > 0 && Math.hypot(dx, dy) < 0.9);
    }
  }
});

test('a soft hit leaves nothing', () => {
  const match = startMatch(SHEET, { hammer: 0 });
  match.ice.stones.push(createStone({ number: 8, team: 0 }));
  throwStone(match, 1, { speed: 2.5, angle: angleOver(SHEET, 0, 2.5, 1, -2 * STONE_RADIUS, 0), turn: 1 });
  slideUntilRest(match.ice);
  finishThrow(match);
  assert.equal(match.ice.pieces.length, 0);
});

test('pieces last through every end and an extra one; a new match starts on clean ice', () => {
  const match = afterAHardHit();
  finishThrow(match);
  const lay = match.ice.pieces;
  assert.ok(lay.length >= 3);
  for (let end = 1; end <= 5; end += 1) {
    while (match.nth <= 10) {
      // Wide of everything, so nothing is hit and nobody scores: a level match goes on to an extra end.
      throwStone(match, match.sets[teamUp(match)].find((stone) => !stone.thrown).number, { speed: 3.2, angle: 0.06, turn: 1 });
      slideUntilRest(match.ice);
      finishThrow(match);
    }
    assert.deepEqual(match.ice.pieces, lay, `end ${end}`);
    if (match.isOver) match.isOver = false;
    startNextEnd(match);
    assert.deepEqual(match.ice.pieces, lay);
  }
  assert.equal(match.endNumber, 6);
  assert.equal(startMatch(SHEET).ice.pieces.length, 0);
});

test('a throw that is taken back takes its pieces with it, and puts back what its brooms pushed', () => {
  const match = afterAHardHit({ x: -3.4, y: 0.2 });
  assert.ok(match.ice.newPieces.length >= 3);
  const done = finishThrow(match);
  assert.ok(done.wasPutBack);
  assert.equal(match.ice.pieces.length, 0);

  const swept = startMatch(SHEET, { hammer: 0 });
  swept.ice.stones.push(createStone({ number: 8, team: 0, x: -3.4, y: 0.2 }));
  const speed = 3.1;
  const shot = { speed, angle: angleOver(SHEET, 0, speed, 1, -3.4 - 2 * STONE_RADIUS, 0.2), turn: 1 };
  const line = previewPath(createIce(SHEET), shot, 1).find((point) => point.x >= -6);
  layPieces(swept.ice, [{ ...line, shape: 0.5 }]);
  const before = swept.ice.pieces;
  throwStone(swept, 1, shot);
  slideUntilRest(swept.ice, () => true);
  assert.notDeepEqual(swept.ice.pieces, before);
  assert.ok(finishThrow(swept).wasPutBack);
  assert.deepEqual(swept.ice.pieces, before);
});

test('one crossing costs a draw 0.5 to 1 m of run and 0.2 to 0.4 m to the side it curls, both ways alike', () => {
  let [run, aside, count] = [0, 0, 0];
  for (const x of [-5, -4, -3]) {
    for (let i = 0; i < 60; i += 1) {
      const pieces = scatter(x, 1.7 + i / 300);
      const { stone, steps } = slide(pieces);
      run += clean.stone.x - stone.x;
      aside += stone.y - acrossAt(clean.steps, steps.at(-1).x);
      count += 1;
      if (i > 5) continue;
      const mirrored = slide(pieces.map((piece) => ({ ...piece, y: -piece.y })), { shot: { ...DRAW, turn: -1 } }).stone;
      assert.ok(Math.abs(mirrored.x - stone.x) < 1e-9 && Math.abs(mirrored.y + stone.y) < 1e-9);
    }
  }
  assert.ok(run / count > 0.5 && run / count < 1, `${run / count} m of run`);
  assert.ok(aside / count > 0.2 && aside / count < 0.4, `${aside / count} m aside`);
});

test('the bend over pieces is smooth: no gain in speed, no kink, no jump', () => {
  for (const x of [-6, -4, -2, -1, -0.4]) {
    for (let i = 0; i < 40; i += 1) {
      const { steps } = slide([...scatter(x, 1.7 + i / 200), ...scatter(x + 0.3, 1.9 + i / 200)]);
      let last = null;
      for (let step = 1; step < steps.length; step += 1) {
        const [a, b] = [steps[step - 1], steps[step]];
        const [slower, faster] = [Math.hypot(b.vx, b.vy), Math.hypot(a.vx, a.vy)];
        assert.ok(slower <= faster, 'never faster');
        assert.ok(Math.hypot(b.x - a.x, b.y - a.y) <= faster * STEP_SECONDS + 1e-9, 'never a jump');
        if (slower < 0.05) break;
        const bend = Math.atan2(b.vy, b.vx) - Math.atan2(a.vy, a.vx);
        assert.ok(Math.abs(bend) < 0.012, `turned ${bend} in one step at ${slower} m/s`);
        if (last !== null) assert.ok(Math.abs(bend - last) < 0.0015, `the bend itself changed by ${bend - last} in one step`);
        last = bend;
      }
    }
  }
});

test('brooms push pieces into a bank beside the lane and lose none; the swept stone runs as on clean ice', () => {
  const sweeps = (stone) => stone.x > -6.5 && stone.x < -2;
  const bare = slide([], { sweeps });
  const pieces = scatter(-4);
  const swept = slide(pieces, { sweeps });
  assert.equal(swept.ice.pieces.length, pieces.length);
  assert.notDeepEqual(swept.ice.pieces, [...pieces].sort((a, b) => a.x - b.x));
  for (const piece of swept.ice.pieces) {
    const off = Math.min(...swept.steps.map((step) => Math.hypot(step.x - piece.x, step.y - piece.y)));
    assert.ok(off > PIECE_REACHES && off < LANE_HALF_WIDTH + 0.35, `${off}`);
  }
  assert.ok(Math.abs(swept.stone.x - bare.stone.x) < 0.1 && Math.abs(swept.stone.y - bare.stone.y) < 0.1);
  assert.ok(swept.ice.sweeperEnergy < bare.ice.sweeperEnergy - 0.02, 'pushing tires the sweepers more');

  // The bank still catches a stone that runs along it.
  const bank = swept.ice.pieces[0];
  const alongTheBank = { ...DRAW, angle: Math.atan2(bank.y - acrossAt(clean.steps, bank.x), bank.x - SHEET.releaseLine) };
  assert.ok(slide([], { shot: alongTheBank }).stone.x - slide(swept.ice.pieces, { shot: alongTheBank }).stone.x > 0.2);
});

test('sweeping again and again over many pieces never loses one or puts it off the sheet', () => {
  let pieces = [-6, -5, -4, -3, -2, -1].flatMap((x) => scatter(x));
  const count = pieces.length;
  for (let i = 0; i < 30; i += 1) {
    const { ice } = slide(pieces, { sheet: SHEET, sweeps: () => true, shot: { ...DRAW, speed: 2 + i / 60, angle: (i - 15) / 220, turn: i % 2 ? 1 : -1 } });
    pieces = ice.pieces;
    assert.equal(pieces.length, count);
    assert.ok(pieces.every((piece) => Math.abs(piece.y) < SHEET.halfWidth && Number.isFinite(piece.x)));
  }
});

test('the aim line, the unswept result and the slide itself all end in the same place', () => {
  const match = startMatch(SHEET, { hammer: 1 });
  layPieces(match.ice, scatter(-3));
  const shot = { ...DRAW, angle: 0 };
  const shown = previewPath(match.ice, shot).at(-1);
  throwStone(match, 1, shot);
  const { stop } = resultFromHere(match);
  slideUntilRest(match.ice);
  const stone = match.ice.stones[0];
  assert.deepEqual([shown.x, shown.y, stop.x, stop.y], [stone.x, stone.y, stone.x, stone.y]);
  assert.notEqual(stone.x, slide([], { sheet: SHEET }).stone.x);
});

test('the skip has a throw that allows for the pieces in its way, and it ends much nearer', () => {
  const picks = [{ number: 1, chips: 0, mass: 19 }];
  const button = shotsWorthTrying([], SHEET, 0, 5, picks)[0];
  const line = previewPath(createIce(SHEET), { speed: button.weight.speed, angle: button.angle, turn: button.turn }, 1);
  let [without, allowing, count] = [0, 0, 0];
  for (let i = 0; i < 60; i += 1) {
    const ice = createIce(SHEET);
    const on = line.find((point) => point.x >= -4.5 + (i % 5) * 0.8);
    layPieces(ice, piecesFrom({ x: on.x - 0.3, y: on.y + ((i % 7) - 3) * 0.04, speed: 1.6 + i / 100, heading: { x: 1, y: 0 } }, SHEET));
    const [plain, through] = shotsWorthTrying([], SHEET, 0, 5, picks, 1, ice.pieces);
    if (through.weight.speed <= plain.weight.speed) continue;
    assert.deepEqual(weightForSpeed(through.weight.speed).zone, through.weight.zone);
    const miss = (idea) => {
      const { x, y } = previewPath(ice, { speed: idea.weight.speed, angle: idea.angle, turn: idea.turn }).at(-1);
      return Math.hypot(x, y);
    };
    without += miss(plain);
    allowing += miss(through);
    count += 1;
  }
  assert.ok(count > 40 && allowing < 0.4 * without, `${allowing / count} m off against ${without / count} m, ${count} times`);
});

test('the rival thinks the same way about the same ice, and another way once pieces lie there', () => {
  const think = (pieces) => {
    const match = startMatch(SHEET, { hammer: 1 });
    match.nth = 10;
    match.ice.stones.push(createStone({ number: 8, team: 0, x: 0.5, y: 0.6 }));
    layPieces(match.ice, pieces);
    const { kind, number, turn, angle, weight } = finishThinking(thinkOverShot(match, luckFromSeed(4)));
    return { kind, number, turn, angle, speed: weight.speed };
  };
  const wall = [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6].flatMap((y) => [-2, -1.6].map((x) => ({ x, y, shape: 0.5 })));
  assert.deepEqual(think([]), think([]));
  assert.deepEqual(think(wall), think(wall));
  assert.notDeepEqual(think(wall), think([]));
});

test('once the brooms have pushed pieces aside, what SWEPT shows is where the stone really stops, and UNSWEPT where it would have', () => {
  const match = startMatch(SHEET, { hammer: 1 });
  layPieces(match.ice, scatter(-3));
  throwStone(match, 1, DRAW);
  const unswept = resultFromHere(match);
  let swept = null;
  const stone = match.ice.stones[0];
  const sweeps = () => stone.x > -6 && stone.x < -2;
  slideUntilRest(match.ice, sweeps, () => {
    // SWEPT is where it stops if the brooms come up now, so it is read once they have.
    if (swept === null && stone.x >= -2) swept = resultFromHere(match);
  });
  assert.ok(Math.hypot(swept.stop.x - stone.x, swept.stop.y - stone.y) < 1e-9);
  assert.ok(stone.x - unswept.stop.x > 0.6, `the pieces would have held it: ${stone.x} and ${unswept.stop.x}`);
});
