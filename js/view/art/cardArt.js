// The painting on the game's tarot cards: rooms of rays, golden stars, the card
// back and the nine cards of the Daily Fortune. The board's own pieces are laid
// over these by js/view/card.js. Painted as the pieces are: a dark edge, a body
// lit from the upper left and a bright highlight.
import { circ, heart, pol, r2, s4, s5 } from './draw.js';

const EDGE = '#3d1d08', PLUM = '#2a0f22';
const STOPS = {
  ctGold: ['#fff3b8', '#f0b945 .48', '#a8641c'], ctStar: ['#fff6a8', '#ffd53e .45', '#f09a1b'],
  ctDusk: ['#21156e', '#6a2bb4 .45', '#ff86b4 .8'], ctNight: ['#0d1250', '#3b2a9c .5', '#8a63e6'], ctDawn: ['#ff7a4d', '#ffb347 .4', '#fff0a8'],
  ctVelvet: ['#4a1163', '#a02670 .6', '#e2447e'], ctDeep: ['#122a78', '#1c74b8 .55', '#4fd0c4'], ctMeadow: ['#2b7fb8', '#7ed0b0 .55', '#fff0b0'],
};
const linear = ([id, stops]) => `<linearGradient id="${id}" x2="0" y2="1">${stops.map((stop, i) => {
  const [colour, at] = stop.split(' ');
  return `<stop offset="${at ?? (i ? 1 : 0)}" stop-color="${colour}"/>`;
}).join('')}</linearGradient>`;

// The paints every card shares, put on the page once.
export const paints = `<svg width="0" height="0" aria-hidden="true"><defs>${Object.entries(STOPS).map(linear).join('')}
<radialGradient id="ctBall" cy=".56" r=".55"><stop stop-color="#c04fd8"/><stop offset=".4" stop-color="#7a2cc0"/><stop offset=".75" stop-color="#43188c"/><stop offset="1" stop-color="#220a58"/></radialGradient>
<radialGradient id="ctHalo"><stop stop-color="#fff0b0" stop-opacity=".85"/><stop offset=".5" stop-color="#ffc0e0" stop-opacity=".3"/><stop offset="1" stop-color="#ffc0e0" stop-opacity="0"/></radialGradient></defs></svg>`;

const svg = (w, h, inside, className = '') => `<svg class="ct-art ${className}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inside}</svg>`;
const rays = (x, y, n, from, to, half) => `M${Array.from({ length: n }, (_, i) => {
  const at = i * 360 / n;
  return [pol(x, y, from, at - half), pol(x, y, to, at - half), pol(x, y, to, at + half), pol(x, y, from, at + half)].map(p => p.join(' ')).join('L');
}).join('ZM')}Z`;
const inked = (d, fill, width = 2.4, edge = EDGE) => `<path d="${d}" fill="${fill}" stroke="${edge}" stroke-width="${width}" stroke-linejoin="round"/>`;
const halo = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#ctHalo)"/>`;
const glints = spots => `<path fill="#fff6d0" d="${spots.map(([x, y, r]) => s4(x, y, r, r * 0.26)).join('')}"/>`;

// A fat golden star.
const starArt = (x, y, r) => `<g stroke-linejoin="round"><path d="${s5(x, y, r, r * 0.52)}" fill="#4a2806" stroke="#4a2806" stroke-width="${r2(r * 0.42)}"/><path d="${s5(x, y, r, r * 0.52)}" fill="url(#ctStar)" stroke="url(#ctStar)" stroke-width="${r2(r * 0.2)}"/>
<path d="${s5(x, y, r * 0.68, r * 0.35)}" fill="#fff3a8" opacity=".55"/><ellipse cx="${r2(x - r * 0.3)}" cy="${r2(y - r * 0.3)}" rx="${r2(r * 0.2)}" ry="${r2(r * 0.1)}" transform="rotate(-40 ${r2(x - r * 0.3)} ${r2(y - r * 0.3)})" fill="#fff" opacity=".9"/></g>`;
export const goldStar = svg(120, 120, starArt(60, 62, 43), 'ct-star');
export const hollowStar = svg(120, 120, `<path d="${s5(60, 62, 43, 22)}" fill="${PLUM}" stroke="${PLUM}" stroke-width="14" stroke-linejoin="round" opacity=".5"/>`);

