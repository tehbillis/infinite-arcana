// The painting on the game's tarot cards: rooms of rays, golden stars, the card
// back. The 22 cards themselves are in arcana.js. The board's own pieces are laid
// over these by js/view/card.js. Painted as the pieces are: a dark edge, a body
// lit from the upper left and a bright highlight.
import { circ, pol, r2, s4, s5 } from './draw.js';

export const EDGE = '#3d1d08', PLUM = '#2a0f22';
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

export const svg = (w, h, inside, className = '') => `<svg class="ct-art ${className}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inside}</svg>`;
export const rays = (x, y, n, from, to, half) => `M${Array.from({ length: n }, (_, i) => {
  const at = i * 360 / n;
  return [pol(x, y, from, at - half), pol(x, y, to, at - half), pol(x, y, to, at + half), pol(x, y, from, at + half)].map(p => p.join(' ')).join('L');
}).join('ZM')}Z`;
export const inked = (d, fill, width = 2.4, edge = EDGE) => `<path d="${d}" fill="${fill}" stroke="${edge}" stroke-width="${width}" stroke-linejoin="round"/>`;
export const halo = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#ctHalo)"/>`;
export const glints = spots => `<path fill="#fff6d0" d="${spots.map(([x, y, r]) => s4(x, y, r, r * 0.26)).join('')}"/>`;

// A fat golden star.
export const starArt = (x, y, r) => `<g stroke-linejoin="round"><path d="${s5(x, y, r, r * 0.52)}" fill="#4a2806" stroke="#4a2806" stroke-width="${r2(r * 0.42)}"/><path d="${s5(x, y, r, r * 0.52)}" fill="url(#ctStar)" stroke="url(#ctStar)" stroke-width="${r2(r * 0.2)}"/>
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
