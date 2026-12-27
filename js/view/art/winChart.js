// The star chart on the victory screen: the chapter's constellation with three
// of its stars as the level's three. Each lights in turn, with a line of light
// drawn to it from the last. Styled in css/level.css. From Infinite Bubble.
import { CONSTELLATIONS } from './constellations.js';
import { r2, s4, s5, uniq } from './draw.js';

const W = 220, H = 100, PAD = 15, STAR = 11;
const LEG = 330; // ms for the line of light to arrive

// The longest walk through a constellation's lines, read left to right. Its
// ends and middle are the three stars; the walk between them is the light.
function longestWalk({ stars, lines }) {
  const beside = stars.map(() => []);
  for (const [a, b] of lines) {
    beside[a].push(b);
    beside[b].push(a);
  }
  let best = [];
  const walk = path => {
    if (path.length > best.length) best = path;
    for (const next of beside[path.at(-1)]) if (!path.includes(next)) walk([...path, next]);
  };
  stars.forEach((_, i) => walk([i]));
  return stars[best[0]][0] > stars[best.at(-1)][0] ? best.toReversed() : best;
}

export function winChart(sign) {
  const shape = CONSTELLATIONS[sign.toLowerCase()], walk = longestWalk(shape), middle = Math.floor((walk.length - 1) / 2);
  const picks = [walk[0], walk[middle], walk.at(-1)], legs = [walk.slice(0, middle + 1), walk.slice(middle)];
  const xs = shape.stars.map(([x]) => x), ys = shape.stars.map(([, y]) => y);
  const left = Math.min(...xs), top = Math.min(...ys), wide = Math.max(...xs) - left, high = Math.max(...ys) - top;
  const scale = Math.min((W - PAD * 2) / wide, (H - PAD * 2) / high);
  const at = i => [r2((W - wide * scale) / 2 + (xs[i] - left) * scale), r2((H - high * scale) / 2 + (ys[i] - top) * scale)];
  const line = (a, b, attributes) => `<path ${attributes} d="M${at(a).join(' ')}L${at(b).join(' ')}"/>`;

  const faint = shape.lines.map(([a, b]) => line(a, b, 'class="c-line"')).join('');
  const light = legs.map((leg, n) => leg.slice(1).map((to, i) => line(leg[i], to, `class="c-leg" data-leg="${n + 1}" pathLength="1" style="--i:${i};--n:${leg.length - 1}"`)).join('')).join('');
  const dots = shape.stars.map((_, i) => (picks.includes(i) ? '' : `<circle class="c-dot" cx="${at(i)[0]}" cy="${at(i)[1]}" r="1.5"/>`)).join('');
  const sockets = picks.map((i, n) => {
    const sparks = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([dx, dy], k) => `<path class="c-spark" style="--dx:${r2(dx * STAR * 1.6)}px;--dy:${r2(dy * STAR * 1.6)}px;--sd:${k * 40}ms" d="${s4(0, 0, STAR * 0.3)}"/>`).join('');
    return `<g class="c-pick" data-star="${n}" transform="translate(${at(i).join(' ')})"><circle class="c-glow" r="${STAR * 2}" fill="url(#cGlow@)"/><circle class="c-socket" r="${r2(STAR * 0.75)}"/><path class="c-star" d="${s5(0, 0, STAR)}"/>${sparks}</g>`;
  }).join('');
  return uniq(`<svg class="c-sky" viewBox="0 0 ${W} ${H}"><defs><radialGradient id="cGlow@"><stop offset="0" stop-color="#fff2c4" stop-opacity=".9"/><stop offset=".35" stop-color="#d2a64a" stop-opacity=".45"/><stop offset="1" stop-color="#d2a64a" stop-opacity="0"/></radialGradient></defs>${faint}${light}${dots}${sockets}</svg>`);
}

// Star n of 0 to 2: the light sets off, and the star flares where it arrives.
export function lightStar(chart, n, atOnce) {
  const legs = chart.querySelectorAll(`[data-leg="${n}"]`);
  legs.forEach(leg => leg.classList.add('on'));
  setTimeout(() => chart.querySelector(`[data-star="${n}"]`).classList.add('lit'), atOnce || !legs.length ? 0 : LEG);
}
