// The powerups under the board, as a hand of tarot cards. Tapping one draws
// it; the next tap on the board uses it. One that has run out, or isn't open
// yet, lies face down.
import { opensAt } from '../levels/introductions.js';
import { isOpen, shownPowerups } from '../economy/powerups.js';
import { artIcon } from '../view/artIcon.js';
import { el } from '../view/dom.js';
import { icon } from '../view/icons.js';

const ICON = 36, TILT = 3, FULL_TILT = 0.6; // degrees between one card and the next, and in a hand of five or six

export function createPowerBar({ getPlayer, onEmpty, onReady }) {
  let ready = null, glowing = null;
  const root = el('div', { class: 'powers' });

  function show() {
    const player = getPlayer(), shown = shownPowerups(player), tilt = shown.length > 4 ? FULL_TILT : TILT;
    root.replaceChildren(...shown.map(({ id, name, short, price }, i) => {
      const open = isOpen(player, id), count = player.powerups[id];
      return el('button', {
        type: 'button', class: `power${id === ready ? ' ready' : ''}${id === glowing ? ' new' : ''}${count && open ? '' : ' down'}`, disabled: !open, 'data-power': id,
        style: { '--tilt': `${(i - (shown.length - 1) / 2) * tilt}deg` },
        'aria-pressed': String(id === ready),
        'aria-label': open ? (count ? `${name}, ${count} left` : `${name}, none left. Brew one for ${price} stardust`) : `Opens at level ${opensAt(id)}`,
        onclick: () => (count || id === ready ? setReady(id === ready ? null : id) : onEmpty(id)),
      }, el('span', { class: 'power-art' }, open ? artIcon({ tool: id }, ICON) : icon('lock')),
      el('span', { class: 'power-count' }, open ? String(count || '+') : ''),
      el('span', { class: 'power-name' }, open ? short : `Level ${opensAt(id)}`));
    }));
  }

  function setReady(id) {
    ready = id;
    if (id === glowing) glowing = null;
    show();
    onReady(id);
  }

  return {
    root, show, setReady,
    ready: () => ready,
    glow(id) {
      glowing = id;
      show();
    },
  };
}
