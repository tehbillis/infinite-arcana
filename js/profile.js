// The one place the player's progress is held. Every change is saved at once.
// The game can be open twice, as a browser tab and the installed app, sharing
// one save. A copy that finds the other has saved since it did never saves
// again: what it holds is old. It calls onBehind, to start again from the save.
import { regrowLives } from './economy/lives.js';
import { mendClock } from './economy/player.js';
import { withTodaysTasks } from './economy/tasks.js';

export function createProfile(storage, readClock, onBehind = () => {}) {
  let player = storage.loadPlayer(readClock());
  const watchers = new Set();

  function save() {
    if (storage.isBehind()) onBehind();
    else storage.savePlayer(player);
  }

  // Bring lives, tasks and the clock up to date.
  function refresh() {
    const time = readClock();
    if (storage.isBehind()) {
      onBehind();
      return time;
    }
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
    // else the caller wants back }. why: what stardust was earned from or spent
    // on, for the play data. Watchers are told of it all.
    update(change, why = '') {
      const time = refresh(), before = player, result = change(player, time);
      player = result.player || result;
      save();
      watchers.forEach(watch => watch(player, { before, result, why }));
      return result;
    },
    // Take on other progress, from a backup code. Nothing is told: the game
    // starts again with it. Returns whether it could be saved.
    replace(other) {
      const saved = storage.replacePlayer(other);
      if (saved) player = other;
      return saved;
    },
    watch(watcher) { // returns how to stop watching
      watchers.add(watcher);
      return () => watchers.delete(watcher);
    },
  };
}
