// Duels on the Weekly Moon: the valley's first place, choosing a rival, and
// anyone set beside the player. A duel is two scores on the week's one board.
import { RACE, WEEKLY } from '../config.js';
import { isHidden, triesLeft } from '../economy/duel.js';
import { readClock } from '../services/clock.js';
import { button, el } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { boardRows, emblemIcon, ranked } from './raceBoard.js';

const count = n => n.toLocaleString();
const plural = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

// How it stands, in words. mine, theirs: 0 for not played.
export function standing(name, mine, theirs) {
  if (!mine) return theirs ? `${name} is waiting. Beat ${count(theirs)}!` : 'Neither of you has played yet. Go first!';
  if (!theirs) return `${name} hasn’t played yet.`;
  const gap = mine - theirs;
  return gap > 0 ? `You are ${count(gap)} ahead!` : gap < 0 ? `${name} is ${count(-gap)} ahead.` : 'You are level!';
}

const side = (name, emblem, value) => el('div', {}, emblemIcon(emblem, 92), el('b', {}, name), value !== undefined && el('strong', {}, value ? count(value) : '–'));
const facing = (me, other, middle, withScores = true) => el('div', { class: 'du-vs' },
  side('You', me.emblem, withScores ? me.weekly : undefined), el('span', { class: 'du-mid' }, middle), side(other.name, other.emblem, withScores ? other.value : undefined));

const tug = (mine, theirs) => el('div', { class: 'du-tug', 'aria-hidden': 'true' }, el('i', { style: { width: `${mine + theirs ? mine / (mine + theirs) * 100 : 50}%` } }));

function triesLine(player) {
  const left = triesLeft(player, readClock().now);
  return el('p', { class: 'du-tries' }, el('span', { 'aria-hidden': 'true' }, Array.from({ length: WEEKLY.tries }, (_, i) => el('i', { class: i < left ? 'on' : '' }))),
    left ? `${plural(left, 'try', 'tries')} left this week` : 'Your tries are used. Play on for fun.');
}

function newsOf({ passed, result }, { pick, me }) {
  const won = result && result.mine > result.value, level = result && result.mine === result.value;
  return [
    result && el('div', { class: 'du-news' }, el('p', {}, el('b', {}, won ? `You beat ${result.name} last week!` : level ? `You and ${result.name} drew last week.` : `${result.name} won last week.`),
      ` ${count(result.mine)} to ${count(result.value)}.${won ? ' A moon shines by your name this week.' : ''}`), button('Rematch', () => pick(result), { class: 'rc-small' })),
    passed.length > 0 && me.weekly > 0 && el('p', { class: 'du-news' }, el('span', {}, el('b', {}, passed.length > 2 ? plural(passed.length, 'person', 'people') : passed.map(({ name }) => name).join(' and ')), ' passed your score!')),
  ];
}

// Friends who picked this player, nearest first. Strangers are only a number.
function chasing({ challengers, others, rival }, { player, me, pick }) {
  const shown = challengers.filter(({ id }) => !isHidden(player, id)).sort((a, b) => Math.abs(a.value - me.weekly) - Math.abs(b.value - me.weekly));
  const named = shown.slice(0, RACE.challengers), more = shown.length - named.length + others;
  if (!named.length && !more) return null;
  return el('section', { class: 'du-chasing' }, el('h3', {}, 'Challenging you'),
    el('ul', { class: 'ch-list' }, named.map(one => el('li', {}, emblemIcon(one.emblem, 36), el('span', {}, el('b', {}, one.name), el('small', {}, one.value ? count(one.value) : 'Not played yet')),
      rival?.id === one.id && rival.picked ? el('small', { class: 'du-both' }, 'Mutual duel') : button('Duel back', () => pick(one), { class: 'rc-small', 'aria-label': `Duel ${one.name} back` })))),
    more > 0 && el('p', { class: 'small' }, `${named.length ? plural(more, 'other') : plural(more, 'person', 'people')} ${more === 1 ? 'is' : 'are'} chasing your score.`));
}

// ctx: { player, me, duel, news, people, play, pick, choose, open }
export function duelPlace(ctx) {
  const { player, me, duel, news, people, play, pick, choose, open } = ctx, rival = duel?.rival;
  const playButton = button(!triesLeft(player, readClock().now) ? 'Play for fun' : me.weekly ? 'Play it again' : 'Play this week’s puzzle', play, { class: 'button primary' });
  const best = ranked(people.filter(({ weekly }) => weekly), 'weekly');
  return [
    ...newsOf(news, ctx),
    el('section', { class: 'du-card' },
      rival ? [facing(me, rival, rival.mutual && rival.picked ? 'mutual duel' : 'versus'), tug(me.weekly, rival.value), el('p', { class: 'du-says', role: 'status' }, standing(rival.name, me.weekly, rival.value))]
      : el('p', { class: 'du-says' }, me.weekly ? `Your best this week is ${count(me.weekly)}.` : 'One board, the same for everybody. Whose score will be best?'),
      playButton, triesLine(player),
      duel?.offer && el('p', { class: 'du-offer' }, el('span', {}, `${duel.offer.name} has played: ${count(duel.offer.value)}`), button('Duel them instead', () => pick(duel.offer), { class: 'rc-small' })),
      duel && button(rival ? 'Choose another rival' : 'Choose a rival', choose, { class: 'vl-link' })),
    duel && chasing(duel, ctx),
    el('h3', { class: 'vl-head' }, 'Best scores this week'),
    best.length ? boardRows(best, 'weekly', open) : el('p', {}, 'Nobody has played this week’s puzzle yet. Yours could be the first score.'),
  ].flat().filter(Boolean);
}

export const rivalList = ({ people, duel, pick }) => {
  const others = ranked(people.filter(({ you }) => !you), 'weekly').map(person => ({ ...person, you: person.id === duel?.rival?.id }));
  return [el('p', {}, 'Friend or stranger: you all get the same board. Picking someone never changes who they are up against.'),
    others.length ? boardRows(others, 'weekly', pick) : el('p', {}, 'Nobody else is here yet. Invite a friend!')];
};

// Someone beside the player, number by number.
export function compared(me, other) {
  const lines = [['Stars this week', 'stars'], ['Weekly puzzle', 'weekly'], other.friend && ['Pieces gathered', 'gathered'], ['Level', 'level']].filter(Boolean);
  const cell = (value, isMore) => el('td', { class: isMore ? 'more' : '' }, value ? count(value) : '–');
  return [facing(me, { ...other, value: other.weekly }, 'and', false),
    el('table', { class: 'du-table' }, el('tbody', {}, lines.map(([label, what]) => el('tr', {}, cell(me[what], me[what] > (other[what] || 0)), el('th', { scope: 'row' }, label), cell(other[what], (other[what] || 0) > me[what]))))),
    other.won && el('p', { class: 'small' }, icon('moon'), ` ${other.name} won last week’s duel.`)];
}
