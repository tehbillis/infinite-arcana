// The curios on the home shelf: a celestial globe for the Star Map, a card on
// its stand for the Daily Fortune, a box of them for the Tarot Decks and the Moon Forge's flask. The Market's house is in toadstool.js.
// Styled in css/home.css. From Infinite Bubble.
import { levelStars, lg, pol, r2, rg, s4, s5, sky, uniq } from './draw.js';
import { framedBack } from './cardArt.js';

// Orbs lit as the board's (one pair of gradients in each svg).
const orbDefs = '<radialGradient id="oLit@" cx=".34" cy=".3" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
  + '<radialGradient id="oSh@" cx=".38" cy=".36" r=".72"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>';
const orb = (x, y, r, fill, cls = '') => `<g class="o ${cls}"><circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(r)}" style="fill:${fill}"/>`
  + `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(r)}" fill="url(#oLit@)"/><circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(r)}" fill="url(#oSh@)"/>`
  + `<ellipse cx="${r2(x - r * 0.36)}" cy="${r2(y - r * 0.44)}" rx="${r2(r * 0.32)}" ry="${r2(r * 0.18)}" fill="#fff" opacity=".85" transform="rotate(-28 ${r2(x - r * 0.36)} ${r2(y - r * 0.44)})"/></g>`;
// An svg with the orbs' light in its defs, and its ids made unique.
const svg = (box, defs, inner) => uniq(`<svg class="m-art" viewBox="${box}" aria-hidden="true"><defs>${orbDefs}${defs}</defs>${inner}</svg>`);

// A candle-flame shape standing at (x, y), h tall, w wide.
const flame = (x, y, h, w) => `M${r2(x - w)} ${r2(y)}C${r2(x - w)} ${r2(y - h * 0.5)} ${r2(x - w * 0.2)} ${r2(y - h * 0.7)} ${r2(x)} ${r2(y - h)}C${r2(x + w * 0.2)} ${r2(y - h * 0.7)} ${r2(x + w)} ${r2(y - h * 0.5)} ${r2(x + w)} ${r2(y)}Z`;
// In a box: the chapter's constellation faint behind (Art.levelStars), and a
// dotted path climbing through three levels: won (a gold orb), the one to
// play (a seal lacquer orb in a turning dashed foil ring, as on the map),
// and the next (smoked glass, warming).
const mapScene = (sign, x, y, w, h, { r = Math.min(w, h) * 0.12, cons = true } = {}) => {
  const L = levelStars(sign);
  const P = s => [r2(x + w * (0.12 + s.x * 0.76)), r2(y + h * (0.06 + s.y * 0.6))];
  const lines = L.lines.map(([a, b]) => `M${P(L.stars[a]).join(' ')}L${P(L.stars[b]).join(' ')}`).join('');
  const nx = L.levels[2]; // the chapter's next star
  const stars = L.stars.map((s, i) => (i === nx ? '' : `<path class="cs${i === L.levels[0] ? ' won' : ''}" d="${s4(...P(s), s.minor ? 0.9 : 1.5)}"/>`)).join('');
  const at = [[0.26, 0.86, 1], [0.52, 0.64, 1.15], [0.8, 0.42, 0.9]].map(([a, b, k]) => [r2(x + w * a), r2(y + h * b), r2(r * k)]);
  const seg = (p, q, bend) => { const mx = (p[0] + q[0]) / 2 + bend, my = (p[1] + q[1]) / 2 + bend; return `M${p[0]} ${p[1]}Q${r2(mx)} ${r2(my)} ${q[0]} ${q[1]}`; };
  const [g, c, n] = at, rr = c[2] * 1.62;
  return (cons ? `<g class="cons"><path class="cl" d="${lines}"/>${stars}<path class="cs nx tw" d="${s4(...P(L.stars[nx]), 2.6)}"/></g>` : '')
    + `<path class="path" d="${seg([r2(x + w * 0.04), r2(y + h * 1.04)], g, -3)}${seg(g, c, 3)}${seg(c, n, -3)}"/>`
    + orb(g[0], g[1], g[2], 'var(--foil)', 'won')
    + `<g class="nxo"><circle class="smoke" cx="${n[0]}" cy="${n[1]}" r="${n[2]}"/><circle class="warm" cx="${n[0]}" cy="${n[1]}" r="${r2(n[2] * 0.62)}"/><path class="hl" d="M${r2(n[0] - n[2] * 0.6)} ${r2(n[1] - n[2] * 0.2)}A${r2(n[2] * 0.66)} ${r2(n[2] * 0.66)} 0 0 1 ${r2(n[0] - n[2] * 0.1)} ${r2(n[1] - n[2] * 0.66)}"/></g>`
    + `<g class="cur">${orb(c[0], c[1], c[2], 'var(--seal)')}<g class="ring" style="transform-origin:${c[0]}px ${c[1]}px"><circle class="rd" cx="${c[0]}" cy="${c[1]}" r="${r2(rr)}"/>`
    + `<path class="rs" d="${[0, 90, 180, 270].map(a => s4(...pol(c[0], c[1], rr, a + 45), 1.6)).join('')}"/></g></g>`;
};
// A celestial globe on a brass stand: the map's glass in the round.
export const globe = sign => svg('0 0 64 76', `${sky('gSky', 6, 54)}<clipPath id="gClip@"><circle cx="32" cy="30" r="22.5"/></clipPath>`
  + '<radialGradient id="gShade@" cx=".42" cy=".38" r=".64"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>',
'<ellipse class="sh" cx="32" cy="72.5" rx="17" ry="3"/>'
  + '<path class="md" d="M20 71.5Q20 66 32 66T44 71.5Z"/><path class="m" d="M29.4 55h5.2v11.4h-5.2Z"/><path class="ln" d="M18 71.2h28"/>'
  + '<path class="mring" d="M10.6 41.5A24 24 0 0 0 53.4 41.5"/>'
  + '<circle cx="32" cy="30" r="22.5" fill="url(#gSky@)"/>'
  + `<g clip-path="url(#gClip@)">${mapScene(sign, 11, 9, 42, 42, { r: 4.8 })}<circle cx="32" cy="30" r="22.5" fill="url(#gShade@)"/></g>`
  + '<circle class="mer" cx="32" cy="30" r="24.6"/><path class="hl" d="M16.4 22.6A17 17 0 0 1 26 12.6"/>'
  + '<circle class="m" cx="32" cy="4.6" r="1.7"/><circle class="m" cx="32" cy="55.4" r="1.7"/>');

