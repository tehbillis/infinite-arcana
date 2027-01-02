#!/usr/bin/env node
// Gathers what a player's phone downloads, and nothing else, into a new folder:
//   node tools/site.js <folder>
// The deploy job in .github/workflows/checks.yml uploads that folder to
// https://infinitearcana.williamgreen.dev/.
import { cp, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gameFiles } from './offline.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

export async function buildSite(folder) {
  const out = path.resolve(folder);
  await mkdir(out, { recursive: true });
  if ((await readdir(out)).length) throw new Error(`${out} isn't empty: give a new folder`);
  const files = (await gameFiles()).map(file => (file === './' ? 'index.html' : file));
  for (const file of [...files, 'sw.js', 'offlineFiles.js']) await cp(path.join(ROOT, file), path.join(out, file));
  await cp(path.join(ROOT, 'decks'), path.join(out, 'decks'), { recursive: true });
  await cp(path.join(ROOT, 'server/site/.htaccess'), path.join(out, '.htaccess')); // kept out of the root, which GitHub Pages serves
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error('Usage: node tools/site.js <folder>');
  console.log(`The game is in ${await buildSite(process.argv[2])}`);
}
