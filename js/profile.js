// The one place the player's progress is held. Every change is saved at once.
import { regrowLives } from './economy/lives.js';
import { mendClock } from './economy/player.js';
import { withTodaysTasks } from './economy/tasks.js';

export function createProfile(storage, readClock) {
  let player = storage.loadPlayer(readClock());
  const watchers = new Set();

  // Bring lives, tasks and the clock up to date.
  function refresh() {
    const time = readClock();
    const before = player;
    player = withTodaysTasks(regrowLives(mendClock(player, time), time), time);
    if (JSON.stringify(before) !== JSON.stringify(player)) storage.savePlayer(player);
    return time;
  }

  refresh();
  return {
    get player() { return player; },
    refresh,
    // change(player, time) returns the new player, or { player, ...anything
    // else the caller wants back }.
    update(change) {
      const time = refresh(), result = change(player, time);
      player = result.player || result;
      storage.savePlayer(player);
      watchers.forEach(watch => watch(player));
      return result;
    },
    // Take on other progress, from a backup code. Nothing is told: the game
    // starts again with it. Returns whether it could be saved.
    replace(other) {
      const saved = storage.replacePlayer(other);
      if (saved) player = other;
      return saved;
    },
    watch(watcher) { watchers.add(watcher); },
  };
}
