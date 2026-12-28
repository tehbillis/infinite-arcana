import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { FILE, asModule, fingerprint } from '../../tools/release.js';

const branch = process.env.GITHUB_REF_NAME || execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim();

// Only what is released needs it: elsewhere it would be out of date after every change.
test('a release carries its own stamp, so open games can tell it is new', { skip: branch !== 'main' && 'not main' }, async () => {
  assert.equal(await readFile(FILE, 'utf8'), asModule(await fingerprint()), 'run npm run release');
});
