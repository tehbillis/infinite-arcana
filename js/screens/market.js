// The Market: a toadstool house with three signs under its cap. Each sign opens
// a stall: the Apothecary, the themes and the familiars.
import { doorstep, evening, roof, sign } from '../view/art/toadstool.js';
import { el, painted } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { apothecaryStall } from './apothecary.js';
import { familiarStall } from './familiars.js';
import { openSheet } from './sheet.js';
import { themeStall } from './themes.js';

// stall(app, purse) is what the sign's stall sells. Stardust flies out of the purse.
const SIGNS = [
  { id: 'apothecary', name: 'Apothecary', stall: apothecaryStall },
  { id: 'themes', name: 'Themes', stall: themeStall },
  { id: 'familiars', name: 'Familiars', stall: familiarStall },
];

// first: the sign to open at.
export function openMarket(app, first = SIGNS[0].id) {
  const { profile } = app, dust = el('span', {});
  const purse = el('p', { class: 'mk-purse', role: 'status' }, icon('stardust'), dust, el('span', { class: 'visually-hidden' }, ' stardust'));
  const goods = el('div', { class: 'mk-goods', id: 'marketGoods', role: 'tabpanel' });
  const tabs = SIGNS.map(({ id, name }) => el('button', { type: 'button', role: 'tab', class: 'mk-sign', 'data-sign': id, 'aria-controls': 'marketGoods', onclick: () => open(id) },
    painted('span', 'mk-board', sign(false)), painted('span', 'mk-board lit', sign(true)), el('span', { class: 'mk-word' }, name)));
  const signs = el('div', { class: 'mk-signs', role: 'tablist', 'aria-label': 'Stalls', onkeydown: step }, tabs);

  function open(id) {
    const now = SIGNS.find(one => one.id === id);
    tabs.forEach(tab => {
      const on = tab.dataset.sign === id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    goods.setAttribute('aria-label', now.name);
    goods.replaceChildren(now.stall(app, purse));
    goods.scrollTop = 0;
  }

  // The arrow keys move between signs, as tabs should.
  function step(event) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by) return;
    const next = tabs[(tabs.indexOf(document.activeElement) + by + tabs.length) % tabs.length];
    open(next.dataset.sign);
    next.focus();
  }

  const count = () => { dust.textContent = profile.player.stardust.toLocaleString(); };
  profile.refresh();
  count();
  open(first);
  const unwatch = profile.watch(count);
  const sheet = openSheet({
    title: 'The Market', heading: false, className: 'market', onClose: unwatch,
    body: [
      painted('div', 'mk-evening', evening()),
      el('header', { class: 'mk-top' }, el('button', { type: 'button', class: 'round', 'aria-label': 'Back', onclick: () => sheet.close() }, icon('back')), el('h2', {}, 'The Market'), purse),
      painted('div', 'mk-roof', roof()), signs, goods, painted('div', 'mk-step', doorstep()),
    ],
  });
}
