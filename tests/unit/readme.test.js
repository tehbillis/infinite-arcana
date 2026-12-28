import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { INTRODUCTIONS } from '../../js/levels/introductions.js';
import { THEMES } from '../../js/view/pieceArt.js';

const ROOT = new URL('../../', import.meta.url), readme = await readFile(new URL('README.md', ROOT), 'utf8');

test('every picture in the README is there', async () => {
  const pictures = new Set([...readme.matchAll(/src="([^"]+)"/g)].map(([, src]) => src));
  assert.ok(pictures.size > 30);
  for (const src of pictures) await access(new URL(src, ROOT));
});

test('the README names every theme, and says when things arrive', () => {
  for (const { name } of THEMES) assert.ok(readme.includes(name.replace('’', '\'')), name);
  const listed = [...readme.matchAll(/^ {2}\| (\d+) \|/gm)].map(([, n]) => Number(n));
  const taughtAtOnce = ['bomb', 'prism']; // in the tutorial
  assert.deepEqual(listed, [1, ...INTRODUCTIONS.filter(({ id }) => !taughtAtOnce.includes(id)).map(({ from }) => from)]);
});
