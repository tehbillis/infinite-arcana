// Plays the events from play() back as animation, sound and touch. It decides
// how things look and when, never what happens.
import { FEEL, PARTICLES, PRAISE } from '../config.js';
import { colOf, rowOf } from '../core/board.js';
import { blastTimes } from './blastTimes.js';
import { ease } from './timeline.js';
import { prefersLessMotion } from './motion.js';

const speedAt = step => Math.min(FEEL.cascadeSpeedMax, 1 + FEEL.cascadeSpeedup * (step - 1));
const isPair = effect => effect.includes('+');

// Events that join the falls already under way instead of waiting for them.
const FALL_TOGETHER = ['fell', 'spawned'];

// What each blast looks like: beams [across, width in cells] and a ring's reach.
const BLAST_LOOKS = {
  cometRow: { beams: [[true, 1]] },
  cometCol: { beams: [[false, 1]] },
  bomb: { ring: 2 },
  prism: { sparkleEach: true },
  'comet+comet': { beams: [[true, 1], [false, 1]] },
  'bomb+comet': { beams: [[true, 3], [false, 3]] },
  'bomb+bomb': { ring: 3.6 },
  'prism+prism': { ring: 9 },
};

export function createPlayback({ view, timeline, effects, sound, haptics, onEvent }) {
  const { tween } = timeline;
  let speed = 1;
  let landing = []; // falls in progress, waited for before the next step

  const glide = (actor, x, y, duration, curve = ease.inOut) => {
    const fromX = actor.x, fromY = actor.y;
    return tween({ duration, ease: curve, update(t) {
      actor.x = fromX + (x - fromX) * t;
      actor.y = fromY + (y - fromY) * t;
    } });
  };

  // Start from wherever the finger had pulled it to.
  const release = actor => {
    actor.x += actor.dx;
    actor.y += actor.dy;
    actor.dx = actor.dy = 0;
    actor.held = false;
  };

  function squash(actor) {
    if (prefersLessMotion()) return;
    tween({ duration: FEEL.squash, update(t) {
      const bend = Math.sin(t * Math.PI) * FEEL.squashAmount;
      actor.sx = 1 + bend;
      actor.sy = 1 - bend;
    } });
  }

  async function fall(actor, col, row) {
    const distance = row - actor.y;
    if (prefersLessMotion()) {
      actor.x = col;
      actor.y = row;
      await tween({ duration: FEEL.fade, update(t) { actor.alpha = t; } });
      return;
    }
    const duration = Math.sqrt((2 * distance) / FEEL.gravity) * 1000 / speed;
    await glide(actor, col, row, duration, ease.in);
    squash(actor);
  }

  function burst(cell, step) {
    const [x, y] = view.centreOf(cell.index);
    const count = Math.min(PARTICLES.perPieceMax, PARTICLES.perPiece + PARTICLES.perStep * (step - 1));
    effects.burst(x, y, view.colourOf(cell), count);
  }

  function showBlast(lookup, { index, effect, cells }) {
    const [x, y] = view.centreOf(index), { cols, rows } = view.size();
    const colour = view.colourOf(lookup.get(index)), look = BLAST_LOOKS[effect];
    for (const [across, width] of look.beams || []) effects.beam(x, y, colour, { across, width, length: Math.max(cols, rows) });
    if (look.ring) effects.ring(x, y, colour, look.ring);
    if (look.sparkleEach) cells.forEach(cell => effects.ring(...view.centreOf(cell), view.colourOf(lookup.get(cell)), 0.9));
    effects.shake(FEEL.shake[isPair(effect) ? 'pair' : effect]);
    sound.blast(effect);
    haptics.buzz(isPair(effect) ? 60 : 30);
  }

  async function clearCell(cell, delay, step) {
    const actor = view.actor(cell.id);
    if (!actor) return;
    if (cell.into !== null) {
      const [x, y] = view.centreOf(cell.into);
      await glide(actor, x - 0.5, y - 0.5, FEEL.gather / speed, ease.in);
    } else {
      let burstYet = false;
      await tween({ delay, duration: FEEL.clear / speed, update(t) {
        if (!burstYet) {
          burstYet = true;
          burst(cell, step);
        }
        // A quick swell, then gone.
        actor.scale = t < 0.3 ? 1 + t * 0.7 : 1.21 * (1 - (t - 0.3) / 0.7);
        actor.alpha = Math.min(1, (1 - t) * 2);
      } });
    }
    view.remove(cell.id);
  }

  function praise(step, cells) {
    const words = PRAISE[Math.min(step, PRAISE.length - 1)];
    if (!words) return;
    const [x, y] = view.centreOf(cells[Math.floor(cells.length / 2)].index);
    const { cols } = view.size();
    effects.say(words, Math.min(cols - 2, Math.max(2, x)), Math.max(1, y));
  }

  const handlers = {
    async swapped({ a, b }, board) {
      const { before, after } = board;
      const [one, two] = [a, b].map(i => view.actor(before.pieces[i].id));
      [one, two].forEach(release);
      sound.swap();
      await Promise.all([
        glide(one, colOf(after, b), rowOf(after, b), FEEL.swap),
        glide(two, colOf(after, a), rowOf(after, a), FEEL.swap),
      ]);
    },

    async rejected({ a, b }, board) {
      const { before } = board;
      const [one, two] = [a, b].map(i => view.actor(before.pieces[i].id));
      [one, two].forEach(release);
      sound.reject();
      haptics.buzz(12);
      const reach = prefersLessMotion() ? 0.12 : 0.5;
      const across = (colOf(before, b) - colOf(before, a)) * reach, down = (rowOf(before, b) - rowOf(before, a)) * reach;
      const home = [a, b].map(i => [colOf(before, i), rowOf(before, i)]);
      await Promise.all([glide(one, home[0][0] + across, home[0][1] + down, FEEL.swap * 0.7), glide(two, home[1][0] - across, home[1][1] - down, FEEL.swap * 0.7)]);
      await Promise.all([glide(one, ...home[0], FEEL.swap), glide(two, ...home[1], FEEL.swap)]);
    },

    async transformed({ pieces }) {
      sound.transform();
      await Promise.all(pieces.map(({ piece }, n) => {
        const actor = view.actor(piece.id);
        return tween({ delay: Math.min(n * 18, FEEL.transform / 2), duration: FEEL.transform / 2, update(t) {
          if (t > 0.5) actor.piece = piece;
          actor.scale = 1 + Math.sin(t * Math.PI) * 0.3;
        } });
      }));
    },

    async cleared(event) {
      const { step, cells, blasts } = event;
      speed = speedAt(step);
      const byIndex = new Map(cells.map(cell => [cell.index, cell]));
      const { cellTimes, blastStarts } = blastTimes(event, view.size().cols);

      sound.clear(step, cells.length);
      haptics.buzz(8 + Math.min(step, 6) * 3);
      praise(step, cells);
      const shows = blasts.map((blast, n) => {
        const actor = view.actor(byIndex.get(blast.index)?.id);
        const swell = actor && tween({
          delay: (blastStarts[n] - FEEL.fuse) / speed, duration: FEEL.fuse / speed,
          update(t) { actor.scale = 1 + t * 0.25; },
        });
        return [swell, tween({ delay: blastStarts[n] / speed, duration: 0, update: () => showBlast(byIndex, blast) })];
      });
      await Promise.all([...shows.flat(), ...cells.map(cell => clearCell(cell, cellTimes.get(cell.index) / speed, step))]);
    },

    // The new special appears as the pieces above start to fall.
    made({ pieces }, board) {
      sound.made();
      haptics.buzz(20);
      landing.push(...pieces.map(({ index, piece }) => {
        const actor = view.put(piece, colOf(board.after, index), rowOf(board.after, index));
        effects.ring(...view.centreOf(index), view.colourOf(piece), 1.1);
        return tween({ duration: FEEL.appear / speed, ease: ease.back, update(t) { actor.scale = 0.4 + 0.6 * t; } });
      }));
    },

    fell({ falls }, board) {
      landing.push(...falls.map(({ id, to }) => fall(view.actor(id), colOf(board.after, to), rowOf(board.after, to))));
    },

    spawned({ pieces }, board) {
      landing.push(...pieces.map(({ piece, to, height }) => {
        const actor = view.put(piece, colOf(board.after, to), -height);
        return fall(actor, colOf(board.after, to), rowOf(board.after, to));
      }));
    },

    async shuffled({ pieces }, board) {
      sound.shuffle();
      const staying = new Set(pieces.map(({ piece }) => piece.id));
      const old = board.shownIds().filter(id => !staying.has(id));
      old.forEach(view.remove);
      effects.say('The cards are reshuffled', view.size().cols / 2, view.size().rows / 2);
      await Promise.all(pieces.map(({ index, piece }) => {
        const col = colOf(board.after, index), row = rowOf(board.after, index);
        const actor = view.actor(piece.id) || view.put(piece, col, row);
        return glide(actor, col, row, prefersLessMotion() ? FEEL.fade : FEEL.shuffle);
      }));
    },
  };

  async function land() {
    if (!landing.length) return;
    const falls = landing;
    landing = [];
    await Promise.all(falls);
    sound.land();
  }

  return {
    // `before` and `after` are the states either side of these events.
    async run(events, before, after) {
      const board = { before, after, shownIds: () => shown(before, events) };
      speed = 1;
      try {
        for (const event of events) {
          if (!FALL_TOGETHER.includes(event.type)) await land();
          onEvent(event);
          await handlers[event.type]?.(event, board);
        }
      } catch (error) {
        // Show the true board rather than freeze on a broken animation.
        console.error('An animation failed; showing the board as it stands.', error);
        landing = [];
        view.sync(after);
      }
    },
    wiggle(id, dx, dy) {
      const actor = view.actor(id);
      if (!actor) return;
      if (prefersLessMotion()) {
        tween({ duration: FEEL.hintWiggle, update(t) { actor.held = t < 1; } });
        return;
      }
      tween({ duration: FEEL.hintWiggle, update(t) {
        if (actor.held) return; // the player has taken hold of it
        const sway = Math.sin(t * Math.PI * 4) * (1 - t) * 0.14;
        actor.dx = t < 1 ? dx * Math.abs(sway) : 0;
        actor.dy = t < 1 ? dy * Math.abs(sway) : 0;
        actor.turn = t < 1 ? sway : 0;
      } });
    },
  };
}

// Ids of every piece that has been on screen since `before`.
function shown(before, events) {
  const ids = before.pieces.filter(Boolean).map(piece => piece.id);
  for (const event of events) if (event.type === 'made' || event.type === 'spawned') ids.push(...event.pieces.map(({ piece }) => piece.id));
  return ids;
}
