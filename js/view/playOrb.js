// The Play button's picture: the board's pieces drifting in a crystal ball,
// round a moon that fills as the chapter nears its Full Moon. Styled in
// css/playButton.css.
import { uniq, moon } from './art/draw.js';
import { artIcon } from './artIcon.js';
import { el, painted } from './dom.js';
import { ALTAR, paintAltar, paintGlass, paintRosette, paintSparkle } from './pieces/altar.js';

const DRIFTING = ['potion', 'eye', 'candle', 'crystal', 'mushroom']; // the moon is in the middle
const WIDEST = 430; // CSS pixels; matches css/playButton.css
const SPARKLES = [[128, 62, 5], [236, 74, 4], [150, 150, 4], [214, 146, 5.5], [180, 34, 4], [118, 104, 3]];

// A canvas `width` CSS pixels wide, painted in a box of w by h.
function picture(className, { w, h }, width, paint) {
  const canvas = el('canvas', { class: className, 'aria-hidden': 'true' }), scale = (width / w) * Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  paint(ctx);
  return canvas;
}

const drifting = (kind, i) => el('span', { class: 'orb-piece', style: { '--turn': `${(i * 360) / DRIFTING.length}deg` } }, el('span', {}, artIcon({ kind }, 56)));

// fullness: how much of the moon is lit, 0 to 1.
export function playOrb(fullness) {
  return [
    el('span', { class: 'orb-halo' }),
    picture('orb-layer', ALTAR, WIDEST, paintAltar),
    el('span', { class: 'orb-ball', 'aria-hidden': 'true' },
      picture('orb-sparkles', ALTAR, WIDEST, ctx => SPARKLES.forEach(at => paintSparkle(ctx, ...at))),
      painted('span', 'orb-moon', uniq(`<svg viewBox="0 0 64 64">${moon(32, 32, 30, fullness)}</svg>`)),
      el('span', { class: 'orb-swirl' }, DRIFTING.map(drifting)),
      el('span', { class: 'orb-flash' })),
    picture('orb-layer', ALTAR, WIDEST, paintGlass),
  ];
}

export const rosette = () => picture('orb-rosette-art', { w: 108, h: 112 }, 88, ctx => {
  ctx.translate(54, 54);
  paintRosette(ctx);
});
