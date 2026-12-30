// Serves this repository on this computer only, for the game and the bare throwing page:
//   node tests/serve.mjs   then open http://localhost:8090 (the throwing page is at /tests/throw-test.html)
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const GAME_PAGE = '/game/index.html';
const root = resolve(import.meta.dirname, '..');
const served = ['game', 'tests', 'screenshots'].map((folder) => resolve(root, folder) + sep);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };

/** Starts serving, and answers the server once it listens. Port 0 takes any free one. */
export function serveTheGame(port) {
  const server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    // The page finds its scripts beside itself, so it must be opened at its own address.
    if (path === '/') return response.writeHead(302, { location: GAME_PAGE }).end();
    const file = resolve(root, `.${path}`);
    try {
      if (!served.some((folder) => file.startsWith(folder))) throw new Error('outside the served folders');
      const body = await readFile(file);
      response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
    } catch {
      response.writeHead(404).end('not found');
    }
  });
  return new Promise((ready, fail) => server.once('error', fail).listen(port, '127.0.0.1', () => ready(server)));
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  await serveTheGame(8090);
  console.log('The Mended Eight: http://localhost:8090');
}
