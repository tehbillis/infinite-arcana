// The Apothecary, a stall in the Market: a cauldron of Life Elixir, and the
// powerups. Buying pours stardust into the pot and brews what was bought.
import { LIVES, PRICES } from '../config.js';
import { isOpen, powerup, shownPowerups } from '../economy/powerups.js';
import { buyLives, buyPowerup } from '../economy/shop.js';
import { canAfford } from '../economy/wallet.js';
import { opensAt } from '../levels/introductions.js';
import { hearth } from '../view/art/cauldron.js';
import { artIcon } from '../view/artIcon.js';
import { button, el, painted } from '../view/dom.js';
import { flyStardust, flyUpAndInto, replay } from '../view/fly.js';
import { prefersLessMotion } from '../view/motion.js';
import { openSheet } from './sheet.js';
import { buyButton } from './till.js';

const POUR = 6; // stars of stardust into the pot
const HEART_GAP = 0.14; // seconds between hearts filling
const FLYER = 44;
const BREWS = { // what the pot turns while it makes each
  athame: ['#8fb4d8', '#f2f7ff'],
  broom: ['#c98a3a', '#ffd98a'],
  cauldron: ['#7a4fd0', '#5fe0a8'],
  moonCharm: ['#3b459c', '#fff0b4'],
  wands: ['#a2385e', '#ffc4dc'],
};

export function apothecaryStall({ profile, sound }, purse) {
  const pot = painted('div', 'cd-hearth', hearth(profile.player.lives, LIVES.max)), count = el('p', {}), refill = el('div', {});
  const recipes = el('div', { class: 'mk-list' });

  function recipe({ id, name, text, price: cost }) {
    const { player } = profile;
    if (!isOpen(player, id)) return el('div', { class: 'mk-card cd-rec faded' }, el('span', { class: 'cd-round' }, '?'), el('div', {}, el('h3', {}, `Level ${opensAt(id)}`), el('p', {}, 'Not on the shelf until then.')));
    const have = player.powerups[id];
    return el('div', { class: 'mk-card cd-rec', 'data-recipe': id },
      el('div', { class: 'cd-pic' }, el('span', { class: 'cd-round' }, artIcon({ tool: id }, 42)), el('b', { class: 'cd-have' }, el('span', { class: 'visually-hidden' }, 'You have '), String(have))),
      el('div', {}, el('h3', {}, name), el('p', {}, text)), buyButton(player, { name, cost, verb: 'Brew', run: () => brew(id) }));
  }

  function show() {
    const { player } = profile, full = player.lives >= LIVES.max;
    count.textContent = full ? `All ${LIVES.max} lives are full.` : `${player.lives} of ${LIVES.max} lives. Fills them all.`;
    pot.querySelectorAll('.life').forEach((life, i) => life.classList.toggle('on', i < player.lives));
    refill.replaceChildren(full ? button('Lives full', null, { class: 'button mk-buy', disabled: true, 'aria-label': 'Buy Lives: already full' }) : buyButton(player, { name: 'Lives', cost: PRICES.lives, verb: 'Refill', run: brewLives }));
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

  show();
  return el('div', { class: 'cd' }, el('div', { class: 'mk-card cd-elixir' }, pot, el('div', {}, el('h3', {}, 'Life Elixir'), count, refill)), recipes);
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
