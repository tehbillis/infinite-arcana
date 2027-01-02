// A player's progress: one plain object. Every function in this folder takes
// one and returns a new one, and is told the time as { now, today }.
import { LIVES, START_GIFT } from '../config.js';
import { newBrew } from './brew.js';
import { newCharms } from './charms.js';
import { earlier } from './days.js';
import { newDecks } from './decks.js';
import { newFamiliars } from './familiars.js';
import { newForge } from './forge.js';
import { POWERUPS } from './powerups.js';
import { newRace } from './race.js';
import { newThemes } from './themes.js';

const none = () => Object.fromEntries(POWERUPS.map(p => [p.id, 0]));

export function newPlayer(id, { now }) {
  return {
    id,
    unlocked: 1, // the highest level open
    levels: {}, // { [n]: { stars, score } }
    attempts: {}, // { [n]: how many have been used up }
    stardust: START_GIFT.stardust,
    powerups: none(),
    gifted: [], // powerups whose first gift has been given
    lessons: [], // ids of the lessons played or skipped (levels/lessons.js)
    lives: LIVES.max,
    lifeClock: now, // when the next life started coming back; it means nothing while lives are full
    fortune: { day: null, run: 0, drawn: null },
    firstWinDay: null,
    tasks: null, // see tasks.js
    current: null, // the level in play, as { n, attempt, actions, bought, rules, tuning, luck }
    settings: { sound: true, music: true, haptics: true, hints: true, lessons: true },
    theme: null, // how the pieces look, once chosen (view/pieceArt.js)
    streak: 0, // new levels won in a row (streak.js)
    reward: { stars: 0, opened: 0 }, // stars in the Astral Reward, and how many have opened (reward.js)
    race: newRace(), // the Star Race (race.js)
    forge: newForge(), // the Moon Forge (forge.js)
    brew: newBrew(), // the Shared Cauldron (brew.js)
    themes: newThemes(), // which looks are theirs (themes.js)
    charms: newCharms(), // sent by friends (charms.js)
    familiars: newFamiliars(), // which are theirs, and the one shown (familiars.js)
    skippedLesson: false, // whether they have ever skipped one (levels/lessons.js)
    decks: newDecks(), // tarot decks after the first, and the one in use (decks.js)
    // Add new fields here, at the end, or a sound save from before them is taken for a damaged one.
  };
}

export const totalStars = ({ levels }) => Object.values(levels).reduce((sum, { stars }) => sum + stars, 0);

const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const isCount = v => Number.isInteger(v) && v >= 0;
const isDay = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v);
const isDayOrNone = v => v === null || isDay(v);

const CHECKS = {
  id: v => typeof v === 'string' && v.length > 0,
  unlocked: v => isCount(v) && v > 0,
  levels: v => isObject(v) && Object.values(v).every(l => isObject(l) && isCount(l.stars) && isCount(l.score)),
  attempts: v => isObject(v) && Object.values(v).every(isCount),
  stardust: isCount,
  powerups: v => isObject(v) && POWERUPS.every(p => isCount(v[p.id])),
  gifted: Array.isArray,
  lessons: Array.isArray,
  lives: v => isCount(v) && v <= LIVES.max,
  lifeClock: Number.isFinite,
  fortune: v => isObject(v) && isDayOrNone(v.day) && isCount(v.run),
  firstWinDay: isDayOrNone,
  tasks: v => v === null || (isObject(v) && isDay(v.day) && Array.isArray(v.list) && v.list.every(t => isObject(t) && isCount(t.tier) && isCount(t.progress))),
  current: v => v === null || (isObject(v) && isCount(v.n) && isCount(v.attempt) && Array.isArray(v.actions) && isCount(v.bought)),
  theme: v => v === null || typeof v === 'string',
  themes: v => isObject(v) && Array.isArray(v.owned) && Array.isArray(v.tried) && (v.trying === null || typeof v.trying === 'string'),
  streak: isCount,
  reward: v => isObject(v) && isCount(v.stars) && isCount(v.opened),
  race: v => isObject(v) && isCount(v.stars) && isCount(v.wins) && isCount(v.weekly ?? 0) && ['asked', 'gifted'].every(k => typeof v[k] === 'boolean')
    && (v.week === null || typeof v.week === 'string') && (v.racer === null || isObject(v.racer) && isCount(v.racer.id) && typeof v.racer.key === 'string' && typeof v.racer.name === 'string'),
  forge: v => isObject(v) && Array.isArray(v.kept) && v.kept.every(code => typeof code === 'string') && isObject(v.scores) && Object.values(v.scores).every(s => isObject(s) && isCount(s.stars) && isCount(s.score)),
  charms: v => isObject(v) && Array.isArray(v.taken) && isObject(v.lives) && isDayOrNone(v.lives.day) && isCount(v.lives.count),
  brew: v => isObject(v) && Object.values(v).every(part => isObject(part) && isCount(part.gathered) && isCount(part.taken)),
  familiars: v => isObject(v) && Array.isArray(v.owned) && (v.chosen === null || v.owned.includes(v.chosen)),
  settings: v => isObject(v) && ['sound', 'music', 'haptics', 'hints', 'lessons'].every(k => typeof v[k] === 'boolean'),
  skippedLesson: v => typeof v === 'boolean',
  decks: v => isObject(v) && isObject(v.painted) && Object.values(v.painted).every(isCount) && isCount(v.waiting) && typeof v.shown === 'string' && (v.working === null || typeof v.working === 'string'),
};

// Keep every part of a save that makes sense and start the rest afresh, so
// one damaged field costs only itself.
export function repairPlayer(saved, id, time) {
  const fresh = newPlayer(id, time);
  if (!isObject(saved)) return fresh;
  return Object.fromEntries(Object.entries(fresh).map(([key, value]) => [key, key in saved && CHECKS[key](saved[key]) ? saved[key] : value]));
}

// If the device's clock has gone back, nothing may wait for a time it has
// already passed: treat anything stamped in the future as stamped now.
export function mendClock(player, { now, today }) {
  const notAfterToday = day => day && earlier(day, today);
  return {
    ...player,
    lifeClock: Math.min(player.lifeClock, now),
    firstWinDay: notAfterToday(player.firstWinDay),
    fortune: { ...player.fortune, day: notAfterToday(player.fortune.day) },
    tasks: player.tasks && { ...player.tasks, day: notAfterToday(player.tasks.day) },
  };
}
