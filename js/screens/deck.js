// The cards of one tarot deck: those painted so far, and the backs of those to
// come. And the row on the victory card for a card just won.
import { DECK, levelOfCard } from '../economy/deck.js';
import { FIRST_DECK, deckNamed, isComplete, nextCardLevel, paintedIn, workingDeck } from '../economy/decks.js';
import { CHAPTER_LENGTH } from '../levels/chapters.js';
import { tarotBack, tarotFace } from '../view/card.js';
import { button, el } from '../view/dom.js';
import { openSheet } from './sheet.js';

const SMALL = 92, LARGE = 250; // CSS pixels across

const smallCard = (i, deck) => tarotFace('dk-card', i, SMALL, { deck, plain: true });

function openCard(i, deck) {
  const { name, meaning } = DECK[i], from = deck === FIRST_DECK ? `Painted by the Full Moon of level ${levelOfCard(i)}` : deckNamed(deck).name;
  openSheet({
    title: name, heading: false, className: 'bare', actions: [{ label: 'Back', primary: true }],
    body: [tarotFace('dk-large', i, LARGE, { deck }), el('p', { class: 'dk-meaning' }, meaning), el('p', { class: 'muted small dk-from' }, from)],
  });
}

export function openDeck({ profile }, id) {
  const { player } = profile, count = paintedIn(player, id), next = nextCardLevel(player);
  openSheet({
    title: deckNamed(id).name,
    className: 'deck',
    body: [
      el('p', {}, isComplete(player, id) ? 'Every card is painted. The whole Major Arcana is yours.' : `${count} of ${DECK.length} painted.${workingDeck(player) === id ? ` The Full Moon at level ${next} paints the next.` : ''}`),
      el('div', { class: 'dk-grid' }, DECK.map(({ name }, i) => {
        if (i < count) return button([smallCard(i, id), el('span', { class: 'dk-label' }, name)], () => openCard(i, id), { class: 'dk-place painted' });
        return el('div', { class: `dk-place${i === count ? ' next' : ''}` }, tarotBack('dk-card', { deck: id }), el('span', { class: 'dk-label' }, `Level ${next + (i - count) * CHAPTER_LENGTH}`));
      })),
    ],
    actions: [{ label: 'Close' }],
  });
}

// On the victory card, when a Full Moon has painted a card.
export const newCard = ({ deck, i }, player) => el('div', { class: 'dk-new v-wait' }, smallCard(i, deck),
  el('span', {}, el('b', {}, DECK[i].name), el('small', {}, `${isComplete(player, deck) ? 'completes' : 'joins'} ${deckNamed(deck).name}, ${i + 1} of ${DECK.length}`)));

// And when it has no deck to go in yet.
export const waitingCard = choose => el('div', { class: 'dk-new dk-choose v-wait' }, el('span', { class: 'dk-pile' }, tarotBack('dk-card', { colour: 'violet' }), tarotBack('dk-card', { colour: 'crimson' })),
  el('span', {}, el('b', {}, 'A new tarot card'), el('small', {}, 'It will start your next deck.')),
  button('Choose your tarot deck', choose, { class: 'button primary' }));
