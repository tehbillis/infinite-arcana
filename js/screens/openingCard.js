// The card dealt face down over the board, which turns over to say what is
// coming. Its button, or a touch on the board beside it, sends it away.
import { uniq } from '../view/art/draw.js';
import { cardBack } from '../view/art/tarot.js';
import { el, painted } from '../view/dom.js';
import { prefersLessMotion } from '../view/motion.js';

const TURNED_AWAY = 480, FADED = 220; // ms, to match css/level.css

// onBegin runs when the card is sent away from the keyboard, so play can go on there.
export function createOpeningCard({ onBegin }) {
  const root = el('div', { class: 'sc', hidden: true });
  let timer = null, showing = false;

  function leave(how, time) {
    if (!showing) return;
    showing = false;
    root.classList.add(how);
    timer = setTimeout(() => { root.hidden = true; }, prefersLessMotion() ? 0 : time);
  }

  function begin({ detail }) {
    leave('turned', TURNED_AWAY);
    if (detail === 0) onBegin(); // pressed from the keyboard
  }

  return {
    root,
    isShowing: () => showing,
    // face(begin): what is on it, with a .sc-begin button that calls begin.
    show({ label, className, face }) {
      clearTimeout(timer);
      showing = true;
      root.className = `sc ${className}`;
      const front = face(begin);
      root.replaceChildren(el('div', { class: 'sc-card', role: 'dialog', 'aria-label': label }, el('div', { class: 'sc-turn' }, front, painted('div', 'sc-back', uniq(cardBack()).replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ')))));
      root.hidden = false;
      front.querySelector('.sc-begin').focus({ preventScroll: true });
    },
    dismiss: () => leave('gone', FADED),
    hide() {
      clearTimeout(timer);
      showing = false;
      root.hidden = true;
    },
  };
}
