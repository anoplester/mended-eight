// Fixed positions where the right kind of shot is clear. Side 1 is the rival and always throws next.
// Each position is thought over with five different lucks, and the skip must find the shot every time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHEET } from '../game/src/sheet/sheet-dimensions.js';
import { createStone } from '../game/src/stones/heavy-stones-slide-and-curl.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startMatch, teamUp } from '../game/src/match/four-ends-five-of-eight-stones.js';
import { finishThinking, thinkOverShot } from '../game/src/rivals/rival-skip-draws-or-takes-out.js';
import { scoreEnd } from '../game/src/rules/closest-stones-score-and-pass-the-hammer.js';

const YOU = 0;
const RIVAL = 1;

/** `stones` are [team, x, y]. `lead` is the rival's. */
function position({ nth, hammer, lead = 0, endNumber = 4, stones, chips }) {
  const match = startMatch(SHEET, { hammer, chips });
  Object.assign(match, { nth, endNumber, score: lead >= 0 ? [2, 2 + lead] : [2 - lead, 2] });
  const used = [0, 0];
  match.ice.stones = stones.map(([team, x, y]) => {
    used[team] += 1;
    match.sets[team][8 - used[team]].thrown = true;
    return createStone({ team, x, y, number: 9 - used[team] });
  });
  assert.equal(teamUp(match), RIVAL, 'the rival throws next');
  return match;
}

function calls(setup) {
  return [1, 2, 3, 4, 5].map((seed) => finishThinking(thinkOverShot(position(setup), luckFromSeed(seed))));
}

function allMatch(found, isRight) {
  assert.ok(found.every(isRight), found.map((call) => `${call.kind} at ${call.target ? `${call.target.team}(${call.target.x}, ${call.target.y})` : '-'}: ${call.words}`).join(' | '));
}

const POSITIONS = {
  'puts up a guard when behind': [
    // Played out 100 times each way in a level last end, opening with a guard won 22 and a draw 8.
    { nth: 1, hammer: YOU, lead: -1, stones: [] },
    (call) => call.kind === 'guard',
  ],
  'clears a guard when ahead': [
    { nth: 4, hammer: RIVAL, lead: 2, stones: [[YOU, -3, 0], [YOU, -3.8, 0.1], [RIVAL, 0.5, 1]] },
    (call) => call.kind === 'take-out' && call.target.x < -2,
  ],
  'draws around a guard': [
    { nth: 10, hammer: RIVAL, stones: [[YOU, -3, 0], [YOU, -3.4, 0.3], [YOU, -0.2, 0.75], [YOU, 1, 0.9], [RIVAL, -3, -1.2]] },
    (call) => (call.kind === 'draw' || call.kind === 'freeze') && scoreEnd(call.clean.stones, SHEET).team === RIVAL,
  ],
  'freezes when it needs two and trading stones will not do': [
    { nth: 6, hammer: RIVAL, lead: -2, stones: [[YOU, 0.67, 0.65], [YOU, -1.45, 0.58], [RIVAL, 0.59, -1.5]] },
    (call) => call.kind === 'freeze',
  ],
  'takes out your best stone': [
    { nth: 8, hammer: RIVAL, stones: [[YOU, 0, 0], [YOU, 1, 1], [RIVAL, 0.4, -0.9]] },
    (call) => call.kind === 'take-out' && call.target.x === 0,
  ],
  'protects its own stone': [
    { nth: 5, hammer: YOU, endNumber: 1, stones: [[RIVAL, 0.45, 0.23], [RIVAL, -3.35, 1.29]] },
    (call) => call.kind === 'guard' && call.target?.team === RIVAL,
  ],
  'blanks to keep the hammer': [
    { nth: 10, hammer: RIVAL, endNumber: 3, stones: [[YOU, -3.4, 1.4]] },
    (call) => scoreEnd(call.clean.stones, SHEET).team === null && call.words === 'Blanking to keep the hammer',
  ],
  'gives up one point rather than risk a big end': [
    { nth: 9, hammer: YOU, lead: 2, stones: [[YOU, 0.1, 0.1], [YOU, 0.4, -0.8], [YOU, 0.5, 0.95], [RIVAL, 1.5, 0]] },
    // Leading by two, one against is fine and three is not: leave at most one of their stones counting.
    (call) => {
      const end = scoreEnd(call.clean.stones, SHEET);
      return end.team === RIVAL || end.points <= 1;
    },
  ],
};

for (const [name, [setup, isRight]] of Object.entries(POSITIONS)) {
  test(`the rival ${name}`, () => allMatch(calls(setup), isRight));
}

test('the rival keeps its chipped stones off a straight hit, and its last good one for the end', () => {
  const chips = [[0, 0, 0, 0, 0, 0, 0, 0], [5, 0, 5, 5, 5, 5, 5, 5]];
  const last = calls({ nth: 10, hammer: RIVAL, chips, stones: [[YOU, 0, 0]] });
  allMatch(last, (call) => call.number === 2);
});

test('the same luck gives the same call', () => {
  const setup = POSITIONS['takes out your best stone'][0];
  const [a, b] = [1, 1].map((seed) => finishThinking(thinkOverShot(position(setup), luckFromSeed(seed))));
  assert.deepEqual([a.number, a.angle, a.weight.speed, a.words], [b.number, b.angle, b.weight.speed, b.words]);
});
