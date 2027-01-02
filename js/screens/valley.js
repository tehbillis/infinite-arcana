// The valley: Multiplayer as one wide place to swipe through. The player's
// group sits round its fire in the middle, with the week's puzzle duel on one
// side and everyone who plays on the other.
import { duelNews, hidePerson, isHidden, sawDuel } from '../economy/duel.js';
import { gatheredThisWeek } from '../economy/brew.js';
import { thisWeek, untilNextWeek } from '../economy/race.js';
import { readClock } from '../services/clock.js';
import { crown } from '../view/art/glade.js';
import { button, el, painted } from '../view/dom.js';
import { prefersLessMotion } from '../view/motion.js';
import { brewPage, brewPrize } from './brew.js';
import { charmsBox } from './charms.js';
import { circleStart, glade, groupDetails, invite } from './circles.js';
import { compared, duelPlace, rivalList } from './duel.js';
import { boardRows, emblemIcon } from './raceBoard.js';

export const PLACES = ['duel', 'group', 'everyone'];
const NO_BOARD = { top: [], you: { value: 0, rank: null }, racers: 0 };

function timeLeft(ms) {
  const hours = Math.max(1, Math.floor(ms / 3600000)), days = Math.floor(hours / 24);
  if (days) return `${days} ${days === 1 ? 'day' : 'days'}, ${hours % 24} h`;
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}

// The same person may be in a group and on both boards.
function everybody({ circles, stars, weekly, duel }) {
  const all = new Map(), add = (person, more) => all.set(person.id, { ...all.get(person.id), ...person, ...more });
  for (const [what, board] of Object.entries({ stars, weekly })) for (const { value, ...person } of board.top) add(person, { [what]: value });
  for (const { value, ...person } of [duel?.rival, duel?.offer, ...(duel?.friends || [])].filter(Boolean)) add(person, value ? { weekly: value } : {});
  for (const { now, last, ...person } of circles.flatMap(({ members }) => members)) add(person, { ...now, friend: true }); // eslint-disable-line no-unused-vars
  return [...all.values()];
}