// Where a level or a task is pictured: rays in two shades of one colour.
const ROOMS = {
  green: ['#1fae7a', '#07463f'], blue: ['#2f8df0', '#0d2a78'], indigo: ['#4a58d8', '#1a1460'], violet: ['#7a48e0', '#2c0f66'],
  crimson: ['#d8324e', '#5a0f2c'], pink: ['#e2447e', '#5a1057'], amber: ['#ffb53c', '#c23a4c'], teal: ['#20a5b8', '#0a3a5c'],
};
export const room = (colour, { fullMoon = false } = {}) => {
  const [light, dark] = ROOMS[colour];
  return svg(100, 100, `<rect width="100" height="100" fill="${dark}"/><path d="${rays(50, 50, 18, 0, 110, 5)}" fill="${light}" opacity=".75"/>
${fullMoon ? `<circle cx="50" cy="50" r="38" fill="#ffe9b0"/><path d="${circ(36, 34, 6)}${circ(64, 30, 4)}${circ(68, 62, 7)}${circ(40, 68, 4)}" fill="#e8bd78" opacity=".6"/>` : ''}${halo(50, 50, 48)}`);
};

// The back: the Play button's ball in its golden crescent.
// The back of a card. Its frame and stars are laid over it (css/card.css), as
// the picture is cropped to the card's shape; `trim` draws them in when it isn't.
export const cardBack = (colour, trim = '') => {
  const [light, dark] = ROOMS[colour];
  return svg(100, 160, `<rect width="100" height="160" rx="7" fill="${dark}"/><path d="${rays(50, 80, 20, 0, 84, 4.5)}" fill="${light}" opacity=".55"/>
<circle cx="50" cy="78" r="24" fill="#170632"/><circle cx="50" cy="78" r="22.5" fill="url(#ctBall)"/><path d="M33 74A18 18 0 0 1 48 60Q38 64 33 74Z" fill="#fff" opacity=".75"/>
${inked('M24.5 72A26 26 0 1 0 75.5 72A28 28 0 0 1 24.5 72Z', 'url(#ctGold)', 1.6)}${trim}`);
};
export const framedBack = colour => cardBack(colour, `<rect x="5" y="5" width="90" height="150" rx="5" fill="none" stroke="url(#ctGold)" stroke-width="2"/><path d="${s4(50, 27, 9)}${s4(50, 133, 9)}" fill="url(#ctStar)"/>`);

// ---- The Daily Fortune's nine cards, each 100 by 134. ----
const ground = (far, near) => `<path d="M0 100Q18 84 36 96T70 92T100 98V134H0Z" fill="${far}"/><path d="M0 110Q28 98 52 107T100 108V134H0Z" fill="${near}"/>`;
const pool = '<ellipse cx="50" cy="121" rx="36" ry="9" fill="#5fc4ff"/><ellipse cx="50" cy="120" rx="30" ry="6" fill="#a9e6ff"/><path d="M42 119h16M46 123h9" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>';
const STARRY = [[17, 22, 4], [84, 26, 4.6], [13, 62, 3], [89, 64, 3.4], [30, 10, 2.6], [70, 9, 2.8]];
const tower = x => inked(`M${x - 9} 112V72H${x - 11}V60H${x - 6}V65H${x - 2.5}V60H${x + 2.5}V65H${x + 6}V60H${x + 11}V72H${x + 9}V112Z`, '#7a6bb8') + inked(`M${x - 3} 88V82A3 3 0 0 1 ${x + 3} 82V88Z`, '#ffd977', 1.6);
const pillar = (x, fill) => inked(`M${x - 6} 116V34H${x + 6}V116Z`, fill) + inked(`M${x - 9} 34V26H${x + 9}V34ZM${x - 9} 124V116H${x + 9}V124Z`, 'url(#ctGold)');
const wreath = Array.from({ length: 22 }, (_, i) => {
  const a = i * 360 / 22 + 8, [x, y] = pol(0, 0, 1, a), [px, py] = [50 + x * 35, 62 + y * 46];
  return `<ellipse cx="${r2(px)}" cy="${r2(py)}" rx="4.4" ry="9" transform="rotate(${r2(a + 62)} ${r2(px)} ${r2(py)})" fill="${i % 2 ? '#3fc46f' : '#8fe06a'}" stroke="#0b3d2e" stroke-width="1.8"/>`;
}).join('');
const cloud = (x, y) => inked(`M${x - 13} ${y + 5}Q${x - 17} ${y - 3} ${x - 8} ${y - 4}Q${x - 4} ${y - 12} ${x + 3} ${y - 6}Q${x + 11} ${y - 8} ${x + 11} ${y - 1}Q${x + 17} ${y + 5} ${x + 9} ${y + 5}Z`, '#dff3ff', 1.8, '#123a78');

