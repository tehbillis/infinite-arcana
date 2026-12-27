// The Daily Fortune: three face-down cards on a reading cloth. Pick one, and
// it rises, turns over and gives its gift.
import { drawFortune, fortuneRun, fortuneWaiting, todaysCards } from '../economy/fortune.js';
import { uniq } from '../view/art/draw.js';
import { cardBack, cardFace, cardNumber, cloth } from '../view/art/tarot.js';
import { el, painted } from '../view/dom.js';
import { prefersLessMotion } from '../view/motion.js';
import { rewardChips, rewardMark } from './rewards.js';
import { openSheet } from './sheet.js';

const GIFT_AT = 1300, REST_AT = 2100; // ms after picking, to match css/tarot.css
const LONG_NAME = 14;

function untilMidnight() {
  const now = new Date(), midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const minutes = Math.floor((midnight - now) / 60000);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function cardNode({ name, reward }, i) {
  const back = painted('span', 'fo-back', uniq(cardBack())), face = painted('span', 'fo-face', uniq(cardFace(name)));
  face.append(
    el('span', { class: 'fo-num' }, cardNumber(name)),
    el('span', { class: `fo-plate${name.length > LONG_NAME ? ' long' : ''}` }, el('b', { class: 'fo-name' }, name), el('i', { class: 'fo-gift' }, rewardMark(reward))),
    el('i', { class: 'fo-shine' }));
  return el('button', { type: 'button', class: `fo-card c${i}`, 'aria-label': `Face-down card ${i + 1}` },
    el('i', { class: 'fo-glow' }), el('span', { class: 'fo-lift' }, el('span', { class: 'fo-turn' }, back, face)));
}

// The eyes on the backs follow a finger over the cloth.
function watchFinger(root, spread, nodes) {
  root.addEventListener('pointermove', ({ clientX, clientY }) => {
    if (root.classList.contains('chosen')) return;
    spread.classList.add('look');
    for (const node of nodes) {
      const box = node.getBoundingClientRect(), dx = clientX - box.left - box.width / 2, dy = clientY - box.top - box.height / 2, far = Math.hypot(dx, dy) || 1;
      node.style.setProperty('--lx', `${(dx / far) * 4}px`);
      node.style.setProperty('--ly', `${(dy / far) * 1.6}px`);
    }
  });
  root.addEventListener('pointerleave', () => spread.classList.remove('look'));
}

export function openFortune({ profile, sound, haptics }) {
  const time = profile.refresh(), waiting = fortuneWaiting(profile.player, time), run = fortuneRun(profile.player, time);
  const cards = todaysCards(profile.player, time), nodes = cards.map(cardNode);
  const asking = el('span', { class: 'fo-q' }, run > 1 ? `Day ${run} in a row. Which card calls to you?` : 'Choose a card. Let the stars decide your gift.');
  const meaning = el('span', { class: 'fo-meaning' }), gift = el('div', { class: 'fo-result', 'aria-live': 'polite' });
  const spread = el('div', { class: 'fo-spread' }, painted('span', 'fo-decor fo-cloth', uniq(cloth)), nodes);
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
    watchFinger(root, spread, nodes);
  } else {
    const { drawn } = profile.player.fortune;
    root.classList.add('gifted', 'done', 'still');
    mark(drawn);
    nodes[drawn].classList.add('gifted');
    meaning.textContent = 'The cards have spoken for today.';
    gift.append(el('p', { class: 'big-number' }, untilMidnight()), el('p', { class: 'muted small' }, `until your next reading, day ${run + 1} in a row`));
  }
  sheet = openSheet({ title: 'Daily Fortune', body: [root], actions: [{ label: waiting ? 'Later' : 'Close' }] });
}
