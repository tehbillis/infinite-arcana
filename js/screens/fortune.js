// The Daily Fortune: pick one of three cards.
import { drawFortune, fortuneRun, fortuneWaiting, todaysCards } from '../economy/fortune.js';
import { el } from '../view/dom.js';
import { rewardChips } from './rewards.js';
import { openSheet } from './sheet.js';

export function openFortune({ profile, sound, haptics }) {
  const time = profile.refresh(), run = fortuneRun(profile.player, time);
  const words = el('p', { class: 'fortune-words', 'aria-live': 'polite' });
  const cards = el('div', { class: 'cards' });

  // chosen: the card turned over by the player. The others show what they held.
  function reveal(faces, chosen) {
    cards.replaceChildren(...faces.map(({ name, reward }, i) =>
      el('div', { class: `card face${i === chosen ? ' chosen' : ''}` }, el('strong', {}, name), rewardChips(reward))));
  }

  function pick(choice) {
    const faces = todaysCards(profile.player, time); // before drawing, which can change what fits
    const { given, card } = profile.update((player, at) => drawFortune(player, choice, at));
    sound.reward();
    haptics.buzz(30);
    reveal(faces, choice);
    words.replaceChildren(card.meaning, rewardChips(given));
  }

  if (fortuneWaiting(profile.player, time)) {
    words.textContent = run > 1 ? `Day ${run} in a row. Which card calls to you?` : 'Which card calls to you?';
    cards.replaceChildren(...[0, 1, 2].map(i => el('button', { class: 'card back', type: 'button', 'aria-label': `Card ${i + 1}`, onclick: () => pick(i) }, '☾')));
  } else {
    reveal(todaysCards(profile.player, time), profile.player.fortune.drawn);
    words.textContent = `Your fortune is told for today. Tomorrow is day ${run + 1}.`;
  }
  openSheet({ title: 'Daily Fortune', body: [cards, words], actions: [{ label: 'Close' }] });
}