// sky: a paint above. art: what is behind the pieces. pieces: [piece, x, y, width], in % of the picture.
export const ARCANA = {
  'The Star': { num: 'XVII', sky: 'ctDusk', art: `${halo(50, 50, 46)}<path d="${rays(50, 50, 20, 20, 100, 3)}" fill="#fff" opacity=".1"/>${glints(STARRY)}${ground('#4b1f86', '#2c1160')}${pool}${starArt(50, 50, 23)}`, pieces: [['crystal', 17, 83, 22], ['crystal', 83, 83, 22]] },
  'The Moon': { num: 'XVIII', sky: 'ctNight', art: `${halo(50, 46, 48)}${glints(STARRY)}${ground('#3d2a8c', '#22145c')}${tower(16)}${tower(84)}<path d="M34 134C62 124 34 118 49 106H51C48 117 78 122 62 134Z" fill="#b9a2f5"/>`, pieces: [['moon', 50, 35, 70]] },
  'The Sun': { num: 'XIX', sky: 'ctDawn', art: `<path d="${rays(50, 50, 16, 0, 120, 5)}" fill="#fff" opacity=".28"/><g class="ct-turn">${inked(`M${Array.from({ length: 32 }, (_, i) => pol(50, 50, i % 2 ? 27 : i % 4 ? 35 : 41, i * 11.25).join(' ')).join('L')}Z`, 'url(#ctStar)')}</g>${inked(circ(50, 50, 24), 'url(#ctStar)')}
<ellipse cx="42" cy="38" rx="7" ry="3.6" transform="rotate(-35 42 38)" fill="#fff" opacity=".8"/><path d="M37 49q4 4 8 0M55 49q4 4 8 0M43 58q7 6 14 0" fill="none" stroke="#7a3a08" stroke-width="2.4" stroke-linecap="round"/><path d="${circ(37, 56, 3)}${circ(63, 56, 3)}" fill="#ff7a5c" opacity=".75"/>${ground('#5cbf5a', '#2d8f55')}`, pieces: [['mushroom', 19, 82, 27], ['mushroom', 81, 82, 27]] },
  'The Magician': { num: 'I', sky: 'ctVelvet', art: `${halo(56, 40, 44)}<path d="M50 26C42 14 28 16 28 26S42 38 50 26S72 14 72 26S58 38 50 26Z" fill="none" stroke="${EDGE}" stroke-width="8"/><path d="M50 26C42 14 28 16 28 26S42 38 50 26S72 14 72 26S58 38 50 26Z" fill="none" stroke="url(#ctStar)" stroke-width="4.4"/>
<path d="M34 84L58 52" stroke="${EDGE}" stroke-width="8" stroke-linecap="round"/><path d="M34 84L58 52" stroke="#fff3cf" stroke-width="4" stroke-linecap="round"/>${starArt(61, 49, 8)}${glints([[78, 46, 4], [70, 66, 3], [42, 46, 3], [18, 56, 3.4]])}${inked('M-4 108H104V136H-4Z', '#6b2f9c')}${inked('M-4 102H104V111H-4Z', 'url(#ctGold)')}`, pieces: [['potion', 19, 69, 30], ['crystal', 50, 72, 27], ['candle', 81, 70, 32]] },
  'Wheel of Fortune': { num: 'X', sky: 'ctDeep', art: `${halo(50, 66, 60)}${cloud(20, 18)}${cloud(80, 22)}${cloud(18, 122)}${cloud(82, 120)}${inked(circ(50, 66, 42), 'url(#ctGold)', 3)}${inked(circ(50, 66, 36), '#43188c')}<path d="${rays(50, 66, 6, 8, 36, 2.6)}" fill="url(#ctStar)" stroke="${EDGE}" stroke-width="1.4"/>${inked(circ(50, 66, 11), 'url(#ctGold)')}${starArt(50, 66, 5)}${inked('M43 14H57L50 28Z', '#ff5d7e')}`,
    pieces: ['moon', 'crystal', 'potion', 'mushroom', 'candle', 'eye'].map((kind, i) => { const [x, y] = pol(50, 49.3, 25, i * 60 + 30); return [kind, x, 49.3 + (y - 49.3) / 1.34, 21]; }) },
  'The High Priestess': { num: 'II', sky: 'ctNight', art: `${halo(50, 48, 52)}${glints([[50, 12, 5], [34, 20, 3], [66, 20, 3], [30, 84, 3], [70, 84, 3]])}${ground('#51309c', '#2c1160')}${pillar(13, '#2b2350')}${pillar(87, '#fbeecb')}`, pieces: [['eye', 50, 34, 48], ['owl', 50, 77, 40]] },
  'The Empress': { num: 'III', sky: 'ctMeadow', art: `<path d="${rays(50, 56, 16, 0, 120, 5)}" fill="#fff" opacity=".22"/>${halo(50, 56, 46)}${ground('#5cbf5a', '#2d8f55')}${inked(heart(50, 64, 50), '#e5283f', 3.4)}<path d="${heart(50, 64, 38)}" fill="none" stroke="#ff9aa6" stroke-width="2"/><ellipse cx="35" cy="54" rx="7" ry="4" transform="rotate(-40 35 54)" fill="#fff" opacity=".75"/>
${inked('M33 38L29 16L41 26L50 11L59 26L71 16L67 38Z', 'url(#ctStar)', 3)}<path d="${circ(50, 31, 3)}${circ(40, 32, 2)}${circ(60, 32, 2)}" fill="#d8324e"/>`, pieces: [['mushroom', 18, 82, 30], ['mushroom', 82, 82, 30]] },
  'The Lovers': { num: 'VI', sky: 'ctDusk', art: `<path d="${rays(50, 38, 18, 0, 120, 4)}" fill="#fff" opacity=".14"/>${halo(50, 38, 44)}${glints(STARRY)}${ground('#8a3a9c', '#571f7c')}${inked(heart(50, 40, 40), '#ff5d7e', 3)}<ellipse cx="38" cy="32" rx="6" ry="3.4" transform="rotate(-40 38 32)" fill="#fff" opacity=".8"/>`, pieces: [['cat', 29, 72, 42], ['owl', 71, 72, 42]] },
  'The World': { num: 'XXI', sky: 'ctDeep', art: `${halo(50, 62, 58)}${wreath}${starArt(14, 15, 8)}${starArt(86, 15, 8)}${starArt(14, 118, 8)}${starArt(86, 118, 8)}`, pieces: [['prism', 50, 46, 46]] },
};
export const arcanaArt = name => svg(100, 134, `<rect width="100" height="134" fill="url(#${ARCANA[name].sky})"/>${ARCANA[name].art}`);
