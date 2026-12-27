// The Daily Fortune: three face-down cards. Pick one, and it rises, turns over
// and gives its gift.
import { drawFortune, fortuneRun, fortuneWaiting, todaysCards } from '../economy/fortune.js';
import { cardBack } from '../view/art/cardArt.js';
import { arcanaNumber, arcanaPicture } from '../view/card.js';
import { el, painted } from '../view/dom.js';
import { prefersLessMotion } from '../view/motion.js';
import { rewardChips } from './rewards.js';
import { openSheet } from './sheet.js';

const GIFT_AT = 1300, REST_AT = 2100; // ms after picking, to match css/fortune.css
const LONG_NAME = 14, WIDEST = 212; // CSS pixels

function untilMidnight() {
  const now = new Date(), midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const minutes = Math.floor((midnight - now) / 60000);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function cardNode({ name }, i) {
  const face = el('span', { class: 'fo-face card' }, el('span', { class: 'card-top' }, arcanaNumber(name)), arcanaPicture(name, WIDEST),
    el('b', { class: `card-name${name.length > LONG_NAME ? ' long' : ''}` }, name), el('i', { class: 'fo-shine' }));
  return el('button', { type: 'button', class: `fo-card c${i}`, 'aria-label': `Face-down card ${i + 1}` },
    el('span', { class: 'fo-lift' }, el('span', { class: 'fo-turn' }, el('span', { class: 'fo-back card' }, painted('span', 'card-pic', cardBack('crimson'))), face)));
}

export function openFortune({ profile, sound, haptics }) {
  const time = profile.refresh(), waiting = fortuneWaiting(profile.player, time), run = fortuneRun(profile.player, time);
  const cards = todaysCards(profile.player, time), nodes = cards.map(cardNode);
  const asking = el('span', { class: 'fo-q' }, run > 1 ? `Day ${run} in a row. Which card calls to you?` : 'Choose a card. Let the stars decide your gift.');
  const meaning = el('span', { class: 'fo-meaning' }), gift = el('div', { class: 'fo-result', 'aria-live': 'polite' });
  const spread = el('div', { class: 'fo-spread' }, nodes);
  const root = el('div', { class: 'fortune' }, el('p', { class: 'fo-ask' }, asking, meaning), spread, gift);
  let sheet = null;

  function mark(choice) {
    root.classList.add('chosen', `p${choice}`);
    nodes.forEach((node, i) => {
      node.classList.add(i === choice ? 'picked' : 'passed');
      node.setAttribute('aria-label', i === choice ? cards[i].name : 'Not picked');
      node.disabled = true;
    });
  }

  function pick(choice) {
    if (root.classList.contains('chosen')) return;
    const { given } = profile.update((player, at) => drawFortune(player, choice, at)); // saved before it is shown
    const pace = prefersLessMotion() ? 0 : 1;
    sound.flip();
    haptics.buzz(15);
    mark(choice);
    setTimeout(() => {
      sound.reward();
      haptics.buzz(30);
      nodes[choice].classList.add('gifted');
      root.classList.add('gifted');
      meaning.textContent = cards[choice].meaning;
      gift.append(rewardChips(given), el('p', { class: 'muted small' }, `Day ${run} in a row. Come back tomorrow for a richer reading.`));
      sheet.setActions([{ label: 'Wonderful', primary: true }]);
    }, GIFT_AT * pace);
    setTimeout(() => root.classList.add('done'), REST_AT * pace);
  }

  if (waiting) {
    nodes.forEach((node, i) => node.addEventListener('click', () => pick(i)));
  } else {
    const { drawn } = profile.player.fortune;
    root.classList.add('gifted', 'done', 'still');
    mark(drawn);
    nodes[drawn].classList.add('gifted');
    meaning.textContent = 'The cards have spoken for today.';
    gift.append(el('p', { class: 'big-number' }, untilMidnight()), el('p', { class: 'muted small' }, `until your next reading, day ${run + 1} in a row`));
  }
  sheet = openSheet({ title: 'Daily Fortune', className: 'bare', body: [root], actions: [{ label: waiting ? 'Later' : 'Close' }] });
}
