// Serves this repository on this computer only, for the game and the bare throwing page:
//   node tests/serve-throw-test.mjs   then open http://localhost:8090 (the throwing page is at /tests/throw-test.html)
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const served = ['game', 'tests', 'screenshots'].map((folder) => resolve(root, folder) + sep);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.mjs': 'text/javascript; charset=utf-8' };

createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const file = resolve(root, `.${path === '/' ? '/game/index.html' : path}`);
  try {
    if (!served.some((folder) => file.startsWith(folder))) throw new Error('outside the served folders');
    const body = await readFile(file);
    response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch {
    response.writeHead(404).end('not found');
  }
}).listen(8090, '127.0.0.1', () => console.log('The Mended Eight: http://localhost:8090'));
