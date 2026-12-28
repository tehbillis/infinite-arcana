// The rows of a race's board, and the emblems people choose.
import { artIcon } from '../view/artIcon.js';
import { el } from '../view/dom.js';
import { icon } from '../view/icons.js';

// As the server lists them.
export const EMBLEMS = {
  crystal: { kind: 'crystal' }, mushroom: { kind: 'mushroom' }, potion: { kind: 'potion' }, moon: { kind: 'moon' },
  prism: { special: 'prism' }, comet: { special: 'cometRow' }, cat: { familiar: 'cat' }, owl: { familiar: 'owl' },
};

export const emblemIcon = (id, size) => artIcon(EMBLEMS[id] || EMBLEMS.crystal, size);

// people: [{ rank, name, emblem, level, value, you, crown }]
// mark: the icon beside each value.
export const boardRows = (people, mark) => el('ol', { class: 'rc-board' }, people.map(({ rank, name, emblem, level, value, you, crown }) =>
  el('li', { class: `rc-row${you ? ' you' : ''}${rank <= 3 && value ? ` top${rank}` : ''}` },
    el('span', { class: 'rc-rank' }, value ? String(rank) : '–'), emblemIcon(emblem, 34),
    el('span', { class: 'rc-who' }, el('b', {}, name), el('small', {}, crown ? 'Won last week' : `Level ${level}`)),
    el('span', { class: 'rc-stars' }, icon(mark), value.toLocaleString()))));
