import test from 'node:test';
import assert from 'node:assert/strict';
import { newPlayer, totalStars } from '../../js/economy/player.js';
import { createProfile } from '../../js/profile.js';
import { fromCode, toCode } from '../../js/services/backup.js';
import { VERSION, openStorage } from '../../js/services/storage.js';

const SAVE = 'infiniteArcana.save', REPLACED = 'infiniteArcana.replaced';
const time = { now: 1e12, today: '2027-01-10' };
function memory(items = {}) {
  return { items, getItem: key => items[key] ?? null, setItem(key, value) { items[key] = value; } };
}
const open = (store = memory()) => openStorage(store, () => 'fresh');
const levels = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [i + 1, { stars: 1 + (i % 3), score: 1000 + 37 * i }]));
const racer = { id: 7, key: 'secret', name: 'Zoë ☾', emblem: 'owl', global: true };
const played = { ...newPlayer('mine', time), unlocked: 61, levels, stardust: 4321, streak: 2, race: { ...newPlayer('mine', time).race, racer } };
const codeFor = player => toCode(open().pack(player));

test('a code carries all of a player’s progress to somewhere new', async () => {
  const code = await codeFor(played);
  assert.match(code, /^ARCANA:[A-Za-z0-9+/]+$/, 'nothing a message would reformat');
  assert.deepEqual(open().unpack(await fromCode(code), time), played);
});

test('a code still works after a message has wrapped it over many lines', async () => {
  const code = await codeFor(played);
  assert.deepEqual((await fromCode(`\n ${code.match(/.{1,60}/g).join('\r\n')} \n`)).player, played);
});

test('a code that is not whole is refused', async () => {
  const code = await codeFor(played), middle = code.length >> 1;
  const mistyped = code.slice(0, middle) + (code[middle] === 'A' ? 'B' : 'A') + code.slice(middle + 1);
  for (const bad of ['', 'hello', 'ARCANA:', 'ARCANA:!!!', code.slice(0, -5), code.slice(9), mistyped, `${code}abcd`]) {
    await assert.rejects(fromCode(bad), { code: 'damaged' }, bad.slice(0, 20));
  }
});

test('a code that holds no progress is refused, not taken for an empty game', async () => {
  for (const save of [null, [], {}, { version: VERSION }, { version: VERSION, player: null }, { version: '3', player: played }]) {
    const read = await fromCode(await toCode(save));
    assert.throws(() => open().unpack(read, time), { code: 'damaged' }, JSON.stringify(save).slice(0, 40));
  }
});

test('a code from an older game is brought up to date, and one from a newer game is refused', () => {
  const old = { ...played };
  delete old.race;
  assert.deepEqual(open().unpack({ version: 2, player: old }, time), { ...played, race: newPlayer('mine', time).race });
  assert.throws(() => open().unpack({ version: VERSION + 1, player: played }, time), { code: 'newer' });
});

test('using a code saves at once, and sets aside what was there', () => {
  const store = memory(), profile = createProfile(open(store), () => time);
  profile.update(p => ({ ...p, stardust: 5 }));
  const before = store.items[SAVE];
  assert.equal(profile.replace(played), true);
  assert.equal(profile.player.stardust, 4321);
  assert.equal(createProfile(open(store), () => time).player.unlocked, 61);
  assert.equal(store.items[REPLACED], before);
});

test('where nothing can be saved, a code changes nothing', t => {
  t.mock.method(console, 'warn', () => {});
  const refuse = () => { throw new Error('no storage'); };
  const profile = createProfile(open({ getItem: refuse, setItem: refuse }), () => time);
  assert.equal(profile.replace(played), false);
  assert.equal(profile.player.unlocked, 1);
});

test('stars are added up over every level', () => {
  assert.equal(totalStars(played), 120);
  assert.equal(totalStars(newPlayer('mine', time)), 0);
});
