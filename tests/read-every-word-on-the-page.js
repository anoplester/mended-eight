// Plays real matches on the real page at 768 x 480 and looks at every word drawn: none under 12 pixels tall, no two over each
// other. Then times a slide with 30 pieces on the ice. A function for a Playwright page, while node tests/serve.mjs runs.
async (page) => {
  const browser = await page.context().browser().browserType().launch({ headless: true });
  // Closed whatever happens: a browser left behind would slow every later run.
  try {
    const open = async () => {
      const tab = await browser.newPage({ viewport: { width: 768, height: 480 } });
      const errors = [];
      tab.on('pageerror', (error) => errors.push(String(error)));
      await tab.goto('http://localhost:8090/game/index.html?seed=1');
      return { tab, errors };
    };
    const read = async ({ match, seed, sweeps }) => {
      const { tab, errors } = await open();
      const seen = await tab.evaluate(async ({ match, seed, sweeps }) => {
        const { openPhotoWinter } = await import('/tests/play-a-winter-in-the-page.mjs');
        await openPhotoWinter(seed, { match });
        const { between, running } = await import('/game/src/start-the-match.js');
        const { drawMatch } = await import('/game/src/screen/draw-the-match.js');
        const { drawBetweenMatches } = await import('/game/src/screen/three-bills-and-one-small-purse.js');
        const { passTime, setAim } = await import('/game/src/turns/you-and-the-rival-take-turns.js');
        const { autopilot } = await import('/tests/autopilot.mjs');
        const game = running();
        const pilot = autopilot(seed);
        const canvas = document.createElement('canvas');
        [canvas.width, canvas.height] = [768, 480];
        const pen = canvas.getContext('2d');
        let words = [];
        const write = pen.fillText.bind(pen);
        pen.fillText = (said, x, y) => {
          const { a, d, e, f } = pen.getTransform();
          const box = pen.measureText(said);
          const tall = Number(/([\d.]+)px/.exec(pen.font)[1]) * d;
          if (pen.globalAlpha > 0.1) words.push({ said: String(said), tall, left: e + a * (x - box.actualBoundingBoxLeft), right: e + a * (x + box.actualBoundingBoxRight), top: f + d * (y - box.actualBoundingBoxAscent), bottom: f + d * (y + box.actualBoundingBoxDescent) });
          write(said, x, y);
        };
        const told = { frames: 0, smallest: 99, chipsLabels: 0, cleanIce: 0, overlaps: [], most: 0 };
        const look = (draw, phase) => {
          words = [];
          pen.setTransform(0.6, 0, 0, 0.6, 0, 0);
          draw();
          told.frames += 1;
          for (const { tall } of words) told.smallest = Math.min(told.smallest, tall);
          // The eight on a tower and the number on a stone may lie under a board that stands over them.
          const labels = phase === 'result' ? words.filter(({ said }) => !/^\d$/.test(said)) : words;
          if (words.some(({ said }) => said.startsWith('CHIPS: '))) told.chipsLabels += 1;
          if (words.some(({ said }) => said === 'CLEAN ICE')) told.cleanIce += 1;
          labels.forEach((one, i) => labels.slice(i + 1).forEach((two) => {
            const [wide, high] = [Math.min(one.right, two.right) - Math.max(one.left, two.left), Math.min(one.bottom, two.bottom) - Math.max(one.top, two.top)];
            if (wide > 1 && high > 1 && told.overlaps.length < 12) told.overlaps.push(`${phase} ${game.match.endNumber}/${game.match.nth}: ${one.said} | ${two.said}`);
          }));
        };
        const frame = () => look(() => drawMatch(pen, game), game.phase);
        const began = performance.now();
        while (game.phase !== 'result' && performance.now() - began < 240000) {
          frame();
          if (game.phase === 'aim') for (let i = 0; i < 12; i += 1) {
            setAim(game, { pull: 0.12 + ((i * 7) % 12) / 14, line: -1.6 + (i % 9) * 0.4 });
            frame();
          }
          if (!pilot.act(game)) passTime(game, 0.15, sweeps && game.clock % 3 > 1, 50);
          told.most = Math.max(told.most, game.match.ice.pieces.length);
          if (told.frames % 200 === 0) await new Promise((done) => setTimeout(done, 0));
        }
        frame();
        dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' }));
        if (between()) look(() => drawBetweenMatches(pen, between()), 'bills');
        return { ...told, ended: Boolean(between()) };
      }, { match, seed, sweeps });
      await tab.close();
      return { match, seed, ...seen, errors };
    };
    const time = async () => {
      const { tab, errors } = await open();
      const seen = await tab.evaluate(async () => {
        const { running } = await import('/game/src/start-the-match.js');
        const { callPlan, letGo, passTime, setAim } = await import('/game/src/turns/you-and-the-rival-take-turns.js');
        const { drawMatch } = await import('/game/src/screen/draw-the-match.js');
        const { layPieces, piecesFrom } = await import('/game/src/stones/loose-chips-bend-the-next-stone.js');
        const { SHEET } = await import('/game/src/sheet/sheet-dimensions.js');
        const game = running();
        const lots = [];
        for (let i = 0; lots.length < 30; i += 1) lots.push(...piecesFrom({ x: -5 + (i % 6), y: -0.4 + (i % 4) * 0.3, speed: 1.6 + i / 40, heading: { x: 1, y: 0 } }, SHEET));
        layPieces(game.match.ice, lots.slice(0, 30));
        callPlan(game, 'SCORE TWO');
        const deadline = performance.now() + 20000;
        while (game.phase !== 'aim' && performance.now() < deadline) await new Promise((done) => setTimeout(done, 50));
        const pieces = game.match.ice.pieces.length;
        setAim(game, { pull: 0.55, line: -0.5 });
        letGo(game, 0);
        // The page itself keeps drawing: these are its own frames, with the brooms down by a held key.
        dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
        const gaps = [];
        let last = performance.now();
        while (game.phase === 'slide' && gaps.length < 900) {
          await new Promise((done) => requestAnimationFrame(done));
          gaps.push(performance.now() - last);
          last = performance.now();
        }
        dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
        gaps.sort((a, b) => a - b);
        const pen = document.getElementById('rink').getContext('2d');
        const from = performance.now();
        for (let i = 0; i < 60; i += 1) drawMatch(pen, game);
        return { pieces, stillThere: game.match.ice.pieces.length, frames: gaps.length, middleMs: gaps[Math.floor(gaps.length / 2)], slow95Ms: gaps[Math.floor(gaps.length * 0.95)], worstMs: gaps.at(-1), drawMs: (performance.now() - from) / 60 };
      });
      await tab.close();
      return { ...seen, errors };
    };
    const smooth = await time();
    const words = await Promise.all([{ match: 8, seed: 31, sweeps: false }, { match: 3, seed: 7, sweeps: false }, { match: 12, seed: 15, sweeps: false }].map(read));
    return { smooth, words };
  } finally {
    await browser.close();
  }
}
