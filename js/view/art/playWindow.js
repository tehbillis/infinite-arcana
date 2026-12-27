// The Play button: a gilded arched window onto the chapter's constellation.
// Styled in css/home.css. From Infinite Bubble.
import { LIGHT, chapterSky, scatter } from './chapterSky.js';
import { circ, rg, s4, sky, uniq } from './draw.js';
import { signPath } from './signs.js';

const FRAME = 'M10 88V42A90 38 0 0 1 190 42V88Z', GLASS = 'M17 88V42A83 32 0 0 1 183 42V88Z', HAIR = 'M13.5 88V42A86.5 35 0 0 1 186.5 42V88';
const MOON = { x: 170, y: 47 };

const beads = Array.from({ length: 15 }, (_, i) => {
  const t = Math.PI * (1 - (i + 0.5) / 15);
  return circ(100 + 86.5 * Math.cos(t), 42 - 35 * Math.sin(t), 0.75);
}).join('');
const dust = scatter(72, 26, { x: 22, y: 16, w: 156, h: 66 });

// place: the next level's place in its chapter, 1 to 10.
export function playWindow(sign, place) {
  const { next, defs, markup } = chapterSky(sign, place, { x: 42, y: 14, w: 116, h: 48 }, MOON);
  return uniq(`<svg class="pb-art" viewBox="0 0 200 96" aria-hidden="true">
<defs>${sky('pbSky', 10, 88)}${defs}${rg('pbFlood', next.x, next.y, 150, LIGHT, 1, [0.35, 0.85])}${rg('pbSill', 100, 90, 70, 'var(--pbFoil)', 0.22)}
<clipPath id="pbClip@"><path d="${GLASS}"/></clipPath></defs>
<path class="sh" d="M8 93H192V96H8Z" opacity=".5"/>
<g clip-path="url(#pbClip@)"><g class="glass" style="transform-origin:${next.x}px ${next.y}px">
<rect x="10" y="4" width="180" height="88" fill="url(#pbSky@)"/><rect x="10" y="4" width="180" height="88" fill="url(#pbSill@)"/>
<path class="dust" d="${dust}"/><path class="shoot" pathLength="100" d="M28 20L70 36"/>
${markup}
<rect class="flash" x="10" y="4" width="180" height="88"/><rect class="flood" x="10" y="4" width="180" height="88" fill="url(#pbFlood@)"/>
</g></g>
<path class="m" fill-rule="evenodd" d="${FRAME}${GLASS}"/><path class="k" style="stroke-width:.45" d="${HAIR}"/><path class="j" d="${beads}"/>
<path class="m" d="M91 -1H109L106 15H94Z"/><path class="lnd" style="stroke:var(--pbLine);stroke-width:.4" d="M93.4 1H106.6L104.4 13.1H95.6Z"/>
<path class="k" style="stroke-width:2.4" transform="translate(95.4 2.4) scale(.385)" d="${signPath(sign)}"/>
<path class="lt" d="${s4(13.5, 80, 1.6)}${s4(186.5, 80, 1.6)}${s4(13.5, 50, 1.2)}${s4(186.5, 50, 1.2)}"/>
<path class="m" d="M3 86.4H197L195.4 91.6H4.6Z"/><path class="hl" d="M5 87.4H195"/>
</svg>`);
}
