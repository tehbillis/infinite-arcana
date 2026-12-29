// The Apothecary: a cauldron of Life Elixir, and powerups as recipes on a
// scroll. Buying pours stardust into the pot and brews what was bought.
import { LIVES, PRICES } from '../config.js';
import { isOpen, powerup, shownPowerups } from '../economy/powerups.js';
import { buyLives, buyPowerup } from '../economy/shop.js';
import { canAfford } from '../economy/wallet.js';
import { opensAt } from '../levels/introductions.js';
import { hearth } from '../view/art/cauldron.js';
import { artIcon } from '../view/artIcon.js';
import { button, el, painted } from '../view/dom.js';
import { flyStardust, flyUpAndInto, replay } from '../view/fly.js';
import { icon } from '../view/icons.js';
import { prefersLessMotion } from '../view/motion.js';
import { price } from './rewards.js';
import { openSheet } from './sheet.js';

const POUR = 6; // stars of stardust into the pot
const HEART_GAP = 0.14; // seconds between hearts filling
const FLYER = 44;
const BREWS = { // what the pot turns while it makes each
  athame: ['#8fb4d8', '#f2f7ff'],
  broom: ['#c98a3a', '#ffd98a'],
  cauldron: ['#7a4fd0', '#5fe0a8'],
  moonCharm: ['#3b459c', '#fff0b4'],
  wands: ['#a2385e', '#ffc4dc'],
  quill: ['#7a3fd6', '#ffd75e'],
};

export function openApothecary({ profile, sound }) {
  const purse = el('p', { class: 'purse' }), recipes = el('div', { class: 'cd-scroll' }), refill = el('div', { class: 'cd-price' });
  const pot = painted('div', 'cd-hearth', hearth(profile.player.lives, LIVES.max)), count = el('b', {});
  pot.append(el('span', { class: 'cd-plate' }, 'Life Elixir', count));

  // name: said to a screen reader. verb: on the button.
  function buyButton(name, verb, cost, onclick) {
    const short = cost - profile.player.stardust;
    return button([short > 0 ? price(cost) : verb, el('small', {}, short > 0 ? `${short} short` : price(cost))], onclick,
      { class: `button primary cd-btn${short > 0 ? ' short' : ''}`, disabled: short > 0, 'aria-label': `Buy ${name} for ${cost} stardust` });
  }

  function recipe({ id, name, text, price: cost }) {
    const { player } = profile;
    if (!isOpen(player, id)) {
      return el('div', { class: 'cd-rec faded' }, el('span', { class: 'cd-round' }, '?'),
        el('div', {}, el('p', { class: 'cd-name' }, `Level ${opensAt(id)}`), el('p', { class: 'cd-have' }, 'not yet written')));
    }
    return el('div', { class: 'cd-rec', 'data-recipe': id },
      el('span', { class: 'cd-round' }, artIcon({ tool: id }, 42)),
      el('div', {}, el('p', { class: 'cd-name' }, name), el('p', { class: 'cd-have' }, 'You have ', el('b', {}, String(player.powerups[id])))),
      el('div', { class: 'cd-price' }, buyButton(name, 'Brew', cost, () => brew(id))),
      el('p', { class: 'cd-rdesc' }, text));
  }

  function show() {
    const { player } = profile, full = player.lives >= LIVES.max;
    purse.replaceChildren(icon('stardust'), player.stardust.toLocaleString());
    count.textContent = `${player.lives}/${LIVES.max} lives`;
    pot.querySelectorAll('.life').forEach((life, i) => life.classList.toggle('on', i < player.lives));
    refill.replaceChildren(full ? button('Lives full', null, { class: 'button primary cd-btn', disabled: true, 'aria-label': 'Buy Lives: already full' }) : buyButton('Lives', 'Refill', PRICES.lives, brewLives));
    recipes.replaceChildren(...shownPowerups(player).map(recipe));
  }

  // The purchase is saved before any of it is shown.
  function pour() {
    sound.reward();
    const lands = flyStardust(purse.firstChild, pot.querySelector('.brew'), POUR);
    show();
    return lands;
  }

  function brew(id) {
    profile.update(player => buyPowerup(player, id), id);
    const lands = pour();
    if (prefersLessMotion()) return;
    setTimeout(() => {
      const [deep, light] = BREWS[id];
      pot.style.setProperty('--brew', deep);
      pot.style.setProperty('--brew2', light);
      replay(pot, 'boil');
      const row = recipes.querySelector(`[data-recipe=${id}]`);
      flyUpAndInto(artIcon({ tool: id }, FLYER), 'cd-flyer', FLYER, pot.querySelector('.brew'), row.querySelector('.cd-round')).then(() => {
        const landed = recipes.querySelector(`[data-recipe=${id}]`);
        if (landed) replay(landed, 'got');
        pot.removeAttribute('style');
      });
    }, lands);
  }

  function brewLives() {
    const before = profile.player.lives;
    profile.update(buyLives, 'lives');
    pour();
    pot.querySelectorAll('.life').forEach((life, i) => {
      if (i < before) return;
      life.style.setProperty('--fd', `${(i - before) * HEART_GAP}s`);
      life.classList.add('fill');
    });
    replay(pot, 'boil');
  }

  profile.refresh();
  show();
  const elixir = el('div', { class: 'cd-erow' }, el('p', {}, `Fills all ${LIVES.max} lives at once.`), refill);
  openSheet({ title: 'The Apothecary', body: [el('div', { class: 'cd' }, purse, pot, elixir, recipes)], actions: [{ label: 'Close' }] });
}

// From the board, when a powerup has run out.
export function offerPowerup({ profile, sound }, id, onBought) {
  const { name, text, price: cost } = powerup(id), affordable = canAfford(profile.player, cost), { stardust } = profile.player;
  openSheet({
    title: name,
    body: [
      el('span', { class: 'medallion' }, artIcon({ tool: id }, 56)), el('p', {}, text),
      el('p', { class: 'muted' }, affordable ? `You have ${stardust} stardust.` : `You have ${stardust} stardust. This needs ${cost - stardust} more.`),
    ],
    actions: [
      { label: 'Brew one', note: `${cost} stardust`, primary: true, disabled: !affordable, run() {
        profile.update(player => buyPowerup(player, id), id);
        sound.reward();
        onBought();
      } },
      { label: 'Not now' },
    ],
  });
}
