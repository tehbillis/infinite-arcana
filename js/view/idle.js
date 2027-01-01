// The small moment a special piece has now and then while it waits: a Moon Bomb
// glows, a Prism catches the light, a Raven beats its wings and light runs along
// a Comet. About as often as the moonbeams sweep (lanes.js).
import { IDLE } from '../config.js';
import { WING_BEAT } from './sprites.js';

let scratch = null; // made when first needed

const swell = t => Math.sin(t * Math.PI) ** 2;
const stamp = (ctx, picture, size, x = 0, y = 0) => ctx.drawImage(picture, x - size / 2, y - size / 2, size, size);

// The piece with a band of light crossing it. heading: which way the band goes.
function sheen(sprite, t, heading) {
  scratch ||= document.createElement('canvas');
  const { width } = sprite, g = scratch.getContext('2d'), at = (t * 2 - 1) * width;
  scratch.width = scratch.height = width; // which also wipes it
  g.drawImage(sprite, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.translate(width / 2, width / 2);
  g.rotate(heading);
  const light = g.createLinearGradient(at - width * IDLE.band, 0, at + width * IDLE.band, 0);
  for (const [stop, alpha] of [[0, 0], [0.5, IDLE.shine], [1, 0]]) light.addColorStop(stop, `rgba(255, 255, 255, ${alpha})`);
  g.fillStyle = light;
  g.fillRect(-width, -width, width * 2, width * 2);
  return scratch;
}

function twinkle(ctx, x, y, size) {
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  for (let n = 0; n < 8; n++) {
    const reach = n % 2 ? size * 0.18 : size, angle = n * Math.PI / 4;
    ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  ctx.fill();
}

const MOMENTS = {
  // Two slow breaths of light.
  bomb(ctx, cell, t, { sprite, sprites, theme }) {
    const breath = swell((t * 2) % 1);
    ctx.save();
    ctx.globalAlpha *= breath;
    stamp(ctx, sprites.glow(theme.moonlight), cell * (1.25 + breath * 0.4));
    ctx.restore();
    stamp(ctx, sprite, cell * (1 + breath * 0.06));
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= breath * 0.25;
    stamp(ctx, sprites.glow(theme.moonlight), cell * 0.8);
  },
  // Light slides across it, and glints at the edge it leaves by.
  prism(ctx, cell, t, { sprite }) {
    stamp(ctx, sheen(sprite, Math.min(1, t * 1.5), Math.PI / 4), cell);
    twinkle(ctx, cell * 0.24, cell * -0.24, cell * 0.24 * swell(Math.max(0, t * 1.8 - 0.8)));
  },
  // A little hop, wings going.
  raven(ctx, cell, t, { sprites }) {
    const last = WING_BEAT.length - 1, step = Math.floor(t * IDLE.wingBeats * last * 2) % (last * 2);
    stamp(ctx, sprites.raven(step > last ? last * 2 - step : step), cell, 0, -swell(t) * cell * 0.07);
  },
  cometRow: (ctx, cell, t, { sprite }) => stamp(ctx, sheen(sprite, (t * 2) % 1, 0), cell, swell((t * 2) % 1) * cell * 0.04, 0),
  cometCol: (ctx, cell, t, { sprite }) => stamp(ctx, sheen(sprite, (t * 2) % 1, Math.PI / 2), cell, 0, swell((t * 2) % 1) * cell * 0.04),
};

// Draws a special piece part way through its moment, centred on the origin.
export function drawMoment(ctx, cell, special, t, art) {
  ctx.save();
  MOMENTS[special](ctx, cell, t, art);
  ctx.restore();
}
