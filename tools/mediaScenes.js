/* global document, window -- used inside the page */
// Who and what is in the README's still pictures: a player some way in, the
// people they play with, and how to reach each screen. Everybody is made up,
// and answers come from here, so no real player can end up on a public page.
import { FIRST_DECK, newDecks } from '../js/economy/decks.js';
import { newRace, weekOf } from '../js/economy/race.js';
import { describeTasks, withTodaysTasks } from '../js/economy/tasks.js';
import { toCode } from '../js/levels/forge.js';
import { readClock } from '../js/services/clock.js';
import { aPlayer, endingWith, settled, swipe } from '../tests/browser/harness.js';

// ---- The people ----

const SERVER = 'https://race.test/', YOU = 7;
const PEOPLE = [ // stars and puzzle scores are this week's
  { id: 1, name: 'Nettle', emblem: 'dragon', level: 412, stars: 61, weekly: 21350, won: true },
  { id: 2, name: 'Wren', emblem: 'moonStag', level: 63, stars: 44, weekly: 8200, friend: true },
  { id: 3, name: 'Hazel', emblem: 'hare', level: 59, stars: 38, weekly: 12400, friend: true },
  { id: 4, name: 'Juniper', emblem: 'mothman', level: 208, stars: 35, weekly: 15900 },
  { id: YOU, name: 'Moth', emblem: 'kitsune', level: 57, stars: 27, weekly: 13650, friend: true },
  { id: 5, name: 'Rook', emblem: 'raven', level: 55, stars: 21, weekly: 9800, friend: true },
  { id: 6, name: 'Sorrel', emblem: 'axolotl', level: 131, stars: 18, weekly: 6700 },
  { id: 8, name: 'Bramble', emblem: 'otter', level: 52, stars: 12, weekly: 0, friend: true },
  { id: 9, name: 'Fern', emblem: 'redPanda', level: 76, stars: 9, weekly: 4100 },
];
const GATHERED = { 2: 5200, 3: 6100, [YOU]: 3400, 5: 3900, 8: 1800 };
const person = ({ id, name, emblem, level, won }) => ({ id, name, emblem, level, won, you: id === YOU });
const scored = name => {
  const one = PEOPLE.find(each => each.name === name);
  return { ...person(one), value: one.weekly, friend: !!one.friend };
};
const board = what => {
  const top = PEOPLE.filter(one => one[what]).sort((a, b) => b[what] - a[what]), me = top.findIndex(({ id }) => id === YOU);
  return { top: top.map(one => ({ ...person(one), value: one[what] })), you: { value: top[me][what], rank: me + 1 }, racers: 128 };
};
const REPLIES = {
  send: () => ({}),
  charms: () => ({ charms: [], sent: [] }),
  board: ({ what }) => board(what),
  circles: () => ({ circles: [{
    id: 1, name: 'The Coven', code: 'ABC234', owner: true,
    members: PEOPLE.filter(({ friend }) => friend).map(one => ({ ...person(one), owner: one.id === YOU, now: { stars: one.stars, weekly: one.weekly, gathered: GATHERED[one.id] }, last: {} })),
  }] }),
  duel: () => ({ rival: { ...scored('Hazel'), mutual: true, picked: true }, offer: null, challengers: [scored('Hazel'), scored('Rook')], others: 3, friends: ['Hazel', 'Wren', 'Rook'].map(scored), last: null }),
};

// For openGame's `prepare`: Multiplayer with these people in it.
export async function withNeighbours(page) {
  await page.addInitScript(url => { window.ARCANA_SERVER = url; }, SERVER);
  await page.route(`${SERVER}**`, route => {
    const request = route.request(), what = new URL(request.url()).searchParams.get('r');
    return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { ok: true, ...REPLIES[what]?.(JSON.parse(request.postData())) } });
  });
}

// ---- The player ----

