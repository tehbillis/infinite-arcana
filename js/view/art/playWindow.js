// The Play button: a gilded arched window onto the chapter's constellation.
// Each of its first nine levels is a star, lit once won, with the Full Moon
// waiting at the edge of the glass. Styled in css/home.css. From Infinite Bubble.
import { blob, circ, levelStars, pol, r2, rg, rgo, rng, s4, sky, uniq } from './draw.js';
import { signPath } from './signs.js';

const FRAME = 'M10 88V42A90 38 0 0 1 190 42V88Z', GLASS = 'M17 88V42A83 32 0 0 1 183 42V88Z', HAIR = 'M13.5 88V42A86.5 35 0 0 1 186.5 42V88';
const MOON = { x: 170, y: 47 };
const LIGHT = 'var(--pbLight)';

const beads = Array.from({ length: 15 }, (_, i) => {
  const t = Math.PI * (1 - (i + 0.5) / 15);
  return circ(100 + 86.5 * Math.cos(t), 42 - 35 * Math.sin(t), 0.75);
}).join('');
const random = rng(72);
const dust = Array.from({ length: 26 }, () => circ(22 + random() * 156, 16 + random() * 66, 0.35 + random() * 0.5)).join('');

function starOf({ x, y, place, won, next }, i) {
  const origin = `transform-origin:${x}px ${y}px`;
  if (next) return `<g class="cur" style="${origin}"><circle class="halo" cx="${x}" cy="${y}" r="9" fill="url(#pbGlow@)"/><circle class="ring" cx="${x}" cy="${y}" r="5"/><path class="lt" d="${s4(x, y, 4)}"/></g>`;
  if (won) return `<g class="won" style="${origin};--d:${-i * 0.7}s"><circle cx="${x}" cy="${y}" r="6" fill="url(#pbSoft@)"/><path class="lt" d="${s4(x, y, 3)}"/></g>`;
  return `<circle class="${place ? 'todo' : 'minor'}" cx="${x}" cy="${y}" r="${place ? 1.25 : 0.9}"/>`;
}

function moonAt({ x, y }, isNext) {
  if (!isNext) return `<circle class="moon-off" cx="${x}" cy="${y}" r="5.5"/>`;
  return `<g class="cur moon" style="transform-origin:${x}px ${y}px"><circle class="halo" cx="${x}" cy="${y}" r="15" fill="url(#pbGlow@)"/><circle class="ring" cx="${x}" cy="${y}" r="9"/><circle class="lt" cx="${x}" cy="${y}" r="7"/><path class="crater" d="${circ(x - 2.4, y - 1.6, 1.5)}${circ(x + 2.2, y + 2, 2)}${circ(x + 2.4, y - 3.2, 0.9)}"/></g>`;
}

// place: the next level's place in its chapter, 1 to 10.
export function playWindow(sign, place) {
  const { stars, lines, levels } = levelStars(sign.toLowerCase()), isMoon = place > levels.length;
  const points = stars.map((star, i) => {
    const at = levels.indexOf(i) + 1; // 0 for a star that is not a level
    return { x: r2(42 + star.x * 116), y: r2(14 + star.y * 48), place: at, won: at > 0 && at < place, next: at === place };
  });
  const next = isMoon ? MOON : points.find(point => point.next);
  const joined = lines.map(([a, b]) => [points[a], points[b]]);
  const drawn = joined.map(([a, b]) => `<path class="cl${a.won && b.won ? ' won' : (a.won && b.next) || (b.won && a.next) ? ' nx' : ''}" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`).join('');
  const drawing = joined.filter(([a, b]) => (a.won && b.next) || (b.won && a.next)).map(([a, b]) => (a.won ? [a, b] : [b, a]))
    .map(([from, to]) => `<path class="draw" pathLength="1" d="M${from.x} ${from.y}L${to.x} ${to.y}"/>`).join('');
  return uniq(`<svg class="pb-art" viewBox="0 0 200 96" aria-hidden="true">
<defs>${sky('pbSky', 10, 88)}${rg('pbGlow', next.x, next.y, isMoon ? 15 : 9, LIGHT)}${rgo('pbSoft', LIGHT, 0.5)}${rg('pbFlood', next.x, next.y, 150, LIGHT, 1, [0.35, 0.85])}${rg('pbSill', 100, 90, 70, 'var(--pbFoil)', 0.22)}
<clipPath id="pbClip@"><path d="${GLASS}"/></clipPath></defs>
<path class="sh" d="M8 93H192V96H8Z" opacity=".5"/>
<g clip-path="url(#pbClip@)"><g class="glass" style="transform-origin:${next.x}px ${next.y}px">
<rect x="10" y="4" width="180" height="88" fill="url(#pbSky@)"/><rect x="10" y="4" width="180" height="88" fill="url(#pbSill@)"/>
<path class="dust" d="${dust}"/><path class="shoot" pathLength="100" d="M28 20L70 36"/>
${drawn}${drawing}${moonAt(MOON, isMoon)}${points.map(starOf).join('')}
<rect class="flash" x="10" y="4" width="180" height="88"/><rect class="flood" x="10" y="4" width="180" height="88" fill="url(#pbFlood@)"/>
</g></g>
<path class="m" fill-rule="evenodd" d="${FRAME}${GLASS}"/><path class="k" style="stroke-width:.45" d="${HAIR}"/><path class="j" d="${beads}"/>
<path class="m" d="M91 -1H109L106 15H94Z"/><path class="lnd" style="stroke:var(--pbLine);stroke-width:.4" d="M93.4 1H106.6L104.4 13.1H95.6Z"/>
<path class="k" style="stroke-width:2.4" transform="translate(95.4 2.4) scale(.385)" d="${signPath(sign)}"/>
<path class="lt" d="${s4(13.5, 80, 1.6)}${s4(186.5, 80, 1.6)}${s4(13.5, 50, 1.2)}${s4(186.5, 50, 1.2)}"/>
<path class="m" d="M3 86.4H197L195.4 91.6H4.6Z"/><path class="hl" d="M5 87.4H195"/>
</svg>`);
}

// The day's first win: a disc of wax pressed with a sunrise. Words go over it.
export function waxSeal() {
  const wax = blob(32, 32, 29.5, 14, 2.1, 11);
  return uniq(`<svg class="pb-wax" viewBox="0 0 64 64" aria-hidden="true">
<defs>${rg('waxHi', 20, 17, 9, '#fff', 0.3)}<clipPath id="waxClip@"><path d="${wax}"/></clipPath></defs>
<path class="wxs" d="${wax}" transform="translate(1.2 1.8)"/><path class="wx" d="${wax}"/><circle class="wxp" cx="32" cy="32" r="22.4"/>
<path class="wxr" d="M15.4 39.6A18.6 18.6 0 0 1 45.8 18.4"/><path class="wxl" d="M48.6 24.4A18.6 18.6 0 0 1 18.2 45.6"/>
<path class="wxe" d="${Array.from({ length: 16 }, (_, i) => circ(...pol(32, 32, 20.2, i * 22.5 + 11.25), 0.55)).join('')}"/>
<path class="wxe" d="M27.2 19.6a4.8 4.8 0 0 1 9.6 0Z"/><path class="wxk" d="M25.2 21.2h13.6"/>
<g clip-path="url(#waxClip@)"><path class="sheen" d="M-6 40L22 -6H32L4 40Z"/></g>
<ellipse cx="20" cy="17" rx="9" ry="4.5" fill="url(#waxHi@)" transform="rotate(-35 20 17)"/></svg>`);
}
