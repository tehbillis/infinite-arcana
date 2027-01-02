// The Tarot Decks: every deck held like a hand of cards, to swipe through. The
// one in the middle is shown above by three of its cards. A complete deck can
// be used, and the game's tarot cards are then drawn in its design. With a card
// waiting for a deck, only those still to be finished are there, to choose from.
import { DECK } from '../economy/deck.js';
import { DECKS, canUseDeck, chooseDeck, incompleteDecks, isComplete, mustChooseDeck, nextCardLevel, paintedIn, useDeck, workingDeck } from '../economy/decks.js';
import { tarotBack, tarotFace } from '../view/card.js';
import { createCarousel } from '../view/carousel.js';
import { hasPictures, keepDeck, pictureOf, useDeckArt, usedDeck } from '../view/deckArt.js';
import { button, el } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { openDeck } from './deck.js';
import { openSheet } from './sheet.js';

const SUN = 19, MOON = 18, WIDE = 112; // the last in CSS pixels
const LEAN = 9.5, LIFT = 34, SEEN = 5; // the hand: degrees from one to the next, pixels the middle one rises, and how many show each side
const SPREAD = 0.62; // how far a finger moves to bring the next one in, in widths of a card

// The finished first, then the one being painted, then the rest.
function inHand(player) {
  const place = ({ id }) => (isComplete(player, id) ? 0 : id === workingDeck(player) ? 1 : 2);
  return DECKS.toSorted((a, b) => place(a) - place(b));
}

function meter(painted) {
  const whole = painted === DECK.length;
  return el('span', { class: `hd-meter${whole ? ' full' : ''}` }, el('i', { style: { width: `${(100 * painted) / DECK.length}%` } }), el('b', {}, whole ? 'Complete' : `${painted} of ${DECK.length}`));
}

// choosing: a deck for the card that waits. onChosen(card) is told what it became.
export function openDecks(app, { choosing = mustChooseDeck(app.profile.player), onChosen = () => openDecks(app) } = {}) {
  const { profile, sound, haptics } = app, decks = choosing ? incompleteDecks(profile.player) : inHand(profile.player);
  const begun = id => id === workingDeck(profile.player) || canUseDeck(profile.player, id);
  const locked = ({ id }) => !choosing && !begun(id);
  const shown = el('div', { class: 'hd-show', 'aria-live': 'polite' });
  const cards = decks.map((deck, i) => el('button', { type: 'button', class: `hd-deck${locked(deck) ? ' locked' : ''}`, 'aria-label': `${deck.name}${locked(deck) ? ', not collected yet' : ''}`, onclick: () => carousel.goTo(i) },
    tarotBack('hd-back', { deck: deck.id }), locked(deck) && el('span', { class: 'hd-lock' }, icon('lock'))));
  const hand = el('div', { class: 'hd-hand' }, cards);
  const stage = el('div', { class: 'hd-stage' }, shown, hand);
  const done = decks.filter(({ id }) => isComplete(profile.player, id)).length;
  const arrow = (by, label) => el('button', { type: 'button', class: `round hd-arrow${by > 0 ? ' next' : ''}`, 'aria-label': label, onclick: () => carousel.by(by) }, icon('back'));
  const back = arrow(-1, 'The deck before'), next = arrow(1, 'The next deck');

  function choose({ id }) {
    const { card } = profile.update(player => chooseDeck(player, id), 'deck');
    sound.reward();
    haptics.buzz(20);
    sheet.close();
    onChosen(card);
  }

  // The art changes first, so that whatever watches the player draws the new one.
  function use({ id }) {
    useDeckArt(id);
    profile.update(player => useDeck(player, id), 'deck');
    keepDeck(id);
    sound.reward();
    show(carousel.middle);
    shown.querySelector('.hd-using')?.focus();
  }

  function waysFor(deck) {
    const { id, name } = deck;
    if (choosing) return [button('Start this deck', () => choose(deck), { class: 'button primary', 'aria-label': `Start ${name}` })];
    if (locked(deck)) return [el('p', { class: 'hd-note' }, icon('lock'), 'Finish the deck you’re painting to unlock another.')];
    return [
      canUseDeck(profile.player, id) && (id === usedDeck() ? el('p', { class: 'hd-using', tabindex: '-1' }, 'In use ✓') : button('Use this deck', () => use(deck), { class: 'button primary', 'aria-label': `Use ${name}` })),
      button('See the cards', () => openDeck(app, id), { class: 'button' }),
    ];
  }

  function show(i) {
    const deck = decks[i], { id, name, sample } = deck, painted = paintedIn(profile.player, id);
    shown.replaceChildren(el('div', { class: `hd-view${locked(deck) ? ' locked' : ''}` },
      el('div', { class: 'hd-trio' }, [SUN, MOON, sample].map(card => tarotFace('hd-card', card, WIDE, { deck: id, plain: true }))),
      el('h3', {}, name),
      locked(deck) || (choosing && !painted) ? null : meter(painted),
      id === workingDeck(profile.player) && el('p', { class: 'hd-note' }, `The Full Moon at level ${nextCardLevel(profile.player)} paints the next card.`),
      el('div', { class: 'hd-ways' }, waysFor(deck))));
    cards.forEach((card, n) => card.setAttribute('aria-current', String(n === i)));
    back.disabled = i === 0;
    next.disabled = i === decks.length - 1;
    // The neighbours' cards, ready for a swipe either way.
    for (const beside of [decks[i - 1], decks[i + 1], decks[i + 2]]) {
      if (beside && hasPictures(beside.id)) [SUN, MOON, beside.sample].forEach(what => { new Image().src = pictureOf(beside.id, what); });
    }
  }

  function place(at) {
    cards.forEach((card, i) => {
      const away = i - at, near = Math.max(0, 1 - Math.abs(away));
      card.style.visibility = Math.abs(away) > SEEN ? 'hidden' : '';
      card.style.zIndex = String(50 - Math.round(Math.abs(away) * 4));
      card.style.transform = `rotate(${(away * LEAN).toFixed(2)}deg) translateY(${(-LIFT * near).toFixed(1)}px)`;
      card.style.setProperty('--near', near.toFixed(3));
    });
  }

  const first = Math.max(0, decks.findIndex(({ id }) => id === (workingDeck(profile.player) || usedDeck())));
  const carousel = createCarousel({
    area: stage, count: decks.length, start: first, place,
    step: () => cards[0].offsetWidth * SPREAD,
    onMiddle(i) {
      show(i);
      haptics.buzz(5);
    },
  });
  show(first);

  const waiting = profile.player.decks.waiting;
  const sheet = openSheet({
    title: choosing ? 'Choose your tarot deck' : 'Tarot Decks', heading: false, className: `hand-of-decks${choosing ? ' choosing' : ''}`,
    body: [
      el('header', { class: 'hd-top' }, el('button', { type: 'button', class: 'round', 'aria-label': 'Back', onclick: () => sheet.close() }, icon('back')),
        el('div', {}, el('h2', {}, choosing ? 'Choose your tarot deck' : 'Tarot Decks'), el('small', {}, choosing ? (waiting > 1 ? `${waiting} cards are waiting to go in it` : 'Your new card goes in it') : `${done} of ${decks.length} complete`))),
      stage, back, next,
    ],
  });
  // On the dialog, as a swipe takes the focus off everything in it.
  sheet.content.closest('dialog').addEventListener('keydown', event => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (by) carousel.by(by);
  });
}
