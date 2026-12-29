// Lives: how many, when the next comes back, and a refill for stardust.
import { LIVES, PRICES } from '../config.js';
import { untilNextLife } from '../economy/lives.js';
import { buyLives } from '../economy/shop.js';
import { canAfford } from '../economy/wallet.js';
import { el } from '../view/dom.js';
import { openSheet } from './sheet.js';

export function countdown(ms) {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

// onReady runs once there is a life to play with, if the player had none.
export function openLives({ profile, sound }, onReady = null) {
  const count = el('p', { class: 'big-number' }), next = el('p', { class: 'muted' });
  let sheet = null;

  function show() {
    const time = profile.refresh(), { player } = profile;
    const full = player.lives >= LIVES.max;
    count.textContent = `${player.lives} of ${LIVES.max}`;
    next.textContent = full ? 'Your hearts are full.' : `The next one comes back in ${countdown(untilNextLife(player, time))}.`;
    if (sheet && onReady && player.lives > 0) {
      sheet.close();
      onReady();
    }
  }

  const refill = {
    label: 'Refill them all', note: `${PRICES.lives} stardust`, primary: true,
    disabled: profile.player.lives >= LIVES.max || !canAfford(profile.player, PRICES.lives),
    run() {
      profile.update(buyLives, 'lives');
      sound.reward();
      onReady?.();
    },
  };
  show();
  const timer = setInterval(show, 500);
  sheet = openSheet({
    title: onReady ? 'Rest a moment' : 'Lives',
    body: [count, next, el('p', {}, 'A life is only lost with a level, or by leaving one part way. The first ten levels never cost one.')],
    actions: [refill, { label: onReady ? 'I’ll wait' : 'Close' }],
    onClose: () => clearInterval(timer),
  });
}
