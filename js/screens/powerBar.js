// The powerups under the board. Tapping one readies it; the next tap on the
// board uses it.
import { opensAt } from '../levels/introductions.js';
import { POWERUPS, isOpen } from '../economy/powerups.js';
import { artIcon } from '../view/artIcon.js';
import { el } from '../view/dom.js';
import { icon } from '../view/icons.js';

const ICON = 46;

export function createPowerBar({ getPlayer, onEmpty, onReady }) {
  let ready = null, glowing = null;
  const root = el('div', { class: 'powers' });

  function show() {
    const player = getPlayer();
    root.replaceChildren(...POWERUPS.map(({ id, name }) => {
      const open = isOpen(player, id), count = player.powerups[id];
      return el('button', {
        type: 'button', class: `power${id === ready ? ' ready' : ''}${id === glowing ? ' new' : ''}`, disabled: !open, 'data-power': id,
        'aria-pressed': String(id === ready),
        'aria-label': open ? `${name}, ${count} left` : `Opens at level ${opensAt(id)}`,
        onclick: () => (count || id === ready ? setReady(id === ready ? null : id) : onEmpty(id)),
      }, open ? artIcon({ tool: id }, ICON) : icon('lock'), el('span', { class: 'power-count' }, open ? String(count || '+') : `Lv ${opensAt(id)}`));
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
