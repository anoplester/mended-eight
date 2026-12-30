// Listens to the sounds in a real browser, for a Playwright page (node tests/serve.mjs must be running). It
// measures how loud each one is, that nothing opens before the first key, and that M silences it and is remembered.
async (page) => {
  const browser = await page.context().browser().browserType().launch({ headless: true });
  try {
    const tab = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    tab.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    tab.on('pageerror', (error) => errors.push(String(error)));
    await tab.addInitScript(() => {
      window.opened = 0;
      const Real = window.AudioContext;
      window.AudioContext = class extends Real {
        constructor(...given) {
          super(...given);
          window.opened += 1;
        }
      };
    });
    await tab.goto('http://localhost:8090/');
    await tab.waitForTimeout(400);
    const openedBefore = await tab.evaluate(() => window.opened);
    const loudness = await tab.evaluate(async () => {
      const { buildTheSound } = await import('/game/src/sound/granite-brooms-and-crowd-made-in-code.js');
      const { SILENCE, knockLoudness } = await import('/game/src/sound/what-the-roof-sounds-like-now.js');
      const measure = async (now, mute = false) => {
        const context = new OfflineAudioContext(1, 44100, 44100);
        const sound = buildTheSound(context);
        if (mute) sound.setLoudness(0);
        sound.play({ ...SILENCE, ...now });
        const data = (await context.startRendering()).getChannelData(0).slice(mute ? 22050 : 0);
        return { rms: Number(Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length).toFixed(4)), peak: Number(data.reduce((top, x) => Math.max(top, Math.abs(x)), 0).toFixed(3)) };
      };
      return {
        silence: await measure({}),
        slow: await measure({ rumble: 0.2 }),
        fast: await measure({ rumble: 0.9 }),
        scrub: await measure({ scrub: 1, strokes: 6.8 }),
        tap: await measure({ knocks: [knockLoudness(0.3)] }),
        hardHit: await measure({ knocks: [knockLoudness(2.2)] }),
        cheer: await measure({ crowd: 'cheer' }),
        groan: await measure({ crowd: 'groan' }),
        gasp: await measure({ crowd: 'gasp' }),
        muted: await measure({ rumble: 0.9 }, true),
      };
    });
    await tab.keyboard.press('Digit1');
    await tab.waitForTimeout(200);
    const openedAfter = await tab.evaluate(() => window.opened);
    await tab.keyboard.press('KeyM');
    await tab.reload();
    const remembered = await tab.evaluate(() => localStorage.getItem('the-mended-eight.muted'));
    await tab.mouse.click(30, 28);
    const backOn = await tab.evaluate(() => localStorage.getItem('the-mended-eight.muted'));
    const { silence, slow, fast, scrub, tap, hardHit, cheer, groan, gasp, muted } = loudness;
    const wrong = [
      errors.length > 0 && errors.join('; '), openedBefore !== 0 && 'opened before a key', openedAfter !== 1 && 'did not open at the first key', remembered !== 'yes' && 'M not remembered', backOn !== 'no' && 'speaker click did nothing',
      silence.rms > 0.0001 && 'silence is not silent', !(fast.rms > 1.5 * slow.rms) && 'rumble does not follow speed', !(hardHit.peak > 2 * tap.peak) && 'knock does not follow impact', !(scrub.rms > 0.003) && 'no scrubbing',
      ![cheer, groan, gasp].every((each) => each.rms > 0.003) && 'no crowd', muted.rms > 0.001 && 'mute is not silent', Object.values(loudness).some((each) => each.peak > 0.99) && 'too loud',
    ].filter(Boolean);
    if (wrong.length > 0) throw new Error(`${wrong.join(', ')} ${JSON.stringify(loudness)}`);
    return { openedBefore, openedAfter, remembered, backOn, loudness };
  } finally {
    await browser.close();
  }
}
