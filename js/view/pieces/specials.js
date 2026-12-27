// Comets, the Moon Bomb and the Prism. White-gold and spectral, with no
// colour of their own, because they work with any piece.
import { body, dot, glow, star } from './paint.js';

const GOLD = { light: '#fffbe2', base: '#ffdd7a', dark: '#f7b23c', line: '#5a2c08', shade: 'rgba(200, 110, 0, 0.25)' };
const GOLD_DEEP = { light: '#ffd873', base: '#ff9a3a', dark: '#f0641e', line: '#5a1c08', shade: 'rgba(160, 30, 0, 0.25)' };
const SPECTRUM = ['#ff5f7e', '#ffa14a', '#ffe14d', '#54e69a', '#4cc0ff', '#a970ff', '#ff5f7e'];

// The tails point along the line it will clear.
function comet(ctx, angle) {
  dot(ctx, 0, 0, 50, glow(ctx, 0, 0, 50, 'rgba(255, 226, 130, 0.6)', 'rgba(255, 190, 80, 0)'));
  ctx.save();
  ctx.rotate(angle);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    body(ctx, 'M48 0L31 -19V-10Q14 -13 2 -22V22Q14 13 31 10V19Z', GOLD_DEEP);
    ctx.restore();
  }
  ctx.restore();
  body(ctx, 'M0 -34L9 -12L33 -10L15 5L21 28L0 15L-21 28L-15 5L-33 -10L-9 -12Z', GOLD);
  star(ctx, 4, 13, 3.4);
  ctx.fillStyle = '#fff';
  ctx.fill();
}

export const SPECIAL_ART = {
  cometRow: ctx => comet(ctx, 0),
  cometCol: ctx => comet(ctx, Math.PI / 2),

  // A full moon in a dark orb, ringed by its phases.
  bomb(ctx) {
    dot(ctx, 0, 0, 50, glow(ctx, 0, 0, 50, 'rgba(255, 236, 170, 0.85)', 'rgba(255, 210, 120, 0)'));
    body(ctx, 'M-43 0A43 43 0 1 1 43 0A43 43 0 1 1 -43 0Z', { light: '#5a4694', base: '#2f2260', dark: '#1a1038', line: '#f2b94a' });
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      dot(ctx, 35 * Math.cos(a), 35 * Math.sin(a), i % 2 ? 2.6 : 4, '#ffe9a6');
    }
    body(ctx, 'M-25 0A25 25 0 1 1 25 0A25 25 0 1 1 -25 0Z', { light: '#fffef2', base: '#ffefb0', dark: '#f0bd55', line: '#8a5312', shade: 'rgba(190, 110, 20, 0.3)' }, () => {
      for (const [x, y, r] of [[-8, -5, 6], [9, 4, 7.4], [-5, 13, 4.4], [9, -12, 3.4]]) dot(ctx, x, y, r, 'rgba(196, 124, 40, 0.34)');
    });
  },

  // An eight-pointed star of every colour.
  prism(ctx) {
    dot(ctx, 0, 0, 50, glow(ctx, 0, 0, 50, 'rgba(255, 255, 255, 0.75)', 'rgba(200, 160, 255, 0)'));
    const wheel = ctx.createConicGradient(-Math.PI / 2, 0, 0);
    SPECTRUM.forEach((colour, i) => wheel.addColorStop(i / (SPECTRUM.length - 1), colour));
    star(ctx, 8, 46, 30);
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = ctx.getTransform().a * 5;
    ctx.strokeStyle = '#2b1050';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = wheel;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // Facets: every other wedge catches the light.
    for (let i = 0; i < 16; i += 2) {
      const at = k => [(k % 2 ? 30 : 46) * Math.cos((k * Math.PI) / 8 - Math.PI / 2), (k % 2 ? 30 : 46) * Math.sin((k * Math.PI) / 8 - Math.PI / 2)];
      ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(...at(i));
      ctx.lineTo(...at(i + 1));
      ctx.fill();
    }
    dot(ctx, 0, 0, 24, glow(ctx, 0, 0, 24, '#ffffff', 'rgba(255, 255, 255, 0.85)', 'rgba(255, 255, 255, 0)'));
    star(ctx, 4, 20, 4.6);
    ctx.fillStyle = '#fff';
    ctx.fill();
  },
};