const POWERUPS = ['athame', 'broom', 'cauldron', 'moonCharm', 'wands'];
const KIT = { gifted: POWERUPS, powerups: { athame: 3, broom: 2, cauldron: 1, moonCharm: 2, wands: 1 }, familiars: { owned: ['kitsune', 'hare', 'otter', 'mothman'], chosen: 'kitsune' } };
const wonUpTo = last => Object.fromEntries(Array.from({ length: last }, (_, i) => [i + 1, { stars: i % 5 === 3 ? 2 : 3, score: 4000 }]));

// Level 57, half way through the day's Moon Tasks, and in the week's contests.
export function busyDay(unlocked = 57, over = {}) {
  const { stars, weekly, name, emblem } = PEOPLE.find(({ id }) => id === YOU), week = weekOf(readClock().now);
  const player = withTodaysTasks(aPlayer({
    unlocked, levels: wonUpTo(unlocked - 1), stardust: 340, lives: 4, streak: 3, reward: { stars: 9, opened: 1 }, ...KIT,
    race: { ...newRace(), racer: { id: YOU, key: 'a'.repeat(48), name, emblem, global: true }, asked: true, gifted: true, week, stars, wins: 9, weekly },
    brew: { [week]: { gathered: GATHERED[YOU], taken: 2 } }, ...over,
  }), readClock());
  const goals = describeTasks(player).map(({ goal }) => goal);
  player.tasks.list.forEach((task, i) => Object.assign(task, [{ progress: Math.ceil(goals[0] * 0.6) }, { progress: goals[1] }, { progress: goals[2], claimed: true }][i]));
  return player;
}

// Much further on, with two decks finished and a third begun.
const collector = shown => busyDay(533, { decks: { ...newDecks(), painted: { marigold: 22, stars: 9 }, working: 'stars', shown } });

const FORGED = toCode({ difficulty: 2, way: 'mirrors', goal: 'ghosts', colours: 5, blockers: ['lantern', 'pot'], board: 77, aim: 5 });

// ---- The screens ----

const won = () => endingWith(28, 'won');
const openValley = async (page, place) => {
  await page.click('.rv-rank');
  await page.click(`.vl-way:has-text("${place}")`);
  await page.waitForTimeout(900);
};
export const LATER = 1501; // a later level's card, with three goals

// name: [the player, how to get there, and the size if it isn't a phone's]
export const SCREENS = {
  home: [() => busyDay(), async () => {}, { width: 430, height: 1040 }], // all of it, down to the shelf
  card: [() => busyDay(), page => page.click('#playNext')],
  later: [() => busyDay(LATER, { streak: 0 }), page => page.click('#playNext')],
  map: [() => busyDay(), page => page.click('.sh-map')],
  shop: [() => busyDay(), page => page.click('.sh-shop')],
  familiars: [() => busyDay(), async page => {
    await page.click('.sh-shop');
    await page.click('[data-sign=familiars]');
  }],
  decks: [() => collector(FIRST_DECK), page => page.click('.sh-decks')],
  fortune: [() => collector('marigold'), async page => {
    await page.click('.sh-fortune');
    await page.waitForTimeout(1200);
    await page.click('.fo-card >> nth=1');
    await page.waitForTimeout(1500);
  }],
  forge: [() => busyDay(140), async page => {
    await page.click('.sh-forge');
    await page.fill('#forgeCode', FORGED);
    await page.waitForFunction(() => /win$|wins$/.test(document.querySelector('#forgeVerdict')?.textContent), null, { timeout: 60000 });
    await page.evaluate(() => { document.querySelector('.forge .sheet-body').scrollTop = 0; });
  }],
  duel: [() => busyDay(), page => openValley(page, 'Duel')],
  group: [() => busyDay(), page => openValley(page, 'The Coven')],
  everyone: [() => busyDay(), page => openValley(page, 'Everyone')],
  victory: [() => ({ ...busyDay(), unlocked: 29, current: won().current }), async page => {
    const game = won();
    await settled(page, game.state.moves);
    await swipe(page, game.state, game.last);
    await page.waitForSelector('dialog.win', { timeout: 15000 });
    await page.waitForTimeout(3500);
  }],
};
