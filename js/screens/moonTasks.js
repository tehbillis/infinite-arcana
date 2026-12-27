// Moon Tasks: three tarot cards on a velvet cloth, on the home screen. Each
// card's moon waxes as its task fills. Claimed, the card turns over; with all
// three claimed they gather into The Moon, which gives the bonus.
import { bonusWaiting, claimBonus, claimTask, describeTasks } from '../economy/tasks.js';
import { uniq } from '../view/art/draw.js';
import { cardBack, cardFace, cardNumber, moonFace } from '../view/art/tarot.js';
import { artIcon } from '../view/artIcon.js';
import { el, painted } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { prefersLessMotion } from '../view/motion.js';
import { price, rewardChips } from './rewards.js';

const BONUS_CARD = 'The Moon';
const PLATE = 24;
// The picture on each task's name plate.
const PLATES = {
  crystals: () => artIcon({ kind: 'crystal' }, PLATE), potions: () => artIcon({ kind: 'potion' }, PLATE), moons: () => artIcon({ kind: 'moon' }, PLATE),
  mushrooms: () => artIcon({ kind: 'mushroom' }, PLATE), wins: () => icon('star'), comets: () => artIcon({ special: 'cometRow' }, PLATE), bombs: () => artIcon({ special: 'bomb' }, PLATE),
  chain: () => icon('chain'), seals: () => artIcon({ seal: 1 }, PLATE), familiars: () => artIcon({ familiar: 'cat' }, PLATE), blockers: () => artIcon({ blocker: 'tombstone' }, PLATE),
};

const stateOf = task => (task.claimed ? 'claimed' : task.done ? 'ready' : 'going');
const moonOf = task => uniq(moonFace(task.claimed ? 1 : task.progress / task.goal));

// A small card for the win sheet.
export const taskCard = task => el('div', { class: `mc-mini mc-col ${task.done ? 'ready' : ''}` }, el('div', { class: 'mc-card' }, painted('div', 'mc-front', moonOf(task))));

export function createMoonCloth({ profile, sound }) {
  const columns = el('div', { class: 'mc-cols' }), note = el('div', { class: 'mc-sub', 'aria-live': 'polite' });
  const cloth = el('section', { class: 'mc-cloth', 'aria-label': 'Moon Tasks' }, el('h2', { class: 'mc-title' }, 'Moon Tasks'), columns, note);
  let day = null, cards = [];

  function build() {
    day = profile.player.tasks.day;
    cloth.classList.remove('blessed');
    cards = describeTasks(profile.player).map(task => {
      const front = el('div', { class: 'mc-front' }), end = el('div', { class: 'mc-end' }), count = el('span', { class: 'mc-num' });
      const root = el('div', { class: 'mc-col' },
        el('div', { class: 'mc-card' }, el('div', { class: 'mc-turn' }, front, painted('div', 'mc-back', uniq(cardBack())))),
        el('p', { class: 'mc-words' }, task.text), end);
      return { root, front, end, count, shown: '' };
    });
    columns.replaceChildren(...cards.map(card => card.root));
  }

  // Changes only the cards that differ, so one can turn over while others rest.
  function show() {
    if (day !== profile.player.tasks.day) build();
    describeTasks(profile.player).forEach((task, i) => {
      const card = cards[i], state = stateOf(task), now = `${state} ${task.progress} ${profile.player.theme}`;
      if (card.shown === now) return;
      card.shown = now;
      card.root.className = `mc-col ${state}`;
      card.count.textContent = `${task.progress}/${task.goal}`;
      card.front.replaceChildren(painted('span', 'mc-art', moonOf(task)).firstChild, card.count, el('span', { class: 'mc-plate' }, PLATES[task.id]()));
      card.end.replaceChildren(task.claimed ? el('span', { class: 'mc-done' }, 'Claimed')
        : task.done ? el('button', { type: 'button', class: 'mc-claim', 'aria-label': `Claim ${task.pays} stardust for: ${task.text}`, onclick: () => claim(task) }, 'Claim', price(task.pays))
        : price(task.pays));
    });
    if (cloth.classList.contains('blessed')) return;
    note.textContent = profile.player.tasks.bonusClaimed ? 'All three moons are full. New ones rise at midnight.' : 'Finish all three for a bonus gift.';
    if (bonusWaiting(profile.player)) bless();
  }

  function claim({ id }) {
    profile.update(player => claimTask(player, id));
    sound.reward();
    show();
  }

  // The gift is saved at once; the cards then gather and turn up as The Moon.
  function bless() {
    cloth.classList.add('blessed');
    const { given } = profile.update(claimBonus), pace = prefersLessMotion() ? 0 : 1, middle = cards[1];
    setTimeout(() => {
      middle.front.replaceChildren(painted('span', 'mc-art', uniq(cardFace(BONUS_CARD))).firstChild, el('span', { class: 'mc-name-num' }, cardNumber(BONUS_CARD)), el('span', { class: 'mc-name' }, BONUS_CARD));
      middle.root.classList.add('up');
      sound.fullMoon();
    }, 1500 * pace);
    setTimeout(() => {
      note.className = 'mc-gift';
      note.replaceChildren('Every Moon Task is done. The moon smiles on you:', rewardChips(given));
    }, 2200 * pace);
  }

  return { root: cloth, show };
}