// A round flask over a burner, the moon brewing in it, for the Moon Forge.
export const flask = () => svg('0 0 60 80', `${sky('fSky', 25, 59)}<clipPath id="fClip@"><circle cx="30" cy="42" r="16.2"/></clipPath>${rg('fGlow', 30, 69, 16, 'var(--aF1)', 0.7, [0.45, 0.3])}`,
  '<ellipse class="glow" cx="30" cy="69" rx="16" ry="7" fill="url(#fGlow@)"/><path class="m" d="M21 79h18l-3-4H24Z"/><path class="md" d="M27 75v-5h6v5Z"/>'
  + `<path class="f1 fl" d="${flame(30, 71, 10, 4)}"/><path class="f2 fl b" d="${flame(30, 71, 6.5, 2.4)}"/>`
  + '<circle cx="30" cy="42" r="16.2" fill="url(#fSky@)"/><g clip-path="url(#fClip@)"><path class="cs won" d="M33.5 32.6A9.6 9.6 0 1 0 39.6 46A8 8 0 0 1 33.5 32.6Z"/>'
  + `<path class="cs nx tw" d="${s4(38.6, 36.4, 2.6)}"/><path class="cs" d="${s4(20.6, 34, 1.6)}"/></g>`
  + '<path class="gl" d="M25.5 11V25.6A17 17 0 1 0 34.5 25.6V11Z"/><path class="m" d="M23.9 10.4h12.2v3H23.9Z"/><path class="cork" d="M25.9 10.4l-.6-6h9.4l-.6 6Z"/>'
  + '<path class="hl" d="M18.8 38.6A12 12 0 0 1 26.9 30.4M26.9 14.5v8"/>');

// picture: of the card's back, for a deck that has them.
export function cardOnStand(picture) {
  const card = picture ? `<image href="${picture}" x="11.5" y="6" width="37" height="59.2" class="m-card"/>` : framedBack('crimson').replace('<svg class="ct-art ', '<svg x="11.5" y="6" width="37" height="59.2" class="m-card ');
  return svg('0 0 60 80', '', `<path class="md" d="M14 79L28 12h4l14 67h-4.4L30 22 18.4 79Z"/>${card}<path class="m" d="M8.5 64.6h43v3.6h-43Z"/><path class="ln" d="M10 66.4h40"/>`);
}

// An open box of cards, for the Tarot Decks.
const BOXED = [[-19, '#1f9a94'], [19, '#c42f4c'], [0, '#5a2fb0']]; // how far each leans, and its back; the last is in front
const lean = ([turn, back]) => `<g transform="rotate(${turn} 32 58)"><rect x="19.5" y="5" width="25" height="40" rx="3" fill="url(#ctGold)" stroke="#1a0b2e" stroke-width="1.8"/><rect x="22" y="7.5" width="20" height="35" rx="1.6" fill="${back}"/>`
  + `<path d="${turn ? s4(32, 21, 6) : 'M34.5 14a8 8 0 1 0 4 11.5a6.400 6.400 0 0 1-4-11.5Z'}" fill="#ffe9a6"/></g>`;
export const boxOfCards = () => svg('0 0 64 66', lg('bWood', 0, 0, 0, 1, [[0, '#a5623a'], [1, '#5f2f1c']]), `<g class="bx-cards">${BOXED.map(lean).join('')}</g><path d="M9 40H55L52 63H12Z" fill="url(#bWood@)" stroke="#1a0b2e" stroke-width="2" stroke-linejoin="round"/>`
  + `<path d="M8 38H56V44H8Z" fill="url(#ctGold)" stroke="#1a0b2e" stroke-width="1.8" stroke-linejoin="round"/><path d="${s5(32, 53.5, 5.6)}" fill="#ffd257"/>`);
