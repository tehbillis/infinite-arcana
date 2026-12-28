// Saved progress, in localStorage. A damaged or missing save never stops the
// game: what can be kept is kept, and the damaged text is set aside.
import { mendClock, repairPlayer } from '../economy/player.js';

const KEY = 'infiniteArcana.save', DAMAGED_KEY = 'infiniteArcana.damaged', ATTEMPTS_KEY = 'infiniteArcana.attempts';
export const VERSION = 4;
const MAX_ATTEMPTS = 1000;
// MIGRATIONS[v] turns a save of version v into version v + 1.
const MIGRATIONS = {
  1: player => ({ ...player, streak: 0, reward: { stars: 0, opened: 0 } }),
  2: player => ({ ...player, race: { racer: null, asked: false, gifted: false, week: null, stars: 0, wins: 0 } }),
  3: player => ({ ...player, settings: { ...player.settings, hints: true } }),
};

function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function openStorage(store, newId) {
  let warned = false;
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
      const text = read(KEY);
      let save = text === null ? null : parse(text);
      while (save && MIGRATIONS[save.version]) save = { version: save.version + 1, player: MIGRATIONS[save.version](save.player) };
      const saved = save?.player;
      const player = repairPlayer(saved, newId(), time);
      if (text !== null && JSON.stringify(player) !== JSON.stringify(saved)) write(DAMAGED_KEY, text);
      return mendClock(player, time);
    },
    savePlayer(player) { write(KEY, JSON.stringify({ version: VERSION, player })); },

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
