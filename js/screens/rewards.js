// Saying what a reward holds, the same way everywhere.
import { powerup } from '../economy/powerups.js';
import { el } from '../view/dom.js';
import { icon } from '../view/icons.js';

const chip = (name, text) => el('span', { class: 'chip' }, icon(name), text);
export const price = amount => el('span', { class: 'price' }, icon('stardust'), String(amount));

export function rewardChips({ stardust = 0, powerups = {}, lives = 0 }) {
  return el('div', { class: 'chips' },
    stardust > 0 && chip('stardust', `${stardust} stardust`),
    ...Object.entries(powerups).filter(([, count]) => count).map(([id, count]) => chip(id, `${count} ${powerup(id).name}`)),
    lives > 0 && chip('life', lives === 1 ? '1 life' : `${lives} lives`));
}
