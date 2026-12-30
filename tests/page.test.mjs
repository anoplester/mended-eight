// Opens the game at the address the README gives, and follows every script the page asks for.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { serveTheGame } from './serve.mjs';

test('opening "/" gives the game, and every script on the page loads, with all it imports', async () => {
  const server = await serveTheGame(0);
  try {
    const page = await fetch(`http://127.0.0.1:${server.address().port}/`);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /<canvas id="rink"/);
    const waiting = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map(([, src]) => new URL(src, page.url).href);
    assert.ok(waiting.length > 10, 'the page lists its scripts');
    const seen = new Set();
    while (waiting.length > 0) {
      const address = waiting.pop();
      if (seen.has(address)) continue;
      seen.add(address);
      const script = await fetch(address);
      assert.equal(script.status, 200, address);
      assert.match(script.headers.get('content-type'), /javascript/, address);
      for (const [, from] of (await script.text()).matchAll(/^(?:import|export)\s[^;]*?from\s+'([^']+)'/gm)) waiting.push(new URL(from, address).href);
    }
    assert.ok(seen.size > 30, `followed ${seen.size} scripts`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
