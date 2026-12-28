// The curios on the home shelf: a celestial globe for the Star Map, a card on
// its stand for the Daily Fortune, and the Apothecary's cauldron.
// Styled in css/home.css. From Infinite Bubble.
import { heart, levelStars, lg, pol, r2, rg, s4, s5, sky, uniq } from './draw.js';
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

// An iron cauldron on a fire, its brew the Life Elixir, heart bubbles rising.
const cauldronInner = (cx = 36, top = 40, { hearts = true, fire = true } = {}) => {
  const bub = [[-12, 0.2], [-3, 1.1], [7, 0.6], [14, 1.6]].map(([dx, d]) => `<circle class="bp" cx="${cx + dx}" cy="${top + 0.6}" r="${1.6 + Math.abs(dx) % 2}" style="animation-delay:-${d}s"/>`).join('');
  const hb = (x, y, r, d) => `<g class="hb" style="animation-delay:-${d}s"><circle class="hbg" cx="${x}" cy="${y}" r="${r}"/><path class="g" d="${heart(x, y + 0.4, r * 1.25)}"/><path class="hl" d="M${r2(x - r * 0.62)} ${r2(y - r * 0.2)}A${r2(r * 0.66)} ${r2(r * 0.66)} 0 0 1 ${r2(x - r * 0.1)} ${r2(y - r * 0.66)}"/></g>`;
  return '<g class="cauldron">'
    + (fire ? `<ellipse class="glow" cx="${cx}" cy="${top + 32}" rx="26" ry="9" fill="url(#cGlow@)"/>`
      + `<path class="wood" d="M${cx - 17} ${top + 36}l30 -6 2 3.4 -30 6Z"/><path class="wood" d="M${cx + 17} ${top + 36}l-30 -6 -2 3.4 30 6Z"/>`
      + [[-8, 11, 'f1'], [0, 15, 'f1'], [8, 10, 'f1'], [-3, 9, 'f2 b'], [4, 8, 'f2'], [0, 5, 'f3']].map(([dx, h, c]) => `<path class="${c} fl" d="${flame(cx + dx, top + 33, h, 3.6)}"/>`).join('') : '')
    + `<path class="ir" d="M${cx - 16} ${top + 20}l-4 9h3.4l4.6-7ZM${cx + 16} ${top + 20}l4 9h-3.4l-4.6-7Z"/>`
    + `<path class="ir" d="M${cx - 21} ${top}C${cx - 27} ${top + 9} ${cx - 23} ${top + 25} ${cx} ${top + 25}C${cx + 23} ${top + 25} ${cx + 27} ${top + 9} ${cx + 21} ${top}Z"/>`
    + `<path class="irl" d="M${cx - 21} ${top + 7}C${cx - 21} ${top + 13} ${cx - 17} ${top + 18} ${cx - 11} ${top + 20.5}"/>`
    + `<ellipse class="rim" cx="${cx}" cy="${top}" rx="23" ry="5.4"/><ellipse class="brew" cx="${cx}" cy="${top}" rx="19.6" ry="3.6"/>`
    + `<g clip-path="url(#cBrew@)"><ellipse class="brewl" cx="${cx - 6}" cy="${top - 1}" rx="9" ry="1.4"/>${bub}</g>`
    + `<path class="riml" d="M${cx - 20} ${top - 2}C${cx - 12} ${top - 5.6} ${cx + 12} ${top - 5.6} ${cx + 20} ${top - 2}"/>`
    + (hearts ? hb(cx - 11, top - 12, 4.6, 0) + hb(cx + 2, top - 21, 5.4, 1.4) + hb(cx + 13, top - 11, 4.2, 2.6) : '')
    + '</g>';
};
const cauldronDefs = (cx = 36, top = 40) => `<clipPath id="cBrew@"><ellipse cx="${cx}" cy="${top}" rx="19.6" ry="3.6"/></clipPath>` + rg('cGlow', cx, top + 32, 26, 'var(--aF1)', 0.75, [0.45, 0.3]);
export const cauldron = () => svg('0 0 72 80', cauldronDefs(), cauldronInner());

// Two witches either side of one gold star: playing with others.
const witch = (x, cloak, shade, skin) => `<path d="M${x - 13} 74Q${x - 14} 51 ${x} 49Q${x + 14} 51 ${x + 13} 74Z" fill="${cloak}" stroke="var(--jet)" stroke-width="1.6"/><path d="M${x} 50Q${x + 9} 54 ${x + 9} 73H${x + 13}Q${x + 14} 51 ${x} 49Z" fill="${shade}"/>`
  + `<circle cx="${x}" cy="44" r="7.6" fill="${skin}" stroke="var(--jet)" stroke-width="1.4"/><path d="M${x - 12} 40Q${x} 45 ${x + 12} 40L${x + 5} 37L${x + 2} 22L${x - 5} 37Z" fill="${cloak}" stroke="var(--jet)" stroke-width="1.6" stroke-linejoin="round"/><path d="M${x - 5.4} 38Q${x} 40.4 ${x + 5.2} 38L${x + 4.6} 34.6Q${x} 37 ${x - 3.8} 34.6Z" fill="#ffd977"/>`
  + `<path d="M${x - 3} 45v1.6M${x + 3} 45v1.6" stroke="#2a1430" stroke-width="1.8" stroke-linecap="round"/><path d="M${x - 2} 48.4Q${x} 50 ${x + 2} 48.4" fill="none" stroke="#2a1430" stroke-width="1.1" stroke-linecap="round"/>`;
export const rivals = () => svg('0 0 84 80', lg('cupG', 30, 2, 54, 30, [[0, '#fff3b8'], [0.5, '#f3bd4b'], [1, '#a8601a']]),
  `<ellipse class="sh" cx="42" cy="76" rx="32" ry="3"/>${witch(20, '#8f5ff0', '#5a31b0', '#ffe0c2')}${witch(64, '#1fae9b', '#0f6f69', '#c98d62')}`
  + `<path d="${s5(42, 18, 17, 8.2)}" fill="url(#cupG@)" stroke="#5a2c0a" stroke-width="1.8" stroke-linejoin="round"/><path d="${s4(36, 12, 3.4)}" fill="#fff"/>`);

export function cardOnStand() {
  const card = framedBack('crimson').replace('<svg class="ct-art ', '<svg x="11.5" y="6" width="37" height="59.2" class="m-card ');
  return svg('0 0 60 80', '', `<path class="md" d="M14 79L28 12h4l14 67h-4.4L30 22 18.4 79Z"/>${card}<path class="m" d="M8.5 64.6h43v3.6h-43Z"/><path class="ln" d="M10 66.4h40"/>`);
}
