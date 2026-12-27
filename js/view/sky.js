// The night sky behind every screen: seeded stars, a few of them twinkling,
// and a hazy moon. Drawn once as an svg, so it costs nothing per frame.
import { circ, r2, rng } from './art/draw.js';
import { painted } from './dom.js';

const WIDTH = 390, HEIGHT = 844, STILL = 90, TWINKLING = 12;

export function createSky() {
  const random = rng(1313), spot = size => [r2(random() * WIDTH), r2(random() * HEIGHT), r2(size * (0.4 + random() * 0.8))];
  const still = Array.from({ length: STILL }, () => circ(...spot(0.9))).join('');
  const twinkling = Array.from({ length: TWINKLING }, (_, i) => {
    const [x, y, r] = spot(1.5);
    return `<circle class="twinkle" style="animation-delay:${-i * 0.9}s" cx="${x}" cy="${y}" r="${r}"/>`;
  }).join('');
  return painted('div', 'sky', `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMin slice">
<defs><radialGradient id="skyMoon"><stop offset="0" stop-color="#fff2c4" stop-opacity=".22"/><stop offset=".35" stop-color="#b9a5e8" stop-opacity=".12"/><stop offset="1" stop-color="#b9a5e8" stop-opacity="0"/></radialGradient>
<radialGradient id="skyMist"><stop offset="0" stop-color="#7a4bc0" stop-opacity=".28"/><stop offset="1" stop-color="#7a4bc0" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="70" cy="560" rx="240" ry="170" fill="url(#skyMist)"/><ellipse cx="350" cy="760" rx="230" ry="190" fill="url(#skyMist)"/><circle cx="330" cy="90" r="190" fill="url(#skyMoon)"/>
<path class="stars-still" d="${still}"/>${twinkling}</svg>`);
}
