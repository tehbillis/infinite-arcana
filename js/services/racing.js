// Keeps this player's place in the week's contests: sends their week as it grows,
// and fetches the boards. The game never waits for it.
import { BREW, RACE } from '../config.js';
import { fullest, gatheredThisWeek, prizeWaiting } from '../economy/brew.js';
import { isUnderway } from '../economy/journey.js';
import { totalStars } from '../economy/player.js';
import { lastWeekOf, leaveRace, thisWeek, weekOf } from '../economy/race.js';
import { readClock } from './clock.js';
import { ask, hasServer } from './together.js';

// Someone in two of the circles is still one friend.
function friendsIn(circles) {
  const others = circles.flatMap(({ members }) => members).filter(({ you }) => !you);
  return [...new Map(others.map(friend => [friend.id, friend])).values()];
}

// playId(): the number the player's anonymous play data is under, if it is on.
export function createRacing(profile, playId = () => null) {
  let sent = '', waiting = null;
  let seen = null; // the circles when last looked at: { week, at, friends, now, last }, the last two being their fullest cauldrons
  let postAt = -Infinity; // when charms were last asked about, answered or not
  let post = null; // the charms then: { waiting: [{ id, what, name, emblem }], sent: ids sent one today }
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

  // A server from before the player's familiar shows a cat in its place, rather than refusing.
  const withEmblem = (post, card) => post(card).catch(error => {
    if (error.code !== 'bad_emblem') throw error;
    return post({ ...card, emblem: 'cat' });
  });

  async function send() {
    if (!racer() || !hasServer()) return;
    const { player } = profile, { now } = readClock(), { name, emblem, global } = racer();
    const card = {
      period: weekOf(now), scores: { ...thisWeek(player, now), gathered: gatheredThisWeek(player, now) }, name, emblem, global,
      level: player.unlocked, stars: totalStars(player), ...(playId() && { anon: playId() }),
    };
    const text = JSON.stringify([racer().id, card]);
    if (text === sent) return;
    await withEmblem(body => asRacer('send', body), card);
    sent = text;
  }

  // What doesn't get through now goes with the next win, or when the race is opened.
  // A level in play is sent when it ends, not with every move.
  function sendSoon() {
    if (isUnderway(profile.player)) return;
    clearTimeout(waiting);
    waiting = setTimeout(() => send().catch(() => {}), RACE.sendAfter);
  }
  profile.watch(sendSoon);
  addEventListener('online', sendSoon);
  sendSoon();

  // action: a route that changes a circle, or none to see them.
  async function circles(action = 'circles', body = {}) {
    await send();
    const { now } = readClock(), week = weekOf(now);
    const { circles: all } = await asRacer(action, { period: week, last: lastWeekOf(now), ...body });
    seen = { week, at: now, friends: friendsIn(all), ...fullest(all) };
    return all;
  }

  // What the fullest cauldrons held, when last looked at.
  function totals() {
    return seen?.week === weekOf(readClock().now) && racer() ? seen : { now: 0, last: 0 };
  }

  const seenLately = () => readClock().now - seen?.at < RACE.lookEvery;

  async function askCharms(route = 'charms', body = {}) {
    postAt = readClock().now;
    const { charms: waiting = [], sent: to = [] } = await asRacer(route, body);
    post = { waiting, sent: to };
  }

  return {
    hasServer,
    circles,
    totals,
    // Everyone who shares a circle with this player: { name, emblem, level }.
    // Those already known come at once; the promise brings the latest.
    friends: () => (racer() && seen?.friends) || [],
    async findFriends() {
      if (racer() && hasServer() && !seenLately()) await circles().catch(() => {});
      return this.friends();
    },
    // Charms between friends. A server from before there were any refuses the
    // question, and then there are none and none can be sent.
    charms: () => (racer() && post) || { waiting: [], sent: [] },
    canSendCharms: () => !!racer() && post !== null,
    async findCharms() {
      if (racer() && hasServer() && readClock().now - postAt >= RACE.lookEvery) await askCharms().catch(() => {});
      return this.charms();
    },
    sendCharm: (friend, what) => askCharms('charm_send', { to: friend.id, what }),
    // If this doesn't get through, the save still knows it has been taken.
    tookCharm: id => askCharms('charm_take', { charm: id }).catch(() => {}),
    // Whether the Shared Cauldron has a prize waiting. It looks again now and
    // then, and only for someone who has gathered enough to have a share.
    async prizeWaits() {
      const { player } = profile;
      const hasShare = Object.values(player.brew).some(({ gathered }) => gathered >= BREW.share);
      if (racer() && hasServer() && hasShare && !seenLately()) await circles().catch(() => {});
      return !!prizeWaiting(profile.player, totals(), readClock());
    },
    join: ({ name, emblem, global }) => withEmblem(card => ask('join', card), { name, emblem, global }),
    leave: () => asRacer('leave'),
    // what: 'stars' or 'weekly'.
    async everyone(what) {
      await send();
      return asRacer('board', { what, period: weekOf(readClock().now) });
    },
  };
}
