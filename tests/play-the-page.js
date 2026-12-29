// Plays two whole matches in a row, with the bills between them, on the real page with a real mouse and keyboard,
// for a Playwright page. Then loads the page again to see that the winter was kept. Fails on any
// console error or if a turn gets stuck. Most of each slide is run ahead, or it would take 20 minutes.
async (page) => {
  const browser = await page.context().browser().browserType().launch({ headless: true });
  // Closed whatever happens: a browser left behind would slow every later run.
  try {
    const tab = await browser.newPage({ viewport: { width: 768, height: 480 } });
    const errors = [];
    tab.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    tab.on('pageerror', (error) => errors.push(String(error)));
    await tab.goto('http://localhost:8090/tests/judge-sheet.html');
    // A kept winter with a worn set and money in the tin, so the matches are the same every time and the page has to load it.
    await tab.evaluate(async () => {
      const { startWinter } = await import('/game/src/club/twelve-matches-with-the-same-eight-stones.js');
      (await import('/game/src/club/winter-is-kept-in-this-browser.js')).keepWinter(((winter) => ({ ...winter, purse: 45, stones: winter.stones.map((stone, i) => ({ ...stone, chips: i % 3 })) }))(startWinter(31)));
    });
    await tab.goto('http://localhost:8090/game/index.html');
    const look = () => tab.evaluate(async () => {
      const start = await import('/game/src/start-the-match.js');
      const [game, page] = [start.running(), start.between()];
      if (page) return { phase: 'bills', end: page.winter.played, nth: 0, winter: page.winter, choice: page.choice };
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
    const scores = [];
    const paid = [];
    while (scores.length < 2 || now.phase !== 'bills') {
      const key = `${scores.length} ${now.phase} ${now.end} ${now.nth}`;
      if (key !== before) {
        if (now.phase === 'call') thoughts.push(now.thought);
        if (!seen[now.phase]) await tab.screenshot({ path: `out/look/small-${now.phase}.png` });
        seen[now.phase] = (seen[now.phase] ?? 0) + 1;
        before = key;
        since = Date.now();
      }
      if (Date.now() - since > 45000) throw new Error(`stuck: ${key}`);
      if (now.phase === 'plan') await tab.mouse.click(...at(1178, now.end % 2 ? 370 : 490));
      else if (now.phase === 'result') {
        scores.push(now.score);
        await tab.mouse.click(...at(630, 727));
      } else if (now.phase === 'bills') {
        // Grind the most chipped stone with the mouse, rest or flood with a key if the purse reaches, and go on.
        const worst = now.winter.stones.reduce((a, b) => (b.chips > a.chips ? b : a));
        await tab.mouse.click(...at(92 + (worst.number - 1) * 156.5, 186));
        await tab.keyboard.press('KeyR');
        await tab.keyboard.press('KeyF');
        paid.push((await look()).choice);
        if (paid.at(-1).regrind.length === 0) throw new Error('no stone could be reground');
        await tab.waitForTimeout(150);
        await tab.screenshot({ path: 'out/look/small-bills-chosen.png' });
        await tab.mouse.click(...at(1132, 742));
      } else if (now.phase === 'choice') await tab.keyboard.press('1');
      else if (now.phase === 'end') await (now.end % 2 ? tab.mouse.click(...at(1178, 649)) : tab.keyboard.press('Enter'));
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
        if (game && ['slide', 'look', 'call'].includes(game.phase)) for (let i = 0; i < 60; i += 1) if (['slide', 'look', 'call'].includes(game.phase)) passTime(game, 1 / 60);
      });
      now = await look();
    }
    await tab.reload();
    await tab.waitForTimeout(300);
    const kept = await look();
    if (JSON.stringify(kept.winter) !== JSON.stringify(now.winter)) throw new Error('the winter was not kept');
    return { errors, throws, scores, paid, kept: { played: kept.winter.played, purse: kept.winter.purse, stones: kept.winter.stones.map((stone) => `${stone.chips}/${stone.mass}`) }, seen, slowestThoughtMs: Math.max(...thoughts), meanThoughtMs: thoughts.reduce((a, b) => a + b, 0) / thoughts.length, seconds: (Date.now() - began) / 1000 };
  } finally {
    await browser.close();
  }
}
