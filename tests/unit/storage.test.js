import test from 'node:test';
import assert from 'node:assert/strict';
import { openStorage } from '../../js/services/storage.js';
import { createProfile } from '../../js/profile.js';
import { drawFortune } from '../../js/economy/fortune.js';
import { newPlayer } from '../../js/economy/player.js';
import { newRace } from '../../js/economy/race.js';

const time = { now: 1e12, today: '2027-01-10' };
function memory(items = {}) {
  return { items, getItem: key => items[key] ?? null, setItem(key, value) { items[key] = value; } };
}
const open = store => openStorage(store, () => 'fresh');

test('progress is there after closing the game', () => {
  const store = memory();
  createProfile(open(store), () => time).update(p => ({ ...p, stardust: 123 }));
  assert.equal(createProfile(open(store), () => time).player.stardust, 123);
});

test('a reward is saved before anything is shown, and cannot be taken twice', () => {
  const store = memory();
  const { given } = createProfile(open(store), () => time).update((p, t) => drawFortune(p, 0, t));
  assert.ok(given);
  assert.throws(() => createProfile(open(store), () => time).update((p, t) => drawFortune(p, 1, t)));
});

test('a damaged save starts afresh and is set aside', () => {
  const store = memory({ 'infiniteArcana.save': '{"version":1,"player":{"stard' });
  assert.equal(open(store).loadPlayer(time).id, 'fresh');
  assert.ok(store.items['infiniteArcana.damaged'].includes('stard'));
});

test('the game plays on where storage is refused', t => {
  const warn = t.mock.method(console, 'warn', () => {});
  const refuse = () => { throw new Error('no storage'); };
  const profile = createProfile(open({ getItem: refuse, setItem: refuse }), () => time);
  profile.update(p => ({ ...p, stardust: 5 }));
  assert.equal(profile.player.stardust, 5);
  assert.equal(warn.mock.callCount(), 1);
});

test('attempts are kept, up to a limit', () => {
  const storage = open(memory());
  for (let i = 0; i < 1005; i++) storage.recordAttempt({ i });
  assert.equal(storage.attempts().length, 1000);
  assert.equal(storage.attempts().at(-1).i, 1004);
});

test('a save from before streaks keeps all its progress', () => {
  const old = { ...newPlayer('mine', time), stardust: 321, unlocked: 40, firstWinDay: '2027-01-09' };
  delete old.streak;
  delete old.reward;
  delete old.race;
  const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 1, player: old }) });
  assert.deepEqual(open(store).loadPlayer(time), { ...old, streak: 0, reward: { stars: 0, opened: 0 }, race: newRace() });
  assert.equal(store.items['infiniteArcana.damaged'], undefined, 'and is not taken for a damaged one');
});

test('a save from before the Star Race keeps all its progress', () => {
  const old = { ...newPlayer('mine', time), stardust: 321, unlocked: 40, streak: 4 };
  delete old.race;
  const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 2, player: old }) });
  assert.deepEqual(open(store).loadPlayer(time), { ...old, race: newRace() });
  assert.equal(store.items['infiniteArcana.damaged'], undefined);
});

test('a save from before move hints had a switch keeps its other settings, and has them on', () => {
  const settings = { sound: false, music: true, haptics: false };
  const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 3, player: { ...newPlayer('old', time), settings } }) });
  assert.deepEqual(open(store).loadPlayer(time).settings, { ...settings, hints: true });
  assert.equal(store.items['infiniteArcana.damaged'], undefined);
});
