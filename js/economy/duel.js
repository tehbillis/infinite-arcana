// Duels on the Weekly Moon: the week's tries that count, what is new since the
// player last looked, and the people they would rather not see. The server knows
// who is up against whom; a duel is only two scores on the same board.
import { WEEKLY } from '../config.js';
import { lastWeekOf, thisWeek, weekOf } from './race.js';

const withRace = (player, changes) => ({ ...player, race: { ...player.race, ...changes } });

const triesUsed = ({ race }, now) => (race.tries?.week === weekOf(now) ? race.tries.used : 0);
export const triesLeft = (player, now) => Math.max(0, WEEKLY.tries - triesUsed(player, now));
export const useTry = (player, { now }) => withRace(player, { tries: { week: weekOf(now), used: triesUsed(player, now) + 1 } });

export const isHidden = ({ race }, id) => (race.hidden || []).includes(id);
export const hiddenPeople = ({ race }) => race.hidden || [];
export const hidePerson = (player, id) => (isHidden(player, id) ? player : withRace(player, { hidden: [...hiddenPeople(player), id].slice(-100) }));
export const showEverybody = player => withRace(player, { hidden: [] });

const seenIn = ({ race }, now) => (race.seen?.week === weekOf(now) ? race.seen : { ahead: [], by: [], result: null });
const aheadOf = (mine, { rival, friends }) => (mine ? [...new Map([...friends, ...(rival ? [rival] : [])].map(one => [one.id, one])).values()].filter(({ value }) => value > mine) : []);

// duel: as the server tells it, or null. What the player hasn't seen yet:
// passed: who has gone ahead of them; by: friends who picked them; result: last
// week's duel, once it is over.
export function duelNews(player, duel, now) {
  if (!duel) return { passed: [], by: [], result: null };
  const seen = seenIn(player, now), shown = one => !isHidden(player, one.id);
  return {
    passed: aheadOf(thisWeek(player, now).weekly, duel).filter(({ id }) => !seen.ahead.includes(id)).filter(shown),
    by: duel.challengers.filter(({ id }) => !seen.by.includes(id)).filter(shown),
    result: duel.last && seen.result !== lastWeekOf(now) && shown(duel.last) ? duel.last : null,
  };
}
export const hasNews = ({ passed, by, result }) => passed.length + by.length > 0 || result !== null;

// Whoever is ahead when a score is first set was never passed by, so they are
// noted as seen when it is set, too.
export function sawDuel(player, duel, { now }) {
  if (!duel) return player;
  const seen = seenIn(player, now), more = (was, people) => [...new Set([...was, ...people.map(({ id }) => id)])];
  return withRace(player, { seen: { week: weekOf(now), ahead: more(seen.ahead, aheadOf(thisWeek(player, now).weekly, duel)), by: more(seen.by, duel.challengers), result: lastWeekOf(now) } });
}
