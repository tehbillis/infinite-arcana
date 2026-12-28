// The Shared Cauldron: everything a circle gathers in a week goes into one
// cauldron, and everyone who helped gets a prize at each mark it reaches.
// A player keeps count of their own part; the server adds up the circle.
import { BREW } from '../config.js';
import { lastWeekOf, weekOf } from './race.js';
import { pay } from './wallet.js';

// { [week]: { gathered, taken: marks whose prizes have been taken } }, for this week and last.
export const newBrew = () => ({});

const partIn = ({ brew }, week) => brew[week] || { gathered: 0, taken: 0 };
export const gatheredThisWeek = (player, now) => partIn(player, weekOf(now)).gathered;

function withPart(player, week, changes, now) {
  const parts = { ...player.brew, [week]: { ...partIn(player, week), ...changes } };
  const kept = [lastWeekOf(now), weekOf(now)].filter(w => parts[w]);
  return { ...player, brew: Object.fromEntries(kept.map(w => [w, parts[w]])) };
}

// The pieces a turn took off the board. A Prism's targets change into something
// else first, so that is where they count.
const gatheredIn = events => events.reduce((sum, event) => {
  if (event.type === 'cleared') return sum + event.cells.filter(({ kind }) => kind).length;
  return event.type === 'transformed' ? sum + event.pieces.filter(({ was }) => was).length : sum;
}, 0);

export function stir(player, events, { now }) {
  const gathered = gatheredIn(events);
  return gathered ? withPart(player, weekOf(now), { gathered: Math.min(BREW.most, gatheredThisWeek(player, now) + gathered) }, now) : player;
}

export const marksReached = total => BREW.marks.filter(({ at }) => total >= at).length;

// How full it is, from 0 to 1. The marks are evenly spaced up its side,
// although each takes more than the one before.
export function fullness(total) {
  const reached = marksReached(total), from = reached ? BREW.marks[reached - 1].at : 0, next = BREW.marks[reached];
  return next ? (reached + (total - from) / (next.at - from)) / BREW.marks.length : 1;
}

// What each week's fullest cauldron holds, of all the circles a player is in.
// A prize comes once a week, however many circles reach its mark.
export function fullest(circles) {
  const total = when => Math.max(0, ...circles.map(({ members }) => totalOf(members, when)));
  return { now: total('now'), last: total('last') };
}
export const totalOf = (members, when) => members.reduce((sum, member) => sum + (member[when].gathered || 0), 0);

// The weeks with prizes to take. totals: { now, last }, from `fullest`.
function waiting(player, totals, now) {
  return [[weekOf(now), totals.now], [lastWeekOf(now), totals.last]].map(([week, total]) => {
    const { gathered, taken } = partIn(player, week), reached = marksReached(total);
    return { week, reached, marks: gathered >= BREW.share ? BREW.marks.slice(taken, reached) : [] };
  }).filter(({ marks }) => marks.length);
}

// All that is waiting as one reward, or null.
export function prizeWaiting(player, totals, { now }) {
  const marks = waiting(player, totals, now).flatMap(week => week.marks);
  if (!marks.length) return null;
  const sum = { stardust: 0, powerups: {}, lives: 0 };
  for (const { prize: { stardust = 0, powerups = {}, lives = 0 } } of marks) {
    sum.stardust += stardust;
    sum.lives += lives;
    for (const [id, count] of Object.entries(powerups)) sum.powerups[id] = (sum.powerups[id] || 0) + count;
  }
  return sum;
}

// Returns the player and what they were given.
export function takePrize(player, totals, time) {
  const prize = prizeWaiting(player, totals, time);
  if (!prize) throw new Error('The cauldron has nothing to give');
  const taken = waiting(player, totals, time.now).reduce((p, { week, reached }) => withPart(p, week, { taken: reached }, time.now), player);
  return pay(taken, prize);
}

// A mark is reached this week, but this player has yet to do their part.
export const partLeft = (player, totals, now) => (marksReached(totals.now) ? Math.max(0, BREW.share - gatheredThisWeek(player, now)) : 0);
