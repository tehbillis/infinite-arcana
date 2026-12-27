// Discs of sealing wax, pressed with a picture. Styled as .pb-wax in
// css/level.css, in the colours --wax*. From Infinite Bubble.
import { blob, circ, pol, rg, s5, uniq } from './draw.js';

function disc(seed, pressed) {
  const wax = blob(32, 32, 29.5, 14, 2.1, seed);
  return uniq(`<svg class="pb-wax" viewBox="0 0 64 64" aria-hidden="true">
<defs>${rg('waxHi', 20, 17, 9, '#fff', 0.3)}<clipPath id="waxClip@"><path d="${wax}"/></clipPath></defs>
<path class="wxs" d="${wax}" transform="translate(1.2 1.8)"/><path class="wx" d="${wax}"/><circle class="wxp" cx="32" cy="32" r="22.4"/>
<path class="wxr" d="M15.4 39.6A18.6 18.6 0 0 1 45.8 18.4"/><path class="wxl" d="M48.6 24.4A18.6 18.6 0 0 1 18.2 45.6"/>
${pressed}
<g clip-path="url(#waxClip@)"><path class="sheen" d="M-6 40L22 -6H32L4 40Z"/></g>
<ellipse cx="20" cy="17" rx="9" ry="4.5" fill="url(#waxHi@)" transform="rotate(-35 20 17)"/></svg>`);
}

// The day's first win: a sunrise. Words can go over it.
export const waxSeal = () => disc(11, `<path class="wxe" d="${Array.from({ length: 16 }, (_, i) => circ(...pol(32, 32, 20.2, i * 22.5 + 11.25), 0.55)).join('')}"/>
<path class="wxe" d="M27.2 19.6a4.8 4.8 0 0 1 9.6 0Z"/><path class="wxk" d="M25.2 21.2h13.6"/>`);

const PRESSED = { 2: [[24.2, 32.5, -8], [39.8, 32.5, 8]], 3: [[20, 35, -14], [32, 26.5, 0], [44, 35, 14]] };
// Two or three gold stars.
export const starSeal = stars => disc(11 + stars, PRESSED[stars].map(([x, y, turn]) => {
  const r = stars === 3 ? 7.6 : 8.6;
  return `<path class="wxe" d="${s5(x + 0.6, y + 1.1, r, r * 0.46, turn)}"/><path class="wxst" d="${s5(x, y, r, r * 0.46, turn)}"/>`;
}).join(''));
