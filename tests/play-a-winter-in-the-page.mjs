// Runs inside the page: the autopilot plays the winter on screen up to match `played`, paying bills by need.
import { between, openWinter, running } from '../game/src/start-the-match.js';
import { payBills } from '../game/src/club/twelve-matches-with-the-same-eight-stones.js';
import { mark } from '../game/src/screen/pick-which-bills-to-pay.js';
import { autopilot, runOn } from './autopilot.mjs';

export function payByNeed(page) {
  const { winter } = page;
  if (winter.legs <= 0.4) mark(page, 'rest');
  for (const stone of [...winter.stones].sort((a, b) => b.chips - a.chips)) if (stone.chips >= 3 && (page.choice.rest || winter.legs > 0.4)) mark(page, stone.number);
  if (winter.iceWear >= 2) mark(page, 'flood');
}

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

/** The kept photograph winter, reached by the autopilot's own play (winter 7, after eight matches), with its bills paid by need and its next match under `seed`. */
export async function openPhotoWinter(seed, { paysFirst = true } = {}) {
  const winter = await (await fetch('/tests/winter-for-the-photographs.json')).json();
  openWinter(winter);
  if (!paysFirst) return;
  payByNeed(between());
  openWinter({ ...payBills(winter, between().choice), seed });
}

let matches = 0;
const finished = () => matches;
