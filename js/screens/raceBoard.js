// The people on the Multiplayer screens: the emblems they choose, and the rows
// that list them.
import { FAMILIARS } from '../economy/familiars.js';
import { artIcon } from '../view/artIcon.js';
import { el } from '../view/dom.js';
import { icon } from '../view/icons.js';

// As the server lists them. FREE_EMBLEMS are everyone's; the rest are bought.
const FREE = {
  crystal: { kind: 'crystal' }, mushroom: { kind: 'mushroom' }, potion: { kind: 'potion' }, moon: { kind: 'moon' },
  prism: { special: 'prism' }, comet: { special: 'cometRow' }, cat: { familiar: 'cat' }, owl: { familiar: 'owl' },
};
export const FREE_EMBLEMS = Object.keys(FREE);
export const EMBLEMS = { ...FREE, ...Object.fromEntries(FAMILIARS.map(({ id }) => [id, { familiar: id }])) };

export const emblemIcon = (id, size) => artIcon(EMBLEMS[id] || EMBLEMS.crystal, size);
export const MARKS = { stars: 'star', weekly: 'moon' };

// Highest first; the same value shares a place.
export function ranked(people, what) {
  const sorted = [...people].sort((a, b) => (b[what] || 0) - (a[what] || 0));
  return sorted.map(person => ({ ...person, rank: 1 + sorted.filter(other => (other[what] || 0) > (person[what] || 0)).length }));
}

// people: [{ rank, name, emblem, level, you, friend, won, stars, weekly }]
// what: the number shown. open(person): what tapping a row does.
export const boardRows = (people, what, open) => el('ol', { class: 'rc-board' }, people.map(person => {
  const { rank, name, emblem, level, you, friend, won } = person, value = person[what] || 0;
  return el('li', {}, el('button', { type: 'button', class: `rc-row${you ? ' you' : ''}${rank <= 3 && value ? ` top${rank}` : ''}`, onclick: () => open(person) },
    el('span', { class: 'rc-rank' }, value ? String(rank) : '–'), emblemIcon(emblem, 38),
    el('span', { class: 'rc-who' }, el('b', {}, name, won && el('span', { class: 'rc-won', role: 'img', 'aria-label': 'Won last week’s duel', title: 'Won last week’s duel' }, icon('moon'))),
      el('small', { class: friend ? 'friend' : '' }, `${friend ? 'Friend · ' : ''}Level ${level}`)),
    el('span', { class: 'rc-stars' }, value ? icon(MARKS[what]) : null, value ? value.toLocaleString() : '–')));
}));
