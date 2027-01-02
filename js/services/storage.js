// Saved progress, in localStorage. A damaged or missing save never stops the
// game: what can be kept is kept, and the damaged text is set aside.
import { mendClock, repairPlayer } from '../economy/player.js';

const KEY = 'infiniteArcana.save', DAMAGED_KEY = 'infiniteArcana.damaged', ATTEMPTS_KEY = 'infiniteArcana.attempts';
const REPLACED_KEY = 'infiniteArcana.replaced'; // the save a backup code last took the place of
export const VERSION = 15;
const MAX_ATTEMPTS = 1000;
// MIGRATIONS[v] turns a save of version v into version v + 1.
const MIGRATIONS = {
  1: player => ({ ...player, streak: 0, reward: { stars: 0, opened: 0 } }),
  2: player => ({ ...player, race: { racer: null, asked: false, gifted: false, week: null, stars: 0, wins: 0 } }),
  3: player => ({ ...player, settings: { ...player.settings, hints: true } }),
  4: player => ({ ...player, forge: { kept: [], scores: {} } }),
  5: player => ({ ...player, brew: {} }),
  6: player => ({ ...player, themes: { owned: player.theme ? [player.theme] : [], tried: [], trying: null } }), // themes were free: they keep the one they wear
  7: player => ({ ...player, charms: { taken: [] } }),
  8: player => ({ ...player, powerups: { ...player.powerups, moonCharm: 0, wands: 0, quill: 0 } }),
  9: player => ({ ...player, charms: { ...player.charms, lives: { day: null, count: 0 } } }),
  10: player => ({ ...player, lives: Math.min(player.lives, 5) }), // there were ten lives before
  11: player => ({ ...player, familiars: { owned: [], chosen: null } }),
  12: player => ({ ...player, skippedLesson: false, settings: { ...player.settings, lessons: true } }),
  13: quillsToBrooms,
  14: player => ({ ...player, decks: { painted: {}, working: null, waiting: 0, shown: 'witch' } }), // there was one deck before
};

// The Star Quill was taken out of the game. Each one left becomes a Broom.
function quillsToBrooms(player) {
  const { quill = 0, ...powerups } = player.powerups || {}, others = list => (Array.isArray(list) ? list.filter(id => id !== 'quill') : list);
  return { ...player, powerups: { ...powerups, broom: powerups.broom + quill }, gifted: others(player.gifted), lessons: others(player.lessons) };
}

function upgrade(save) {
  let { version, player } = save;
  for (; player && MIGRATIONS[version]; version++) player = MIGRATIONS[version](player);
  return player;
}

const refusal = code => Object.assign(new Error(`This save can't be used: ${code}`), { code });

function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

const countIn = text => parse(text)?.count || 0;

export function openStorage(store, newId) {
  let warned = false;
  // The save as this copy of the game last read or wrote it. Each one says how
  // many came before it, so that two open copies can tell whose is newer.
  let mine = null;
  // Private browsing and full disks refuse storage. The game plays on unsaved.
  const attempt = (work, fallback) => {
    try {
      return work();
    } catch (error) {
      if (!warned) console.warn('Progress cannot be saved on this device.', error);
      warned = true;
      return fallback;
    }
  };
  const read = key => attempt(() => store.getItem(key), null);
  const write = (key, value) => attempt(() => store.setItem(key, value), null);

  return {
    loadPlayer(time) {
      const text = mine = read(KEY);
      const save = text === null ? null : parse(text), saved = save ? upgrade(save) : undefined;
      const player = repairPlayer(saved, newId(), time);
      if (text !== null && JSON.stringify(player) !== JSON.stringify(saved)) write(DAMAGED_KEY, text);
      return mendClock(player, time);
    },
    // Returns whether it was saved.
    savePlayer(player) {
      const text = JSON.stringify({ ...this.pack(player), count: countIn(mine) + 1 });
      write(KEY, text);
      if (read(KEY) !== text) return false;
      mine = text;
      return true;
    },
    // Whether another open copy of the game has saved since this one did.
    isBehind() {
      const text = read(KEY);
      return text !== null && text !== mine && countIn(text) >= countIn(mine);
    },

    // For a backup code (backup.js): the save as an object, and back again.
    // One that can't be used throws, with a `code` of 'damaged' or 'newer'.
    pack: player => ({ version: VERSION, player }),
    unpack(save, time) {
      if (!Number.isInteger(save?.version) || !save.player?.id) throw refusal('damaged');
      if (save.version > VERSION) throw refusal('newer');
      return mendClock(repairPlayer(upgrade(save), newId(), time), time);
    },
    // Save this progress over what is here, which is set aside. Returns
    // whether it was saved.
    replacePlayer(player) {
      const before = read(KEY), saved = this.savePlayer(player);
      if (saved && before !== null) write(REPLACED_KEY, before);
      return saved;
    },

    // Every finished attempt, kept on this device to check the bot against.
    attempts() {
      const list = parse(read(ATTEMPTS_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    },
    recordAttempt(entry) {
      write(ATTEMPTS_KEY, JSON.stringify([...this.attempts(), entry].slice(-MAX_ATTEMPTS)));
    },
  };
}

// Browsers may clear what a site has saved when the device runs low on space,
// unless asked not to. Most decide by themselves; Firefox asks the player.
export async function protectProgress() {
  const { storage } = navigator; // plain http on a home network has none
  if (storage?.persist && !await storage.persisted()) await storage.persist();
}
