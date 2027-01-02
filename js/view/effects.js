// Everything that flashes over the board: particles, rings, beams, words and
// shake. Positions are in cells. Particles are reused, never re-created.
import { FEEL, PARTICLES } from '../config.js';
import { drawFlight } from './flight.js';
import { prefersLessMotion } from './motion.js';

const PARTICLE_GRAVITY = 9, PARTICLE_DRAG = 0.985;
const RING_LIFE = 380, BEAM_LIFE = 340, WORDS_LIFE = 1100, GLEAM_LIFE = 900;

export function createEffects() {
  const particles = Array.from({ length: PARTICLES.max }, () => ({ life: 0 }));
  let nextParticle = 0;
  let rings = [], beams = [], words = [], flights = [], gleams = [];
  let shake = 0;

  const fade = (list, dt) => list.filter(item => (item.age += dt) < item.life);

  return {
    burst(x, y, colour, count) {
      if (prefersLessMotion()) return;
      for (let n = 0; n < count; n++) {
        const p = particles[nextParticle];
        nextParticle = (nextParticle + 1) % particles.length;
        const angle = Math.random() * Math.PI * 2, speed = 1.5 + Math.random() * 4.5;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed - 1.5;
        p.size = 0.12 + Math.random() * 0.2;
        p.colour = colour;
        p.full = p.life = PARTICLES.life * (0.6 + Math.random() * 0.4);
      }
    },
    ring(x, y, colour, reach) { rings.push({ x, y, colour, reach, age: 0, life: RING_LIFE }); },
    beam(x, y, colour, { across, length, width = 1 }) { beams.push({ x, y, colour, across, length, width, age: 0, life: BEAM_LIFE }); },
    // A soft light that swells and dies away.
    gleam(x, y, colour, reach) { gleams.push({ x, y, colour, reach, age: 0, life: GLEAM_LIFE }); },
    // A raven from one place to another. carries: the special it takes along.
    fly(from, to, life, carries) { flights.push({ from, to, carries, age: 0, life }); },
    endFlights() { flights = []; },
    // One line of praise at a time, so a long cascade doesn't pile them up.
    say(text, x, y) { words = [{ text, x, y, age: 0, life: WORDS_LIFE }]; },
    shake(amount) {
      if (!prefersLessMotion()) shake = Math.min(FEEL.shakeMax, Math.max(shake, amount));
    },

    update(dt) {
      const seconds = dt / 1000;
      for (const p of particles) {
        if (p.life <= 0) continue;
        p.life -= dt;
        p.vx *= PARTICLE_DRAG;
        p.vy = p.vy * PARTICLE_DRAG + PARTICLE_GRAVITY * seconds;
        p.x += p.vx * seconds;
        p.y += p.vy * seconds;
      }
      rings = fade(rings, dt);
      beams = fade(beams, dt);
      gleams = fade(gleams, dt);
      words = fade(words, dt);
      flights = fade(flights, dt);
      shake = Math.max(0, shake - (FEEL.shakeMax * dt) / FEEL.shakeFade);
    },

    shakeOffset: () => (shake ? [(Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake] : [0, 0]),

    // `ctx` has the board's corner as its origin and `cell` pixels to a cell.
    draw(ctx, cell, cols, sprites, theme) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const g of gleams) drawGleam(ctx, cell, g, sprites);
      for (const b of beams) drawBeam(ctx, cell, b);
      for (const r of rings) drawRing(ctx, cell, r);
      for (const p of particles) {
        if (p.life <= 0) continue;
        const size = p.size * cell * (0.4 + 0.6 * (p.life / p.full)) * 2;
        ctx.globalAlpha = Math.min(1, (p.life / p.full) * 1.6);
        ctx.drawImage(sprites.glow(p.colour), p.x * cell - size / 2, p.y * cell - size / 2, size, size);
      }
      ctx.restore();
      for (const flight of flights) drawFlight(ctx, cell, flight, sprites);
      for (const w of words) drawWords(ctx, cell, cols, w, theme);
    },
  };
}

function drawBeam(ctx, cell, { x, y, colour, across, length, width, age, life }) {
  const t = age / life, reach = length * cell * Math.min(1, t * 3), thick = width * cell * 0.7 * (1 - t);
  const [left, top, w, h] = across
    ? [x * cell - reach, y * cell - thick / 2, reach * 2, thick]
    : [x * cell - thick / 2, y * cell - reach, thick, reach * 2];
  ctx.globalAlpha = (1 - t) * 0.8;
  ctx.fillStyle = colour;
  ctx.fillRect(left, top, w, h);
  ctx.fillStyle = '#fff';
  if (across) ctx.fillRect(left, y * cell - thick / 6, w, thick / 3);
  else ctx.fillRect(x * cell - thick / 6, top, thick / 3, h);
}

function drawGleam(ctx, cell, { x, y, colour, reach, age, life }, sprites) {
  const light = Math.sin((age / life) ** 0.6 * Math.PI), size = reach * 2 * cell * (prefersLessMotion() ? 1 : 0.6 + light * 0.4);
  ctx.globalAlpha = light * 0.45;
  ctx.drawImage(sprites.glow(colour), x * cell - size / 2, y * cell - size / 2, size, size);
}

function drawRing(ctx, cell, { x, y, colour, reach, age, life }) {
  const t = age / life;
  ctx.globalAlpha = 1 - t;
  ctx.strokeStyle = colour;
  ctx.lineWidth = cell * 0.35 * (1 - t);
  ctx.beginPath();
  ctx.arc(x * cell, y * cell, reach * cell * (1 - (1 - t) ** 3), 0, Math.PI * 2);
  ctx.stroke();
}

function drawWords(ctx, cell, cols, { text, x, y, age, life }, theme) {
  const t = age / life;
  const pop = prefersLessMotion() ? 1 : Math.min(1, 0.6 + t * 4);
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1 - t) * 2.5);
  ctx.font = `${Math.round(cell * 0.95)}px ${theme.display}`;
  // Long words shrink to the board, and none run off its sides.
  const room = cols * cell, wide = ctx.measureText(text).width + cell * 0.2, fit = Math.min(1, room / wide);
  const half = (wide * fit) / 2;
  ctx.translate(Math.max(half, Math.min(room - half, x * cell)), y * cell - (prefersLessMotion() ? 0 : t * cell * 0.6));
  ctx.scale(pop * fit, pop * fit);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = cell * 0.2;
  ctx.strokeStyle = theme.outline;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = theme.moonlight;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
