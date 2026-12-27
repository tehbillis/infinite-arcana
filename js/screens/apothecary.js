// The Apothecary: where stardust is spent.
import { opensAt } from '../levels/introductions.js';
import { LIVES, PRICES } from '../config.js';
import { POWERUPS, isOpen, powerup } from '../economy/powerups.js';
import { buyLives, buyPowerup } from '../economy/shop.js';
import { canAfford } from '../economy/wallet.js';
import { button, el } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { price } from './rewards.js';
import { openSheet } from './sheet.js';

export function openApothecary({ profile, sound }) {
  const purse = el('p', { class: 'purse' }), shelf = el('div', { class: 'shelf' });

  const buy = change => () => {
    profile.update(change);
    sound.reward();
    show();
  };

  function row({ name, iconName, text, cost, onBuy, blocked }) {
    const affordable = canAfford(profile.player, cost);
    return el('div', { class: 'shelf-row' }, icon(iconName),
      el('div', { class: 'shelf-text' }, el('strong', {}, name), el('span', {}, text)),
      blocked ? el('span', { class: 'muted' }, blocked) : button(price(cost), onBuy, { disabled: !affordable, 'aria-label': `Buy ${name} for ${cost} stardust` }));
  }

  function show() {
    const { player } = profile;
    purse.replaceChildren(icon('stardust'), `${player.stardust} stardust`);
    shelf.replaceChildren(
      ...POWERUPS.map(p => row({
        name: `${p.name}${isOpen(player, p.id) ? ` (${player.powerups[p.id]})` : ''}`, iconName: p.id, text: p.text, cost: p.price,
        onBuy: buy(current => buyPowerup(current, p.id)), blocked: !isOpen(player, p.id) && `Level ${opensAt(p.id)}`,
      })),
      row({ name: `Lives (${player.lives})`, iconName: 'life', text: 'Lights every candle again.', cost: PRICES.lives, onBuy: buy(buyLives), blocked: player.lives >= LIVES.max && 'Full' }));
  }

  profile.refresh();
  show();
  openSheet({ title: 'The Apothecary', body: [purse, shelf], actions: [{ label: 'Close' }] });
}

// From the board, when a powerup has run out.
export function offerPowerup({ profile, sound }, id, onBought) {
  const { name, text, price: cost } = powerup(id), affordable = canAfford(profile.player, cost);
  openSheet({
    title: name,
    body: [el('p', {}, text), el('p', { class: 'muted' }, affordable ? `You have ${profile.player.stardust} stardust.` : `You have ${profile.player.stardust} stardust, and it costs ${cost}.`)],
    actions: [
      { label: 'Buy one', note: `${cost} stardust`, primary: true, disabled: !affordable, run() {
        profile.update(player => buyPowerup(player, id));
        sound.reward();
        onBought();
      } },
      { label: 'Not now' },
    ],
  });
}
