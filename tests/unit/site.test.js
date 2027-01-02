// The folder uploaded to the game's own address (tools/site.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gameFiles } from '../../tools/offline.js';
import { DECKS } from '../../js/economy/decks.js';
import { PICTURES, pictureOf } from '../../js/view/deckArt.js';
import { buildSite } from '../../tools/site.js';

async function folder(t) {
  const made = await mkdtemp(path.join(tmpdir(), 'site-'));
  t.after(() => rm(made, { recursive: true, force: true }));
  return made;
}

test('the site holds every file the game asks for, and nothing else', async t => {
  const out = await buildSite(await folder(t));
  const files = (await readdir(out, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile()).map(entry => path.relative(out, path.join(entry.parentPath, entry.name)));
  const decks = DECKS.slice(1).flatMap(({ id }) => PICTURES.map(what => pictureOf(id, what)));
  const wanted = [...(await gameFiles()).filter(file => file !== './'), ...decks];
  assert.deepEqual(files.sort(), [...wanted, 'index.html', 'sw.js', 'offlineFiles.js', '.htaccess'].sort());
  assert.deepEqual(files.filter(file => /\.php$|^(server|tests|tools)/.test(file)), []);
});

test('the site is only made in an empty folder', async t => {
  const out = await folder(t);
  await writeFile(path.join(out, 'mine.txt'), 'mine');
  await assert.rejects(buildSite(out), /isn't empty/);
});
