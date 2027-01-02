import test from 'node:test';
import assert from 'node:assert/strict';
import { VERSION, openStorage } from '../../js/services/storage.js';
import { createProfile } from '../../js/profile.js';
import { newCharms } from '../../js/economy/charms.js';
import { newDecks } from '../../js/economy/decks.js';
import { drawFortune } from '../../js/economy/fortune.js';
import { newFamiliars } from '../../js/economy/familiars.js';
import { newForge } from '../../js/economy/forge.js';
import { newPlayer } from '../../js/economy/player.js';
import { newRace } from '../../js/economy/race.js';
import { newThemes } from '../../js/economy/themes.js';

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
  delete old.forge;
  delete old.brew;
  delete old.themes;
  delete old.charms;
  delete old.familiars;
  delete old.skippedLesson;
  delete old.decks;
  const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 1, player: old }) });
  assert.deepEqual(open(store).loadPlayer(time), { ...old, streak: 0, reward: { stars: 0, opened: 0 }, race: newRace(), forge: newForge(), brew: {}, themes: newThemes(), charms: newCharms(), familiars: newFamiliars(), skippedLesson: false, decks: newDecks() });
  assert.equal(store.items['infiniteArcana.damaged'], undefined, 'and is not taken for a damaged one');
});

test('a save from before the Star Race keeps all its progress', () => {
  const old = { ...newPlayer('mine', time), stardust: 321, unlocked: 40, streak: 4 };
  delete old.race;
  delete old.forge;
  delete old.brew;
  delete old.themes;
  delete old.charms;
  delete old.familiars;
  delete old.skippedLesson;
  delete old.decks;
  const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 2, player: old }) });
  assert.deepEqual(open(store).loadPlayer(time), { ...old, race: newRace(), forge: newForge(), brew: {}, themes: newThemes(), charms: newCharms(), familiars: newFamiliars(), skippedLesson: false, decks: newDecks() });
  assert.equal(store.items['infiniteArcana.damaged'], undefined);
});

test('a save from before move hints had a switch keeps its other settings, and has them on', () => {
  const settings = { sound: false, music: true, haptics: false };
  const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 3, player: { ...newPlayer('old', time), settings } }) });
  assert.deepEqual(open(store).loadPlayer(time).settings, { ...settings, hints: true, lessons: true });
  assert.equal(store.items['infiniteArcana.damaged'], undefined);
});

test('a save from before lessons had a switch has them on, and keeps everything else', () => {
  const old = { ...newPlayer('mine', time), stardust: 321, unlocked: 40, familiars: { owned: ['fennec'], chosen: 'fennec' }, settings: { sound: true, music: false, haptics: true, hints: false } };
  delete old.skippedLesson;
  delete old.decks;
  const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 12, player: old }) });
  assert.deepEqual(open(store).loadPlayer(time), { ...old, settings: { ...old.settings, lessons: true }, skippedLesson: false, decks: newDecks() });
  assert.equal(store.items['infiniteArcana.damaged'], undefined);
});

test('a save from before the Moon Forge keeps all its progress, its race included', () => {
  const old = { ...newPlayer('mine', time), stardust: 321, unlocked: 40, race: { ...newRace(), week: '2026-W53', stars: 5, wins: 2, weekly: 8240 } };
  delete old.forge;
  delete old.brew;
  delete old.themes;
  delete old.charms;
  delete old.familiars;
  delete old.skippedLesson;
  delete old.decks;
  const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 4, player: old }) });
  assert.deepEqual(open(store).loadPlayer(time), { ...old, forge: newForge(), brew: {}, themes: newThemes(), charms: newCharms(), familiars: newFamiliars(), skippedLesson: false, decks: newDecks() });
  assert.equal(store.items['infiniteArcana.damaged'], undefined);
});

test('a save from before the Shared Cauldron keeps all its progress', () => {
  const old = { ...newPlayer('mine', time), stardust: 321, unlocked: 40, forge: { kept: ['ABCDEFGH'], scores: {} } };
  delete old.brew;
  delete old.themes;
  delete old.charms;
  delete old.familiars;
  delete old.skippedLesson;
  delete old.decks;
  const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 5, player: old }) });
  assert.deepEqual(open(store).loadPlayer(time), { ...old, brew: {}, themes: newThemes(), charms: newCharms(), familiars: newFamiliars(), skippedLesson: false, decks: newDecks() });
  assert.equal(store.items['infiniteArcana.damaged'], undefined);
});

test('a save from when themes were free keeps the one it wears', () => {
  const old = { ...newPlayer('mine', time), stardust: 321, theme: 'bakery' };
  delete old.themes;
  delete old.charms;
  delete old.familiars;
  delete old.skippedLesson;
  delete old.decks;
  const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 6, player: old }) });
  assert.deepEqual(open(store).loadPlayer(time), { ...old, themes: { owned: ['bakery'], tried: [], trying: null }, charms: newCharms(), familiars: newFamiliars(), skippedLesson: false, decks: newDecks() });
  assert.equal(store.items['infiniteArcana.damaged'], undefined);
});

