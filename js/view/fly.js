// Little stars of stardust flying from one thing to another.
import { icon } from './icons.js';
import { el } from './dom.js';
import { prefersLessMotion } from './motion.js';

const FLIGHT = 600, GAP = 55, SIZE = 18;
const centre = node => {
  const box = node.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
};

// Put something over everything else on screen, centred on a point.
export function floating(content, className, size, [x, y], over) {
  const node = el('span', { class: className, 'aria-hidden': 'true', style: { left: `${x - size / 2}px`, top: `${y - size / 2}px` } }, content);
  (over.closest('dialog') || document.body).append(node); // an open dialog covers everything outside it
  return node;
}

// Returns how long until the last one lands, in ms.
export function flyStardust(from, to, count) {
  if (prefersLessMotion()) return 0;
  const start = centre(from), end = centre(to), dx = end[0] - start[0], dy = end[1] - start[1];
  for (let i = 0; i < count; i++) {
    const star = floating(icon('stardust'), 'cd-fly', SIZE, start, from), sway = (i % 2 ? 1 : -1) * (10 + i * 3);
    star.animate([
      { transform: 'scale(0.5)', opacity: 0 },
      { transform: `translate(${dx * 0.45 + sway}px, ${dy * 0.45 - 30}px) scale(1.1) rotate(90deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.5) rotate(200deg)`, opacity: 0.2 },
    ], { duration: FLIGHT, delay: i * GAP, easing: 'cubic-bezier(.4, .1, .5, 1)', fill: 'both' }).finished.then(() => star.remove());
  }
  return FLIGHT + (count - 1) * GAP;
}

// Something that rises out of one thing, then drops into another.
export function flyUpAndInto(content, className, size, from, to) {
  const start = centre(from), end = centre(to), node = floating(content, className, size, start, from);
  return node.animate([
    { transform: 'translate(0, 10px) scale(0.3)', opacity: 0 },
    { transform: 'translate(0, -50px) scale(1.4)', opacity: 1, offset: 0.35 },
    { transform: 'translate(0, -56px) scale(1.4)', opacity: 1, offset: 0.5 },
    { transform: `translate(${end[0] - start[0]}px, ${end[1] - start[1]}px) scale(0.85)`, opacity: 1 },
  ], { duration: 1300, easing: 'cubic-bezier(.4, .1, .4, 1)', fill: 'both' }).finished.then(() => node.remove());
}

// Run a CSS animation class again from its start.
export function replay(node, className) {
  node.classList.remove(className);
  void node.offsetWidth; // makes the browser notice it went
  node.classList.add(className);
}
