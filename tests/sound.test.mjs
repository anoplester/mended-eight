// What should be heard, and when the sound may open. The sounds themselves are measured in the page
// (tests/listen-to-the-page.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SILENCE, knockLoudness, startListening } from '../game/src/sound/what-the-roof-sounds-like-now.js';
import { isMutedIn, openTheSound } from '../game/src/sound/m-turns-the-sound-off.js';
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { letGo, callPlan, passTime, setAim, startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { autopilot, runOn } from './autopilot.mjs';

const memory = () => {
  const box = new Map();
  return { getItem: (key) => box.get(key) ?? null, setItem: (key, value) => box.set(key, value) };
};

test('the rumble follows the stone down to silence, and brooms are heard only while they scrub', () => {
  const game = startPlaying({ hammer: 1, luck: luckFromSeed(3) });
  callPlan(game, 'STEAL');
  setAim(game, { pull: 0.5, line: 0 });
  const hear = startListening();
  assert.equal(hear(game).rumble, 0);
  letGo(game, 0);
  const rumbles = [];
  let scrubbed = 0;
  while (game.phase === 'slide') {
    passTime(game, 0.1, rumbles.length >= 10 && rumbles.length < 20);
    const { rumble, scrub, knocks } = hear(game);
    rumbles.push(rumble);
    if (scrub > 0) scrubbed += 1;
    assert.equal(scrub > 0, game.phase === 'slide' && game.slide.isSwept);
    assert.deepEqual(knocks, []);
  }
  assert.ok(rumbles.slice(1).every((now, i) => now <= rumbles[i] + 1e-9), 'never louder as it slows');
  assert.ok(rumbles[0] > 0.6 && rumbles.at(-1) === 0);
  assert.ok(scrubbed >= 9 && scrubbed <= 11);
});

test('every knock of a match sounds once, louder for a harder hit', () => {
  assert.ok(knockLoudness(2) > knockLoudness(1) && knockLoudness(1) > knockLoudness(0.2) && knockLoudness(9) === 1);
  const game = startPlaying({ hammer: 0, luck: luckFromSeed(4) });
  const pilot = autopilot(4);
  const hear = startListening();
  let [heard, calls] = [0, 0];
  const slides = new Set();
  while (game.phase !== 'result') {
    pilot.act(game);
    runOn(game, () => {
      if (game.slide !== null) slides.add(game.slide);
      const { knocks, crowd } = hear(game);
      heard += knocks.length;
      if (crowd !== null) calls += 1;
      return false;
    }, 0.1);
  }
  const made = [...slides].reduce((sum, slide) => sum + slide.knocks.length, 0);
  assert.ok(made > 5);
  assert.equal(heard, made);
  assert.ok(calls >= 3 && calls < 60, `${calls} crowd calls`);
  assert.deepEqual(hear(null), SILENCE);
});

/** Just enough of a page: listeners, and an AudioContext that only counts how often it is opened. */
function fakePage() {
  const listeners = [];
  let opened = 0;
  return {
    addEventListener: (type, act) => listeners.push([type, act]),
    fire: (type, event = {}) => listeners.filter(([each]) => each === type).forEach(([, act]) => act(event)),
    AudioContext: class {
      constructor() {
        opened += 1;
        throw new Error('no loudspeaker here');
      }
    },
    opened: () => opened,
  };
}

test('no sound opens before the first click or key, and a browser without sound still plays', () => {
  for (const first of ['pointerdown', 'keydown']) {
    const page = fakePage();
    const sound = openTheSound(page, memory());
    sound.hear(null);
    assert.equal(page.opened(), 0);
    page.fire(first, { code: 'Digit1' });
    assert.equal(page.opened(), 1);
    sound.hear(null);
  }
});

test('M turns the sound off and on, and the choice is remembered', () => {
  const [page, storage] = [fakePage(), memory()];
  const sound = openTheSound(page, storage);
  assert.equal(sound.isMuted(), false);
  page.fire('keydown', { code: 'KeyM' });
  assert.equal(sound.isMuted(), true);
  page.fire('keydown', { code: 'KeyM', repeat: true });
  assert.equal(openTheSound(fakePage(), storage).isMuted(), true);
  page.fire('keydown', { code: 'KeyM' });
  assert.equal(isMutedIn(storage), false);
  assert.equal(openTheSound(fakePage(), null).isMuted(), false);
});
