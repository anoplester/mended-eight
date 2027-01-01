// Plays one whole match and pays the bills after it, on the real page with a real mouse and keyboard, for a
// Playwright page. Then loads the page again to see that the winter was kept. Fails on any console error or if
// a turn gets stuck. Most of each slide is run ahead, or it would take 20 minutes. It clicks where the page draws.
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
    await tab.goto('http://localhost:8090/');
    const look = () => tab.evaluate(async () => {
      const start = await import('/game/src/start-the-match.js');
      const [game, page] = [start.running(), start.between()];
      if (page) return { phase: 'bills', end: page.winter.played, nth: 0, winter: page.winter, choice: page.choice };
      return { phase: game.phase, end: game.match.endNumber, nth: game.match.nth, score: game.match.score, thought: game.thoughtFor ?? 0, isOver: game.match.isOver };
    });
    const at = (x, y) => [x * 0.6, y * 0.6];
    /** Click the middle of a button, found by the name of the function or value the page draws it from. */
    const click = async (file, name, given) => {
      const spot = await tab.evaluate(async ([from, called, with_]) => {
        const it = (await import(`/game/src/screen/${from}.js`))[called];
        const box = typeof it === 'function' ? it(with_) : it;
        return [box.x + (box.width ?? 0) / 2, box.y + (box.height ?? 0) / 2];
      }, [file, name, given]);
      await tab.mouse.click(...at(...spot));
    };
    const two = () => tab.evaluate(async () => {
      const game = (await import('/game/src/start-the-match.js')).running();
      const { twoStonesOneAim } = await import('/game/src/turns/two-stones-one-aim.js');
      const { ringOf } = await import('/game/src/screen/two-paths-with-numbered-rings.js');
      const { inHouse } = await import('/game/src/screen/where-things-go-on-screen.js');
      const it = twoStonesOneAim(game);
      const tell = (each) => each && { number: each.number, chance: each.chance, at: inHouse(...Object.values(ringOf(each, game.match.ice.stones))) };
      return it && { held: tell(it.held), beside: tell(it.beside) };
    });
    /** With the mouse and the keys: the two stones of the aim that waits at the start of a go, swapped on the ice and back, and another weighed. */
    const chooseBetweenTwo = async () => {
      const began = Date.now();
      let now = await two();
      while ([now.held, now.beside].some((each) => each && each.chance === null)) {
        if (Date.now() - began > 3000) throw new Error('the chances never came');
        await tab.waitForTimeout(15);
        now = await two();
      }
      const ms = Date.now() - began;
      if (!now.beside) return { ms, alike: true };
      const must = (is, what) => {
        if (!is) throw new Error(`${what}: ${JSON.stringify(now)}`);
      };
      if (now.beside.at[0] > 30) {
        await tab.mouse.click(...at(...now.beside.at));
        const swapped = await two();
        must(swapped.held.number === now.beside.number && swapped.held.chance === now.beside.chance && swapped.beside.chance === now.held.chance, 'a click on the ring did not swap');
        await tab.keyboard.press('KeyX');
      }
      must((await two()).held.number === now.held.number, 'X did not swap back');
      await tab.keyboard.press('KeyC');
      const other = await two();
      must(other.held.number === now.held.number && other.held.chance === now.held.chance, 'C changed the held stone');
      await tab.keyboard.press(`Shift+Digit${now.beside.number}`);
      must((await two()).beside.number === now.beside.number, 'Shift and a number did not weigh that stone');
      await click('two-paths-with-numbered-rings', 'swapButton');
      must((await two()).held.number === now.beside.number, 'the words X: SWAP do not answer to the mouse');
      return { ms, held: now.held.number, beside: now.beside.number, other: other.beside.number, chances: [now.held.chance, now.beside.chance] };
    };
    const chosen = [];
    const seen = {};
    const thoughts = [];
    let throws = 0;
    let before = '';
    let since = Date.now();
    const began = Date.now();
    let now = await look();
    const scores = [];
    const paid = [];
    while (now.phase !== 'bills') {
      const key = `${scores.length} ${now.phase} ${now.end} ${now.nth}`;
      if (key !== before) {
        if (now.phase === 'call') thoughts.push(now.thought);
        if (!seen[now.phase]) await tab.screenshot({ path: `out/look/small-${now.phase}.png` });
        seen[now.phase] = (seen[now.phase] ?? 0) + 1;
        before = key;
        since = Date.now();
      }
      if (Date.now() - since > 45000) throw new Error(`stuck: ${key}`);
      if (now.phase === 'plan') await click('rack-plan-and-hammer-cards', 'planButton', now.end % 2 ? 0 : 1);
      else if (now.phase === 'result') {
        scores.push(now.score);
        await click('match-result-by-end-and-plan', 'playAgainButton');
      } else if (now.phase === 'choice') await tab.keyboard.press('1');
      else if (now.phase === 'end') await (now.end % 2 ? click('rack-plan-and-hammer-cards', 'continueButton') : tab.keyboard.press('Enter'));
      else if (now.phase === 'aim') {
        throws += 1;
        if (throws < 9) chosen.push(await chooseBetweenTwo());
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
    // Grind the most chipped stone with the mouse, rest or flood with a key if the purse reaches, and go on.
    const worst = kept.winter.stones.reduce((a, b) => (b.chips > a.chips ? b : a));
    // Pointing at a stone makes its line stand out; a click marks it, and another takes the mark away.
    const spot = await tab.evaluate(async (number) => (await import('/game/src/screen/three-bills-and-one-small-purse.js')).stoneSpot(number), worst.number);
    await tab.mouse.move(...at(spot.x, spot.y));
    if ((await tab.evaluate(async () => (await import('/game/src/start-the-match.js')).between().pointedAt)) !== worst.number) throw new Error('the stone pointed at was not noticed');
    await click('three-bills-and-one-small-purse', 'stoneSpot', worst.number);
    await click('three-bills-and-one-small-purse', 'stoneSpot', worst.number);
    if ((await look()).choice.regrind.length > 0) throw new Error('a second click did not undo the mark');
    // The two signs at the edge answer to the mouse too.
    for (const [i, name] of ['flood', 'rest'].entries()) {
      await click('three-bills-and-one-small-purse', 'billButton', i);
      if (!(await look()).choice[name]) throw new Error(`${name} could not be paid with the mouse`);
      await click('three-bills-and-one-small-purse', 'billButton', i);
      if ((await look()).choice[name]) throw new Error(`${name} could not be taken back`);
    }
    await click('three-bills-and-one-small-purse', 'stoneSpot', worst.number);
    await tab.keyboard.press('KeyR');
    await tab.keyboard.press('KeyF');
    paid.push((await look()).choice);
    if (paid.at(-1).regrind.length === 0) throw new Error('no stone could be reground');
    await tab.waitForTimeout(150);
    await tab.screenshot({ path: 'out/look/small-bills-chosen.png' });
    await click('three-bills-and-one-small-purse', 'playButton');
    await tab.waitForTimeout(300);
    const after = await look();
    if (after.phase !== 'plan') throw new Error(`the next match did not start: ${after.phase}`);
    if (errors.length > 0) throw new Error(errors.join('; '));
    return { errors, throws, chosen, scores, paid, kept: { played: kept.winter.played, purse: kept.winter.purse, stones: kept.winter.stones.map((stone) => `${stone.chips}/${stone.mass}`) }, seen, slowestThoughtMs: Math.max(...thoughts), meanThoughtMs: thoughts.reduce((a, b) => a + b, 0) / thoughts.length, seconds: (Date.now() - began) / 1000 };
  } finally {
    await browser.close();
  }
}
