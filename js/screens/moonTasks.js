// Moon Tasks: three tarot cards on the home screen, each picturing what its task
// asks for, over a bar that fills. Claimed, the card turns over; with all three
// claimed they gather into The Moon, which gives the bonus. Each tarot deck has
// its own cards for them.
import { bonusWaiting, claimBonus, claimTask, describeTasks } from '../economy/tasks.js';
import { goldStar } from '../view/art/cardArt.js';
import { artIcon } from '../view/artIcon.js';
import { fillCard, moonCard, roomPicture, tarotBack } from '../view/card.js';
import { usedDeck } from '../view/deckArt.js';
import { el, painted } from '../view/dom.js';
import { prefersLessMotion } from '../view/motion.js';
import { wornTheme } from '../view/pieceArt.js';
import { price, rewardChips } from './rewards.js';

const WIDE = 110; // CSS pixels
// The room each task's card is painted as, and what stands in it.
const PICTURES = {
  crystals: ['blue', { kind: 'crystal' }], potions: ['green', { kind: 'potion' }], moons: ['indigo', { kind: 'moon' }], mushrooms: ['crimson', { kind: 'mushroom' }],
  wins: ['amber'], comets: ['pink', { special: 'cometRow' }], bombs: ['violet', { special: 'bomb' }], chain: ['teal', { kind: 'moon' }, { kind: 'crystal' }, { kind: 'potion' }],
  seals: ['pink', { seal: 1 }], familiars: ['teal', { familiar: 'cat' }], blockers: ['green', { blocker: 'tombstone' }],
};

const stateOf = task => (task.claimed ? 'claimed' : task.done ? 'ready' : 'going');
const bar = task => el('span', { class: 'mc-bar' }, el('i', { style: { width: `${(100 * task.progress) / task.goal}%` } }), el('b', {}, `${task.progress}/${task.goal}`));

function taskPicture({ id }) {
  const [colour, ...things] = PICTURES[id], root = roomPicture(colour, things, { wide: WIDE, size: things.length > 1 ? 56 : 68 });
  if (!things.length) root.append(painted('span', 'card-piece mc-star', goldStar));
  return root;
}

// What a task asks for, as a small picture for the victory screen.
export const taskIcon = ({ id }, size) => (PICTURES[id][1] ? artIcon(PICTURES[id][1], size) : painted('span', 'star-icon', goldStar));

export function createMoonCloth({ profile, sound }) {
  const columns = el('div', { class: 'mc-cols' }), note = el('div', { class: 'mc-sub', 'aria-live': 'polite' });
  const cloth = el('section', { class: 'mc-cloth', 'aria-label': 'Moon Tasks' }, el('h2', { class: 'mc-title' }, 'Moon Tasks'), columns, note);
  let day = null, deck = null, cards = [];

  function build() {
    day = profile.player.tasks.day;
    deck = usedDeck();
    cloth.classList.remove('blessed');
    cards = describeTasks(profile.player).map(task => {
      const front = el('div', { class: 'mc-front card' }), back = tarotBack('mc-back'), end = el('div', { class: 'mc-end' });
      const root = el('div', { class: 'mc-col' },
        el('div', { class: 'mc-card' }, el('div', { class: 'mc-turn' }, front, back)),
        el('p', { class: 'mc-words' }, task.text), end);
      return { root, front, end, shown: '' };
    });
    columns.replaceChildren(...cards.map(card => card.root));
  }

  // Changes only the cards that differ, so one can turn over while others rest.
  function show() {
    if (day !== profile.player.tasks.day || deck !== usedDeck()) build();
    describeTasks(profile.player).forEach((task, i) => {
      const card = cards[i], state = stateOf(task), now = `${state} ${task.progress} ${wornTheme()}`;
      if (card.shown === now) return;
      card.shown = now;
      card.root.className = `mc-col ${state}`;
      fillCard(card.front, `task-${task.id}`, () => [taskPicture(task)]);
      card.front.append(bar(task));
      card.end.replaceChildren(task.claimed ? el('span', { class: 'mc-done' }, 'Claimed')
        : task.done ? el('button', { type: 'button', class: 'mc-claim', 'aria-label': `Claim ${task.pays} stardust for: ${task.text}`, onclick: () => claim(task) }, 'Claim', price(task.pays))
        : price(task.pays));
    });
    if (cloth.classList.contains('blessed')) return;
    note.textContent = profile.player.tasks.bonusClaimed ? 'All three moons are full. New ones rise at midnight.' : 'Finish all three for a bonus gift.';
    if (bonusWaiting(profile.player)) bless();
  }

  function claim({ id }) {
    profile.update(player => claimTask(player, id), 'tasks');
    sound.reward();
    show();
  }

  // The gift is saved at once; the cards then gather and turn up as The Moon.
  function bless() {
    cloth.classList.add('blessed');
    const { given } = profile.update(claimBonus, 'tasks'), pace = prefersLessMotion() ? 0 : 1, middle = cards[1];
    setTimeout(() => {
      fillCard(middle.front, 'task-bonus', () => moonCard(WIDE));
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
