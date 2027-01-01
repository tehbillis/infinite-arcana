// The week's two contests: the Star Race, for the most new stars, and the Weekly
// Moon, for the best score on one board. Everyone's week is counted all along,
// so joining part way through loses nothing.
import { RACE } from '../config.js';
import { pay } from './wallet.js';

const DAY = 24 * 60 * 60 * 1000;
const dayOf = now => Math.floor(now / DAY); // 1 January 1970 was a Thursday
const mondayOf = now => dayOf(now) - ((dayOf(now) + 3) % 7);

// The week, as '2026-W53'. It turns over at midnight on Monday, the same
// moment for everybody (UTC). Its Thursday says which year it belongs to.
export function weekOf(now) {
  const thursday = mondayOf(now) + 3;
  const year = new Date(thursday * DAY).getUTCFullYear(); // eslint-disable-line no-restricted-globals -- arithmetic, not the clock
  const week = Math.floor((thursday - Date.UTC(year, 0, 1) / DAY) / 7) + 1; // eslint-disable-line no-restricted-globals -- arithmetic, not the clock
  return `${year}-W${String(week).padStart(2, '0')}`;
}
export const lastWeekOf = now => weekOf(now - 7 * DAY);
export const untilNextWeek = now => (mondayOf(now) + 7) * DAY - now;

export const newRace = () => ({
  racer: null, // once joined: { id, key, name, emblem, global }
  asked: false, // whether the invitation has been shown
  gifted: false, // whether the gift for joining has been given
  week: null, stars: 0, wins: 0, // this week's
  // weekly: and its best score on the Weekly Moon, once there is one
});

const withRace = (player, changes) => ({ ...player, race: { ...player.race, ...changes } });

// Whether to tell someone about Multiplayer who hasn't found it by themselves.
export const raceToSuggest = ({ unlocked, race }) => unlocked >= RACE.introduceAt && !race.asked;
export const thisWeek = ({ race }, now) => (race.week === weekOf(now) ? { stars: race.stars, wins: race.wins, weekly: race.weekly || 0 } : { stars: 0, wins: 0, weekly: 0 });

export function countWin(player, newStars, { now }) {
  const { stars, wins, weekly } = thisWeek(player, now);
  return withRace(player, { week: weekOf(now), stars: stars + newStars, wins: wins + 1, weekly });
}
export function recordWeekly(player, score, { now }) {
  const week = thisWeek(player, now);
  return withRace(player, { ...week, week: weekOf(now), weekly: Math.max(week.weekly, score) });
}

// A place among a group's members by this week's stars. Those who share a number
// share a place. rank is null until the player has a star of their own.
export function standsIn(members, mine) {
  const ahead = members.filter(({ you, now }) => !you && (now?.stars || 0) > mine).length;
  return { rank: mine ? ahead + 1 : null, of: members.length };
}

// The code from a friend's link, until they are in the group.
export const keepInvite = (player, invite) => withRace(player, { invite });

export const raceAsked = player => withRace(player, { asked: true });

// Returns the player and what joining gave them: nothing the second time.
export function joinRace(player, racer) {
  const joined = withRace(player, { racer, asked: true, gifted: true });
  return player.race.gifted ? { player: joined, given: null } : pay(joined, RACE.gift);
}
export const changeRacer = (player, changes) => (player.race.racer ? withRace(player, { racer: { ...player.race.racer, ...changes } }) : player);
export const leaveRace = player => withRace(player, { racer: null });

// The name as the server takes it: letters of any alphabet, digits, spaces and . ' -
export const cleanName = (text, most) => [...String(text).replace(/[^\p{L}\p{M}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, most).join('').trim();
