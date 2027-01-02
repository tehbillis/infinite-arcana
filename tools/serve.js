#!/usr/bin/env node
// A small static server for playing the game while building it. ES modules
// don't load from file://.
//   npm start            this computer only
//   npm run start:phone  also phones on the same Wi-Fi
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SERVED = /^(index\.html|manifest\.webmanifest|sw\.js|offlineFiles\.js|(js|css|fonts|icons|decks)\/[\w/.-]+)$/; // the game's own files and nothing else
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json',
};

export function createGameServer() {
  return createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost'); // also resolves any '..'
    const file = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (!SERVED.test(file)) return res.writeHead(404).end('Not found');
    try {
      const body = await readFile(path.join(ROOT, file));
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
    } catch {
      res.writeHead(404).end('Not found');
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const lan = process.argv.includes('--lan'), port = Number(process.env.PORT || 8080);
  createGameServer().listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
    console.log(`Infinite Arcana: http://localhost:${port}`);
    if (!lan) return;
    const addresses = Object.values(networkInterfaces()).flat().filter(a => a.family === 'IPv4' && !a.internal);
    for (const { address } of addresses) console.log(`On your phone:   http://${address}:${port}`);
  });
}
