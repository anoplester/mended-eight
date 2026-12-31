// Plays the single eight-end match on the real page with a real mouse and keyboard, for a Playwright page: in by the
// E key on the bills screen, out by the button on the result. Fails on a console error, a stuck turn, or if the kept
// winter changed by one letter. Most of each slide is run ahead. It clicks where the page draws.
async (page) => {
  const browser = await page.context().browser().browserType().launch({ headless: true });
  // Closed whatever happens: a browser left behind would slow every later run.
  try {
    const tab = await browser.newPage({ viewport: { width: 768, height: 480 } });
    const errors = [];
    tab.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    tab.on('pageerror', (error) => errors.push(String(error)));
    await tab.goto('http://localhost:8090/tests/judge-sheet.html');
    // A winter good-7 really saved, waiting at its bills.
    await tab.evaluate(async () => {
      const winter = (await (await fetch('/tests/winters-saved-by-good-7.json')).json())['at the bills after match 10'];
      (await import('/game/src/club/winter-is-kept-in-this-browser.js')).keepWinter(winter);
    });
    await tab.goto('http://localhost:8090/');
    await tab.waitForTimeout(300);
    const kept = () => tab.evaluate(() => JSON.stringify(Object.entries(localStorage)));
    const before = await kept();
    const look = () => tab.evaluate(async () => {
      const start = await import('/game/src/start-the-match.js');
      const [game, between] = [start.running(), start.between()];
      return between ? { phase: 'bills', played: between.winter.played } : { phase: game.phase, end: game.match.endNumber, of: game.match.endsToPlay, nth: game.match.nth, score: game.match.score, thought: game.thoughtFor ?? 0 };
    });
    const click = async (file, name, given) => {
      const [x, y] = await tab.evaluate(async ([from, called, with_]) => {
        const it = (await import(`/game/src/screen/${from}.js`))[called];
        const box = typeof it === 'function' ? it(with_) : it;
        return [box.x + box.width / 2, box.y + box.height / 2];
      }, [file, name, given]);
      await tab.mouse.click(x * 0.6, y * 0.6);
    };
    if ((await look()).phase !== 'bills') throw new Error('the kept winter did not load at its bills');
    await tab.keyboard.press('KeyE');
    await tab.waitForTimeout(100);
    const began = Date.now();
    const thoughts = [];
    let [throws, last, since, score] = [0, '', Date.now(), null];
    let now = await look();
    if (now.of !== 8) throw new Error('the sign did not start an eight-end match');
    while (now.phase !== 'bills') {
      const key = `${now.phase} ${now.end} ${now.nth}`;
      if (key !== last) {
        if (now.phase === 'call') thoughts.push(now.thought);
        if (now.phase === 'aim' && now.end === 8) await tab.screenshot({ path: 'out/look/long-end-8.png' });
        if (now.phase === 'result') await tab.screenshot({ path: 'out/look/long-result.png' });
        [last, since] = [key, Date.now()];
      }
      if (Date.now() - since > 45000) throw new Error(`stuck: ${key}`);
      if (now.phase === 'plan') await click('rack-plan-and-hammer-cards', 'planButton', now.end % 2);
      else if (now.phase === 'choice') await tab.keyboard.press('1');
      else if (now.phase === 'end') await click('rack-plan-and-hammer-cards', 'continueButton');
      else if (now.phase === 'result') {
        score = now.score;
        await click('match-result-by-end-and-plan', 'playAgainButton');
      } else if (now.phase === 'aim') {
        throws += 1;
        await tab.mouse.move(480, 240);
        await tab.mouse.down();
        await tab.mouse.move(336, 198 + 3 * (throws % 7), { steps: 6 });
        await tab.waitForTimeout(120);
        await tab.mouse.up();
      }
      await tab.waitForTimeout(30);
      await tab.evaluate(async () => {
        const game = (await import('/game/src/start-the-match.js')).running();
        const { passTime } = await import('/game/src/turns/you-and-the-rival-take-turns.js');
        for (let i = 0; i < 200; i += 1) if (game && ['slide', 'look', 'call'].includes(game.phase)) passTime(game, 1 / 60, i % 3 === 0);
      });
      now = await look();
    }
    if (now.played !== 10) throw new Error('it did not come back to the same bills');
    if ((await kept()) !== before) throw new Error('the kept winter was touched');
    if (errors.length > 0) throw new Error(errors.join('; '));
    return { throws, score, slowestThoughtMs: Math.max(...thoughts), meanThoughtMs: thoughts.reduce((a, b) => a + b, 0) / thoughts.length, seconds: (Date.now() - began) / 1000 };
  } finally {
    await browser.close();
  }
}
