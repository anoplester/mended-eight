// Takes the entry's pictures from real matches on the real page, the same way every time. It is a function
// for a Playwright page (node tests/serve.mjs must be running); the autopilot plays up to each moment.
async (page) => {
  const browser = await page.context().browser().browserType().launch({ headless: true });
  const shots = [
    { file: '1-last-stone-of-the-end.jpg', seed: 1247, keepsChipped: true, moment: 'cover' },
    { file: '2-hard-hit-chips-a-stone.jpg', seed: 103, keepsChipped: false, moment: 'hit' },
    { file: '3-take-one-or-keep-the-hammer.jpg', seed: 85, keepsChipped: false, moment: 'choice' },
    { file: '4-what-decided-the-match.jpg', seed: 11, keepsChipped: false, moment: 'result' },
  ];
  const told = [];
  for (const shot of shots) {
    const tab = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    tab.on('pageerror', (error) => errors.push(String(error)));
    // The page's own clock stands still, so the picture shows exactly the moment the script stopped at.
    await tab.addInitScript(() => {
      const real = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (draw) => real(() => draw(0));
    });
    await tab.goto(`http://localhost:8090/game/index.html?seed=${shot.seed}`);
    told.push(shot.file, await tab.evaluate(async (wanted) => (await import('/tests/moments.mjs')).playTo(wanted), shot), errors);
    await tab.waitForTimeout(200);
    await tab.screenshot({ path: `screenshots/${shot.file}`, type: 'jpeg', quality: 90 });
    await tab.close();
  }
  await browser.close();
  return told;
}
