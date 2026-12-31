// Takes the entry's pictures from real matches on the real page, the same way every time. It is a function
// for a Playwright page (node tests/serve.mjs must be running); the autopilot plays up to each moment.
async (page) => {
  const browser = await page.context().browser().browserType().launch({ headless: true });
  // Closed whatever happens: a browser left behind would slow every later run.
  try {
    // The single eight-end match, the page opened at ?seed=<seed> and E pressed: every stone starts it without a chip.
    const lastStone = { isLong: true, seed: 2, moment: 'decider', style: 'full', keepsFresh: true, stones: 5, mostStones: 7, inRings: 2, clearBy: 0.42 };
    const upToTheEnd = [{ end: 7, nth: 2, seed: 703, style: 'guards' }, { end: 8, nth: 2, seed: 2004, style: 'full' }, { end: 8, nth: 4, seed: 4001, style: 'waits' }];
    const shots = [
      { file: 'screenshots/1-last-stone-of-the-end.jpg', ...lastStone, through: 'bank', shownLater: 0.3, changesMind: [...upToTheEnd, { end: 8, nth: 6, seed: 6001, style: 'waits' }, { end: 8, nth: 8, seed: 8001, style: 'waits' }] },
      // The other candidate for the first picture, kept out of the repository.
      { file: '.local/covers/a-bends-on-the-pieces.jpg', ...lastStone, through: 'bend', changesMind: [...upToTheEnd, { end: 8, nth: 6, seed: 6009, style: 'waits' }, { end: 8, nth: 8, seed: 8009, style: 'waits' }] },
      { file: 'screenshots/2-hard-hit-chips-a-stone.jpg', isLong: true, seed: 3, moment: 'hit', stones: 5, fromEnd: 9, later: 0.24 },
      { file: 'screenshots/3-three-bills-one-small-purse.jpg', match: 8, moment: 'bills' },
      { file: 'screenshots/4-what-decided-the-match.jpg', match: 8, seed: 32, moment: 'result', keepsChipped: true },
    ];
    const told = [];
    await Promise.all(shots.map(async (shot) => {
      const tab = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      const errors = [];
      tab.on('pageerror', (error) => errors.push(String(error)));
      // The page's own clock stands still, so the picture shows exactly the moment the script stopped at.
      await tab.addInitScript(() => {
        const real = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (draw) => real(() => draw(0));
      });
      await tab.goto(`http://localhost:8090/game/index.html?seed=${shot.seed ?? 1}`);
      told.push(shot.file, await tab.evaluate(async (wanted) => {
        const winters = await import('/tests/play-a-winter-in-the-page.mjs');
        if (wanted.isLong) {
          winters.openLongMatch();
          return winters.playOnTo(wanted);
        }
        await winters.openPhotoWinter(wanted.seed, { paysFirst: wanted.moment !== 'bills', match: wanted.match });
        if (wanted.moment !== 'bills') return winters.playOnTo(wanted);
        const page = (await import('/game/src/start-the-match.js')).between();
        winters.payByNeed(page);
        // The clock stands still in here, and the marked stone's line needs a moment to go home.
        page.clock += 1;
        return page.choice;
      }, shot), errors);
      await tab.waitForTimeout(200);
      await tab.screenshot({ path: shot.file, type: 'jpeg', quality: 84 });
      await tab.close();
    }));
    return told;
  } finally {
    await browser.close();
  }
}
