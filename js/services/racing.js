// Keeps this player's place in the week's contests: sends their week as it grows,
// and fetches the boards. The game never waits for it.
import { BREW, RACE } from '../config.js';
import { hiddenPeople } from '../economy/duel.js';
import { fullest, gatheredThisWeek, prizeWaiting } from '../economy/brew.js';
import { isUnderway } from '../economy/journey.js';
import { totalStars } from '../economy/player.js';
import { lastWeekOf, leaveRace, standsIn, thisWeek, weekOf } from '../economy/race.js';
import { readClock } from './clock.js';
import { ask, hasServer } from './together.js';

// Someone in two of the circles is still one friend.
function friendsIn(circles) {
  const others = circles.flatMap(({ members }) => members).filter(({ you }) => !you);
  return [...new Map(others.map(friend => [friend.id, friend])).values()];
}

// playId(): the number the player's anonymous play data is under, if it is on.
export function createRacing(profile, playId = () => null) {
  let sent = '', waiting = null, going = null; // going: { text, done }, what is on its way now
  let seen = null; // the circles when last looked at: { week, at, all, friends, now, last }, the last two being their fullest cauldrons
  let boardAt = -Infinity, overall = null; // where the player stands among everyone: { rank, of }
  let postAt = -Infinity; // when charms were last asked about, answered or not
  let post = null; // the charms then: { waiting: [{ id, what, name, emblem }], sent: ids sent one today }
  let duelAt = -Infinity, duel = null; // the same, for the week's duel; null from a server without them
  let hasDuels = true, asking = null; // the duel being read now, so that two who want it ask once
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
    if (going?.text !== text) going = { text, done: withEmblem(body => asRacer('send', body), card) };
    const { done } = going;
    try {
      await done;
      sent = text;
    } finally {
      if (going?.done === done) going = null;
    }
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
    seen = { week, at: now, all, friends: friendsIn(all), ...fullest(all) };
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

  async function askDuel(body = {}) {
    duelAt = readClock().now;
    await send();
    const { now } = readClock();
    const nothing = { rival: null, offer: null, challengers: [], others: 0, friends: [], last: null };
    const answer = await asRacer('duel', { period: weekOf(now), last: lastWeekOf(now), skip: hiddenPeople(profile.player), ...body });
    return duel = { ...nothing, ...answer };
  }

  return {
    hasServer,
    circles,
    // Whom this player is up against on the Weekly Moon, and who picked them.
    duel: () => (racer() && duel) || null,
    // Not on the way into a friend's group: they may be the rival.
    async findDuel() {
      if (racer() && hasServer() && !profile.player.race.invite && readClock().now - duelAt >= RACE.lookEvery) await this.readDuel().catch(() => {});
      return this.duel();
    },
    // As it is now, or null from a server without duels.
    readDuel: async () => hasDuels && (asking ||= askDuel().finally(() => { asking = null; })).catch(error => {
      if (error.code !== 'no_route') throw error;
      hasDuels = false;
      return null;
    }),
    pickRival: id => askDuel({ rival: id }),
    totals,
    // Everyone who shares a circle with this player: { name, emblem, level }.
    // Those already known come at once; the promise brings the latest.
    friends: () => (racer() && seen?.friends) || [],
    async findFriends() {
      if (racer() && hasServer() && !seenLately()) await circles().catch(() => {});
      return this.friends();
    },
    // Where the player stands this week by new stars: in their first group if
    // anyone else is in it, or else among everyone. { group, rank, of }, where
    // rank is null before their first star, or null if it isn't known.
    standing() {
      if (!racer()) return null;
      const { now } = readClock(), circle = seen?.week === weekOf(now) && seen.all.find(({ members }) => members.length > 1);
      if (circle) return { group: circle.name, ...standsIn(circle.members, thisWeek(profile.player, now).stars) };
      return overall && { group: null, ...overall };
    },
    async findStanding() {
      if (racer() && hasServer() && !profile.player.race.invite) {
        await this.findFriends();
        if (!this.standing()?.group && readClock().now - boardAt >= RACE.lookEvery) {
          boardAt = readClock().now;
          await this.everyone('stars').catch(() => {});
        }
      }
      return this.standing();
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
    // The name of a group and how many are in it, from its code.
    peek: code => ask('circle_peek', { code }),
    // what: 'stars' or 'weekly'.
    async everyone(what) {
      await send();
      const { now } = readClock(), board = await asRacer('board', { what, period: weekOf(now), last: lastWeekOf(now) });
      if (what === 'stars') overall = { rank: board.you?.rank || null, of: board.racers || 0 };
      return board;
    },
  };
}
