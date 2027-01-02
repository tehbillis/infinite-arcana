import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { INTRODUCTIONS } from '../../js/levels/introductions.js';
import { LESSONS } from '../../js/levels/lessons.js';
import { THEMES } from '../../js/view/pieceArt.js';

const ROOT = new URL('../../', import.meta.url), readme = await readFile(new URL('README.md', ROOT), 'utf8');

const pictures = new Set([...readme.matchAll(/src="([^"]+)"/g)].map(([, src]) => src));

test('every picture in the README is there, and none is left over', async () => {
  assert.ok(pictures.size > 30);
  for (const src of pictures) assert.ok((await stat(new URL(src, ROOT))).size > 0, src);
  const made = await readdir(new URL('.github/media/', ROOT), { recursive: true });
  assert.deepEqual(made.filter(name => /\.\w+$/.test(name) && !pictures.has(`.github/media/${name}`)), []);
});

test('the README plays the lesson on everything new, but for those about a level’s start and end', () => {
  const unseen = LESSONS.filter(({ id }) => !pictures.has(`.github/media/lessons/${id}.avif`)).map(({ id }) => id);
  assert.deepEqual(unseen, ['spare', 'streak', 'opening']);
});

test('the README names every theme, and says when things arrive', () => {
  for (const { name } of THEMES) assert.ok(readme.includes(name.replace('’', '\'')), name);
  const listed = [...readme.matchAll(/^ {2}\| (\d+) \|/gm)].map(([, n]) => Number(n));
  const taughtAtOnce = ['bomb', 'prism']; // in the tutorial
  assert.deepEqual(listed, [1, ...INTRODUCTIONS.filter(({ id }) => !taughtAtOnce.includes(id)).map(({ from }) => from)]);
});
