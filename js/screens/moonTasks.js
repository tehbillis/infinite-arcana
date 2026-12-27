// Moon Tasks: today's three, each a moon that waxes as it fills.
import { bonusWaiting, claimBonus, claimTask, describeTasks } from '../economy/tasks.js';
import { button, el } from '../view/dom.js';
import { moonIcon } from '../view/moonDial.js';
import { price, rewardChips } from './rewards.js';
import { openSheet } from './sheet.js';

export const taskMoon = ({ progress, goal }) => moonIcon(progress / goal);

export function openMoonTasks({ profile, sound }, onClose) {
  const list = el('div', { class: 'tasks' });

  const claim = change => () => {
    profile.update(change);
    sound.reward();
    show();
  };

  function row(task) {
    const state = task.claimed ? el('span', { class: 'muted' }, 'Claimed')
      : task.done ? button(price(task.pays), claim(player => claimTask(player, task.id)), { class: 'button primary', 'aria-label': `Claim ${task.pays} stardust` })
      : price(task.pays);
    return el('div', { class: 'task' }, taskMoon(task),
      el('div', { class: 'shelf-text' }, el('strong', {}, task.text), el('span', {}, `${task.progress} of ${task.goal}`)), state);
  }

  function show() {
    const { player } = profile;
    const bonus = player.tasks.bonusClaimed ? el('p', { class: 'muted' }, 'All three moons are full. New ones rise at midnight.')
      : bonusWaiting(player) ? button('Open the bonus gift', () => {
        const { given } = profile.update(claimBonus);
        sound.reward();
        show();
        list.append(rewardChips(given));
      }, { class: 'button primary' })
      : el('p', { class: 'muted' }, 'Finish and claim all three for a bonus gift.');
    list.replaceChildren(...describeTasks(player).map(row), bonus);
  }

  profile.refresh();
  show();
  openSheet({ title: 'Moon Tasks', body: [list], actions: [{ label: 'Close' }], onClose });
}
