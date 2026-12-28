// The charms on a level's card: special pieces to begin with, for stardust.
// Tapping one only chooses it. They are paid for when the level begins.
import { OPENINGS, openingPrice } from '../economy/openings.js';
import { artIcon } from '../view/artIcon.js';
import { el } from '../view/dom.js';
import { icon } from '../view/icons.js';

const ICON = 34; // CSS pixels

// act(action) puts them on the board.
export function openingCharms({ stardust }, act) {
  const chosen = new Set(), row = el('div', { class: 'oc-row' }), says = el('p', { class: 'oc-says', 'aria-live': 'polite' });

  function show() {
    const cost = openingPrice([...chosen]), left = stardust - cost;
    says.replaceChildren(...(cost ? ['Begin for ', icon('stardust'), el('b', {}, String(cost)), ` of your ${stardust.toLocaleString()}`] : ['Start with a charm? You have ', icon('stardust'), el('b', {}, stardust.toLocaleString())]));
    row.replaceChildren(...OPENINGS.map(({ id, name, piece, price }) => {
      const on = chosen.has(id);
      return el('button', {
        type: 'button', class: 'oc-charm', 'data-charm': id, 'aria-pressed': String(on), disabled: !on && price > left, 'aria-label': `Start with a ${name}, for ${price} stardust`,
        onclick() {
          chosen[on ? 'delete' : 'add'](id);
          show();
          row.querySelector(`[data-charm=${id}]`).focus();
        },
      }, artIcon({ special: piece }, ICON), el('span', {}, icon('stardust'), String(price)));
    }));
  }

  show();
  return {
    root: el('div', { class: 'oc' }, says, row),
    use: () => chosen.size && act({ type: 'opening', gifts: OPENINGS.map(({ id }) => id).filter(id => chosen.has(id)) }),
  };
}
