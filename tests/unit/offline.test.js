import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { FILE, asScript, gameFiles } from '../../tools/offline.js';

test('every file of the game is kept for playing offline', async () => {
  assert.equal(await readFile(FILE, 'utf8'), asScript(await gameFiles()), 'run npm run offline');
});

test('every icon the app names is there', async () => {
  const files = await gameFiles(), { icons } = JSON.parse(await readFile(new URL('../../manifest.webmanifest', import.meta.url), 'utf8'));
  for (const { src } of icons) assert.ok(files.includes(src), src);
  for (const purpose of ['any', 'maskable']) assert.ok(icons.some(icon => icon.purpose === purpose && icon.sizes === '512x512'), purpose);
});