// ctx: what race.js shares: { app, show, say, busy, showCard, showCharms, close, setActions }
export function createValley(ctx) {
  const { app, show, say, busy } = ctx, { profile, racing } = app;
  let data = null, place = 'group', chosen = null, sort = 'stars', news = null, turn = 0;

  // The player as the boards would show them, by the game's own count.
  function me() {
    const { player } = profile, { now } = readClock(), { racer } = player.race, { stars, weekly } = thisWeek(player, now);
    const known = data?.circles.flatMap(({ members }) => members).concat(data.stars.top, data.weekly.top).find(({ you }) => you);
    return { id: racer.id, name: racer.name, emblem: racer.emblem, level: player.unlocked, stars, weekly, gathered: gatheredThisWeek(player, now), won: known?.won, you: true };
  }
  const people = () => [...everybody(data).filter(({ you, id }) => !you && !isHidden(profile.player, id)), me()];

  async function read() {
    const circles = await racing.circles(); // first, as it sends this player's own week
    const [stars, weekly, duel] = await Promise.all([racing.everyone('stars'), racing.everyone('weekly'), racing.readDuel(), racing.findCharms()]);
    data = { circles, stars: { ...NO_BOARD, ...stars }, weekly: { ...NO_BOARD, ...weekly }, duel };
  }

  // A change to a group: shows it as it is after.
  const act = (route, body) => busy(async () => {
    if (!data) await read(); // the valley couldn't be reached on the way in
    const had = data.circles.map(({ id }) => id);
    data.circles = await racing.circles(route, body);
    const added = data.circles.find(({ id }) => !had.includes(id));
    if (added) chosen = added.id;
    draw();
  });
  const pick = ({ id }) => busy(async () => {
    data.duel = await racing.pickRival(id);
    place = 'duel';
    draw();
  });

  // ---- One thing at a time, over the valley ----
  const detail = (parts, actions = []) => {
    show(parts);
    ctx.setActions([...actions, { label: 'Back', back: true, stays: true, primary: !actions.length, run: draw }]);
  };
  function open(person) {
    if (person.you) return ctx.showCard();
    const { player } = profile, isRival = data.duel?.rival?.id === person.id && data.duel.rival.picked;
    const hide = () => {
      profile.update(p => hidePerson(p, person.id));
      return busy(async () => {
        data.duel = await racing.readDuel();
        draw();
      });
    };
    detail([...compared(me(), person),
      person.friend && racing.canSendCharms() && button('Send a charm', () => ctx.showCharms(data.circles), { class: 'button' }),
      !isHidden(player, person.id) && data.duel && button(person.friend ? 'Hide their challenges and scores' : 'Hide this player', hide, { class: 'vl-link' }),
    ].filter(Boolean), data.duel ? [{ label: isRival ? 'Your rival' : 'Duel', primary: true, disabled: isRival, stays: true, run: () => pick(person) }] : []);
  }
  const openPot = circle => () => detail(circle ? brewPage(app, circle) : [el('p', {}, 'A group fills its cauldron together: every piece you gather in a level goes in, and there are prizes to share.')]);
  const choose = () => detail(rivalList({ people: people(), duel: data.duel, pick }));

  // ---- The three places ----
  function groupPlace() {
    const { circles } = data, circle = circles.find(({ id }) => id === chosen) || circles[0] || null;
    const mine = me(), others = circle ? everybody({ ...data, circles: [circle] }).filter(({ id }) => circle.members.some(member => member.id === id && !member.you)) : [];
    const start = circleStart({ act, say });
    const asked = () => (circle ? invite(circle, say) : root.querySelector('#groupName').focus());
    return [
      charmsBox(app), brewPrize(app),
      circles.length > 1 && el('div', { class: 'vl-groups' }, circles.map(one => button(one.name, () => { chosen = one.id; draw(); }, { class: 'rc-tab', 'aria-pressed': String(one === circle) }))),
      glade({ circle, people: others, me: mine, open, openPot: openPot(circle), asked }),
      el('p', { class: 'vl-note' }, circle ? `Most new stars by Sunday leads. ${timeLeft(untilNextWeek(readClock().now))} left.` : 'Your fire is lit. Start a group, and your friends’ familiars sit down beside yours.'),
      circle && racing.canSendCharms() && others.length > 0 && button('Send a charm to a friend', () => ctx.showCharms(circles), { class: 'button ch-open' }),
      circle && groupDetails({ circle, people: others, me: mine, open, act, say }),
      circle ? el('details', { class: 'vl-more' }, el('summary', {}, 'Join or start another group'), start) : start,
    ].flat().filter(Boolean);
  }

  function everyonePlace() {
    const board = data[sort], { racer } = profile.player.race, all = people();
    const byId = new Map(all.map(person => [person.id, person])), mine = me();
    let rank = 0;
    const listed = board.top.map((person, i) => {
      if (!i || person.value < board.top[i - 1].value) rank = i + 1; // the same value shares a place
      return { ...(byId.get(person.id) || person), rank, hidden: !person.you && isHidden(profile.player, person.id), ...(person.you && mine) };
    });
    const isListed = listed.some(({ you }) => you), row = { ...mine, rank: board.you.rank }, shown = listed.filter(({ hidden }) => !hidden);
    const podium = shown.length >= 3 && [shown[1], shown[0], shown[2]].map((person, i) => el('button', { type: 'button', class: `vl-step s${[2, 1, 3][i]}`, onclick: () => open(person) },
      i === 1 && painted('span', 'vl-crowned', crown()), emblemIcon(person.emblem, i === 1 ? 88 : 72), el('span', {}, el('b', {}, person.you ? 'You' : person.name), (person[sort] || 0).toLocaleString())));
    const place1 = isListed ? listed.find(({ you }) => you).rank : board.you.rank;
    const by = (what, label) => button(label, () => { sort = what; draw(); }, { class: 'rc-tab', 'aria-pressed': String(sort === what) });
    return [
      podium && el('div', { class: 'vl-podium' }, podium),
      place1 ? el('p', { class: 'vl-note' }, 'You are number ', el('b', {}, String(place1)), ' this week') : !racer.global && el('p', { class: 'vl-note' }, 'You are hidden here. Your card has the switch.'),
      el('div', { class: 'rc-tabs' }, by('stars', 'Stars'), by('weekly', 'Puzzle')),
      shown.length ? boardRows(shown, sort, open) : el('p', {}, sort === 'stars' ? 'No stars yet this week. The first ones could be yours.' : 'Nobody has played this week’s puzzle yet. Yours could be the first score.'),
      !isListed && board.you.rank && boardRows([row], sort, open),
      el('p', { class: 'muted small vl-note' }, `${board.racers} ${board.racers === 1 ? 'person is' : 'people are'} playing this week.`),
    ].filter(Boolean);
  }

  // ---- The whole of it ----
  const root = el('div', { class: 'valley', tabindex: 0, role: 'group', 'aria-label': 'The valley: your duel, your group and everyone' });
  const ways = el('div', { class: 'vl-ways' });
  const at = () => Math.round(root.scrollLeft / (root.clientWidth || 1));
  const walk = (i, behavior = prefersLessMotion() ? 'auto' : 'smooth') => root.scrollTo({ left: i * root.clientWidth, behavior });
  function mark() {
    if (!root.isConnected || !root.clientWidth) return;
    place = PLACES[at()];
    [...ways.children].forEach((way, i) => way.setAttribute('aria-pressed', String(i === at())));
  }
  root.addEventListener('scroll', mark);
  root.addEventListener('keydown', event => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by || event.target !== root) return;
    event.preventDefault();
    walk(at() + by);
  });

  function draw() {
    const circle = data?.circles.find(({ id }) => id === chosen) || data?.circles[0], showing = place;
    const scrolled = [...root.children].map(node => node.scrollTop);
    const parts = data ? [
      duelPlace({ player: profile.player, me: me(), duel: data.duel, news, people: people(), pick, choose, open, play() {
        ctx.close();
        app.playWeekly();
      } }), groupPlace(), everyonePlace(),
    ] : [[], [el('p', { class: 'muted' }, 'Reading the stars…')], []];
    ways.replaceChildren(...['Duel', circle?.name || 'Your group', 'Everyone'].map((name, i) => button(name, () => walk(i), { class: 'vl-way' })));
    root.replaceChildren(...parts.map((nodes, i) => el('section', { class: `vl-place vl-${PLACES[i]}` }, nodes)));
    show([ways, root], true);
    ctx.setActions([{ label: 'My card', stays: true, run: ctx.showCard }, { label: 'Close' }]);
    [...root.children].forEach((node, i) => { node.scrollTop = scrolled[i] || 0; });
    walk(PLACES.indexOf(showing), 'instant');
    place = showing;
    mark();
  }

  return {
    draw: () => draw(),
    // where: one of PLACES. welcome: what to say or give on the way in. groupId: the group to show.
    async open(where = place, welcome = null, groupId = chosen) {
      const mine = turn += 1;
      place = where;
      chosen = groupId;
      draw();
      if (welcome) root.children[1].prepend(welcome);
      try {
        await read();
      } catch (error) {
        if (mine !== turn) return;
        if (error.code === 'unknown_racer') return ctx.showCard(error);
        root.children[1].replaceChildren();
        ctx.failed(error);
        return;
      }
      if (mine !== turn || !root.isConnected) return;
      const { now } = readClock();
      news = duelNews(profile.player, data.duel, now);
      profile.update((player, time) => sawDuel(player, data.duel, time));
      draw();
      if (welcome) root.children[1].prepend(welcome);
    },
  };
}
