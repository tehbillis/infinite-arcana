// Keeps this player's place in the week's contests: sends their week as it grows,
// and fetches the boards. The game never waits for it.
import { RACE } from '../config.js';
import { totalStars } from '../economy/player.js';
import { leaveRace, thisWeek, weekOf } from '../economy/race.js';
import { readClock } from './clock.js';
import { ask, hasServer } from './together.js';

const WEEK = 7 * 24 * 60 * 60 * 1000;

export function createRacing(profile) {
  let sent = '', waiting = null;
  const racer = () => profile.player.race.racer;

  // As the racer. If the server no longer knows them, they are not racing.
  async function asRacer(route, body = {}) {
    const { id, key } = racer();
    try {
      return await ask(route, { id, key, ...body });
    } catch (error) {
      if (error.code === 'unknown_racer' && racer()?.id === id) profile.update(leaveRace);
      throw error;
    }
  }

  async function send() {
    if (!racer() || !hasServer()) return;
    const { player } = profile, { now } = readClock(), { name, emblem, global } = racer();
    const card = {
      period: weekOf(now), scores: thisWeek(player, now), name, emblem, global,
      level: player.unlocked, stars: totalStars(player),
    };
    const text = JSON.stringify([racer().id, card]);
    if (text === sent) return;
    await asRacer('send', card);
    sent = text;
  }

  // What doesn't get through now goes with the next win, or when the race is opened.
  function sendSoon() {
    clearTimeout(waiting);
    waiting = setTimeout(() => send().catch(() => {}), RACE.sendAfter);
  }
  profile.watch(sendSoon);
  addEventListener('online', sendSoon);
  sendSoon();

  return {
    hasServer,
    join: ({ name, emblem, global }) => ask('join', { name, emblem, global }),
    leave: () => asRacer('leave'),
    // what: 'stars' or 'weekly'.
    async everyone(what) {
      await send();
      return asRacer('board', { what, period: weekOf(readClock().now) });
    },
    // action: a route that changes a circle, or none to see them.
    async circles(action = 'circles', body = {}) {
      await send();
      const { now } = readClock();
      return (await asRacer(action, { period: weekOf(now), last: weekOf(now - WEEK), ...body })).circles;
    },
  };
}
