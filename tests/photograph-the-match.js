// Takes the entry's pictures from real matches on the real page, the same way every time. It is a function
// for a Playwright page (node tests/serve.mjs must be running); the autopilot plays up to each moment.
async (page) => {
  const browser = await page.context().browser().browserType().launch({ headless: true });
  // Closed whatever happens: a browser left behind would slow every later run.
  try {
    // The single eight-end match, the page opened at ?seed=<seed> and E pressed: every stone starts it without a chip.
    const lastStone = { isLong: true, seed: 34, moment: 'decider', through: 'bank', style: 'waits', keepsFresh: true, stones: 5, mostStones: 7, inRings: 2, clearBy: 0.42 };
    const upToTheEnd = [{ end: 7, nth: 2, seed: 707, style: 'guards' }, { end: 8, nth: 2, seed: 2003, style: 'guards' }, { end: 8, nth: 4, seed: 4002, style: 'fills' }, { end: 8, nth: 6, seed: 6005, style: 'waits' }, { end: 8, nth: 8, seed: 8009, style: 'waits' }];
    const shots = [
      { file: 'screenshots/1-last-stone-of-the-end.jpg', ...lastStone, changesMind: upToTheEnd },
      // Three matches of the photograph winter, each against another club, found by tests/moments-of-two-stones.mjs.
      { file: 'screenshots/2-choose-between-two-stones.jpg', match: 6, seed: 4, style: 'full', kind: 'choose', end: 3, nth: 7 },
      // One hundredth of a second in: the granite is in the air and the stones still touch.
      { file: 'screenshots/3-take-out-at-the-moment-of-impact.jpg', match: 4, seed: 1, style: 'full', kind: 'impact', end: 4, nth: 9, later: 0.01 },
      { file: 'screenshots/4-last-stone-hits-and-rolls.jpg', match: 9, seed: 52, style: 'waits', kind: 'last', end: 3, nth: 10 },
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
        await winters.openPhotoWinter(wanted.seed, { match: wanted.match });
        const { playToMoment } = await import('/tests/moments-of-two-stones.mjs');
        return playToMoment((await import('/game/src/start-the-match.js')).running(), wanted);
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
