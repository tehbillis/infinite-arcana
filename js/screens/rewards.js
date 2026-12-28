// Saying what a reward holds, the same way everywhere.
import { powerup } from '../economy/powerups.js';
import { el } from '../view/dom.js';
import { icon } from '../view/icons.js';

export const price = amount => el('span', { class: 'price' }, icon('stardust'), String(amount));

// Each part of a reward: its icon, how many, and in words.
function parts({ stardust = 0, powerups = {}, lives = 0 }) {
  return [
    { name: 'stardust', count: stardust, text: `${stardust} stardust` },
    ...Object.entries(powerups).map(([id, count]) => ({ name: id, count, text: `${count} ${powerup(id).name}` })),
    { name: 'life', count: lives, text: lives === 1 ? '1 life' : `${lives} lives` },
  ].filter(part => part.count > 0);
}

export const rewardChips = reward => el('div', { class: 'chips' }, parts(reward).map(({ name, text }) => el('span', { class: 'chip' }, icon(name), text)));
// The same with no more than an icon and a number each, where room is short.
export const rewardMarks = reward => el('div', { class: 'chips' }, parts(reward).map(({ name, count, text }) => el('span', { class: 'chip', role: 'img', 'aria-label': text }, icon(name), `+${count}`)));
// Its main part, as an icon and a number: "+2".
export function rewardMark(reward) {
  const [main] = parts(reward);
  return main ? [icon(main.name), `+${main.count}`] : [];
}