test('a save from when there were ten lives keeps no more than five, and nothing else changes', () => {
  for (const [lives, kept] of [[10, 5], [6, 5], [5, 5], [2, 2], [0, 0]]) {
    const old = { ...newPlayer('mine', time), stardust: 321, unlocked: 40, lives };
    const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 10, player: old }) });
    assert.deepEqual(open(store).loadPlayer(time), { ...old, lives: kept });
    assert.equal(store.items['infiniteArcana.damaged'], undefined);
  }
});

test('a save from when there was a Star Quill has a Broom for each one left', () => {
  const now = { ...newPlayer('mine', time), stardust: 321, unlocked: 60, gifted: ['athame', 'broom', 'wands'], lessons: ['match', 'lantern'] };
  const powerups = { athame: 1, broom: 2, cauldron: 0, moonCharm: 4, wands: 1 };
  const old = { ...now, powerups: { ...powerups, quill: 3 }, gifted: [...now.gifted, 'quill'], lessons: [...now.lessons, 'quill'] };
  const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 13, player: old }) });
  assert.deepEqual(open(store).loadPlayer(time), { ...now, powerups: { ...powerups, broom: 5 } });
  assert.equal(store.items['infiniteArcana.damaged'], undefined);
});

test('a save from when there was one tarot deck keeps its progress, and uses that deck', () => {
  const old = { ...newPlayer('mine', time), stardust: 321, unlocked: 300 };
  delete old.decks;
  const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 14, player: old }) });
  assert.deepEqual(open(store).loadPlayer(time), { ...old, decks: newDecks() });
  assert.equal(newDecks().shown, 'witch');
  assert.equal(store.items['infiniteArcana.damaged'], undefined);
});

test('an old save with parts missing still opens, and is set aside', () => {
  for (const player of [undefined, null, {}, { ...newPlayer('mine', time), powerups: null, gifted: 7 }]) {
    const store = memory({ 'infiniteArcana.save': JSON.stringify({ version: 12, player }) });
    assert.deepEqual(open(store).loadPlayer(time).powerups, newPlayer('mine', time).powerups);
    assert.ok(store.items['infiniteArcana.damaged']);
  }
});

// Two copies of the game open at once share one save, as a browser tab and
// the installed app do. Returns a way to open copies, each counting how often
// it has been told that it is behind.
function sharing(store = memory()) {
  let now = time.now;
  const clock = () => ({ ...time, now: now += 1000 });
  return () => {
    const copy = { behind: 0 };
    copy.profile = createProfile(open(store), clock, () => { copy.behind += 1; });
    return copy;
  };
}
const kept = store => JSON.parse(store.items['infiniteArcana.save']).player;

test('a copy left open never saves its old progress over newer progress', () => {
  const store = memory(), openCopy = sharing(store), old = openCopy();
  old.profile.update(p => ({ ...p, unlocked: 12, lives: 3 }));
  const app = openCopy();
  app.profile.update(p => ({ ...p, unlocked: 29 }));
  old.profile.refresh();
  old.profile.update(p => ({ ...p, stardust: 9999 }));
  assert.equal(kept(store).unlocked, 29);
  assert.notEqual(kept(store).stardust, 9999);
  assert.ok(old.behind >= 2, 'and is told each time');
  assert.equal(app.behind, 0);
  assert.equal(openCopy().profile.player.unlocked, 29);
});

test('the copy that saved last carries on saving', () => {
  const store = memory(), openCopy = sharing(store), one = openCopy(), two = openCopy();
  for (let n = 2; n < 6; n++) two.profile.update(p => ({ ...p, unlocked: n }));
  assert.equal(two.behind, 0);
  assert.equal(kept(store).unlocked, 5);
  one.profile.refresh();
  assert.equal(one.behind, 1);
});

test('waiting on the home screen with full lives saves nothing', () => {
  const store = memory(), one = sharing(store)();
  one.profile.update(p => ({ ...p, stardust: 5 }));
  const before = store.items['infiniteArcana.save'];
  for (let i = 0; i < 5; i++) one.profile.refresh();
  assert.equal(store.items['infiniteArcana.save'], before);
});

test('a copy from before saves were counted cannot undo a newer one', () => {
  const store = memory(), app = sharing(store)();
  app.profile.update(p => ({ ...p, unlocked: 29 }));
  store.items['infiniteArcana.save'] = JSON.stringify({ version: VERSION, player: { ...newPlayer('mine', time), unlocked: 12 } });
  app.profile.update(p => ({ ...p, stardust: 7 }));
  assert.equal(app.behind, 0);
  assert.equal(kept(store).unlocked, 29);
});

test('a save that was cleared away is written again', () => {
  const store = memory(), one = sharing(store)();
  one.profile.update(p => ({ ...p, unlocked: 29 }));
  delete store.items['infiniteArcana.save'];
  one.profile.update(p => ({ ...p, stardust: 7 }));
  assert.equal(one.behind, 0);
  assert.equal(kept(store).unlocked, 29);
});
