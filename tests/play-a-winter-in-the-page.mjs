// Runs inside the page: the autopilot plays the winter on screen up to match `played`, paying bills by need.
import { between, openWinter, running } from '../game/src/start-the-match.js';
import { payBills } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { payByNeed } from './pay-by-need.mjs';
import { autopilot, runOn } from './autopilot.mjs';
import { playTo } from './moments.mjs';

export { payByNeed };
/** The match on screen, played on to a moment worth a picture. */
export const playOnTo = (wanted) => playTo(running(), wanted);

/** Stops on the bills page after match `played`, or with match `played + 1` ready if `startsNext`. */
export async function playWinterTo(played, { seed = 1, startsNext = false } = {}) {
  while (true) {
    const page = between();
    if (page) {
      if (page.winter.played >= played && !startsNext) return page.winter;
      payByNeed(page);
      const paid = payBills(page.winter, page.choice);
      openWinter(paid);
      if (paid.played >= played) return paid;
      continue;
    }
    const pilot = autopilot(seed + 31 * finished());
    const game = running();
    while (game.phase !== 'result') {
      pilot.act(game);
      runOn(game);
    }
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' }));
    matches += 1;
    // Let the page draw, so the browser never calls it stuck.
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

/** The kept photograph winter (tests/play-photograph-winters.mjs keep 1) just before match `match`, with its bills paid by need and that match under `seed`. */
export async function openPhotoWinter(seed, { paysFirst = true, match = 8 } = {}) {
  const winter = (await (await fetch('/tests/winter-for-the-photographs.json')).json())[match - 1];
  openWinter(winter);
  if (!paysFirst) return;
  payByNeed(between());
  openWinter({ ...payBills(winter, between().choice), seed });
}

/** The single eight-end match as anyone gets it: the page opened at ?seed=<seed>, then E. */
export function openLongMatch() {
  dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e' }));
  if (running()?.match.endsToPlay !== 8) throw new Error('the long match did not open');
}

let matches = 0;
const finished = () => matches;
