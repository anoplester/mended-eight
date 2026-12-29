// Plays one whole match on the real page with a real mouse and keyboard, for a Playwright page. Fails on any
// console error or if a turn gets stuck. Most of each slide is run ahead, or it would take 20 minutes.
async (page) => {
  const browser = await page.context().browser().browserType().launch({ headless: true });
  const tab = await browser.newPage({ viewport: { width: 768, height: 480 } });
  const errors = [];
  tab.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  tab.on('pageerror', (error) => errors.push(String(error)));
  await tab.goto('http://localhost:8090/game/index.html?seed=31');
  const look = () => tab.evaluate(async () => {
    const game = (await import('/game/src/start-the-match.js')).running();
    return { phase: game.phase, end: game.match.endNumber, nth: game.match.nth, score: game.match.score, thought: game.thoughtFor ?? 0, isOver: game.match.isOver };
  });
  const at = (x, y) => [x * 0.6, y * 0.6];
  const seen = {};
  const thoughts = [];
  let throws = 0;
  let before = '';
  let since = Date.now();
  const began = Date.now();
  let now = await look();
  while (now.phase !== 'result') {
    const key = `${now.phase} ${now.end} ${now.nth}`;
    if (key !== before) {
      if (now.phase === 'call') thoughts.push(now.thought);
      if (!seen[now.phase]) await tab.screenshot({ path: `out/look/small-${now.phase}.png` });
      seen[now.phase] = (seen[now.phase] ?? 0) + 1;
      before = key;
      since = Date.now();
    }
    if (Date.now() - since > 45000) throw new Error(`stuck: ${key}`);
    if (now.phase === 'plan') await tab.mouse.click(...at(1170, now.end % 2 ? 300 : 420));
    else if (now.phase === 'choice') await tab.keyboard.press('1');
    else if (now.phase === 'end') await (now.end % 2 ? tab.mouse.click(...at(1174, 588)) : tab.keyboard.press('Enter'));
    else if (now.phase === 'aim') {
      throws += 1;
      if (throws % 2) {
        await tab.mouse.move(...at(800, 400));
        await tab.mouse.down();
        await tab.mouse.move(...at(560, 330 + 5 * (throws % 7)), { steps: 8 });
        await tab.waitForTimeout(150);
        await tab.mouse.up();
      } else {
        await tab.keyboard.press('KeyT');
        for (let i = 0; i < 3; i += 1) await tab.keyboard.press('ArrowLeft');
        for (let i = 0; i < 8; i += 1) await tab.keyboard.press('ArrowDown');
        await tab.keyboard.press('Enter');
      }
      await tab.keyboard.down('Space');
      await tab.waitForTimeout(1500);
      await tab.keyboard.up('Space');
    }
    await tab.waitForTimeout(60);
    // Real time would take 20 minutes: run most of each slide through the same passTime the frames use.
    await tab.evaluate(async () => {
      const game = (await import('/game/src/start-the-match.js')).running();
      const { passTime } = await import('/game/src/turns/you-and-the-rival-take-turns.js');
      if (['slide', 'look', 'call'].includes(game.phase)) for (let i = 0; i < 60; i += 1) if (['slide', 'look', 'call'].includes(game.phase)) passTime(game, 1 / 60);
    });
    now = await look();
  }
  await tab.waitForTimeout(100);
  await tab.screenshot({ path: 'out/look/small-result.png' });
  await browser.close();
  return { errors, throws, score: now.score, seen, slowestThoughtMs: Math.max(...thoughts), meanThoughtMs: thoughts.reduce((a, b) => a + b, 0) / thoughts.length, seconds: (Date.now() - began) / 1000 };
}
