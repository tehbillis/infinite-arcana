// The tarot deck: every card painted so far, and the backs of those to come.
import { DECK, countPainted, isPainted, levelOfCard } from '../economy/deck.js';
import { arcanaNumber, arcanaPicture, backPicture } from '../view/card.js';
import { button, el } from '../view/dom.js';
import { openSheet } from './sheet.js';

const SMALL = 92, LARGE = 250; // CSS pixels across
const LONG_NAME = 14;

const smallCard = name => el('span', { class: 'dk-card card' }, arcanaPicture(name, SMALL));

function openCard({ name, meaning }, level) {
  openSheet({
    title: name, heading: false, className: 'bare', actions: [{ label: 'Back', primary: true }],
    body: [el('div', { class: 'dk-large card' }, el('span', { class: 'card-top' }, arcanaNumber(name)), arcanaPicture(name, LARGE), el('b', { class: `card-name${name.length > LONG_NAME ? ' long' : ''}` }, name)),
      el('p', { class: 'dk-meaning' }, meaning), el('p', { class: 'muted small dk-from' }, `Painted by the Full Moon of level ${level}`)],
  });
}

export function openDeck({ profile }) {
  const { player } = profile, count = countPainted(player), next = DECK.findIndex((_, i) => !isPainted(player, i));
  openSheet({
    title: 'Your tarot deck',
    className: 'deck',
    body: [
      el('p', {}, next < 0 ? 'Every card is painted. The whole Major Arcana is yours.' : `${count} of ${DECK.length} painted. The Full Moon at level ${levelOfCard(next)} paints the next.`),
      el('div', { class: 'dk-grid' }, DECK.map((card, i) => {
        const level = levelOfCard(i);
        if (!isPainted(player, i)) return el('div', { class: `dk-place${i === next ? ' next' : ''}` }, el('span', { class: 'dk-card card' }, backPicture('violet')), el('span', { class: 'dk-label' }, `Level ${level}`));
        return button([smallCard(card.name), el('span', { class: 'dk-label' }, card.name)], () => openCard(card, level), { class: 'dk-place painted' });
      })),
    ],
    actions: [{ label: 'Close' }],
  });
}

// On the victory card, the first time a Full Moon is beaten.
export const newCard = ({ name }, player) => el('div', { class: 'dk-new v-wait' }, smallCard(name),
  el('span', {}, el('b', {}, name), el('small', {}, `joins your tarot deck, ${countPainted(player)} of ${DECK.length}`)));
