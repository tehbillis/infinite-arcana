// Plays the events from play() back as animation, sound and touch. It decides
// how things look and when, never what happens.
import { FEEL, FINALE, PARTICLES, PRAISE } from '../config.js';
import { colOf, rowOf } from '../core/board.js';
import { HEADINGS, headingInto } from '../core/flow.js';
import { blastTimes, flightTime } from './blastTimes.js';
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
  broom: { beams: [[true, 1]] },
  broomDown: { beams: [[false, 1]] },
  bomb: { ring: 2 },
  prism: { sparkleEach: true },
  raven: { ring: 1.4 },
  pot: { beams: [[true, 2], [false, 2]], ring: 3, wide: true },
  'comet+comet': { beams: [[true, 1], [false, 1]] },
  'bomb+comet': { beams: [[true, 3], [false, 3]] },
  'bomb+bomb': { ring: 3.6 },
  'prism+prism': { ring: 9 },
  'comet+raven': { ring: 1.4 },
  'bomb+raven': { ring: 1.4 },
  'raven+raven': { ring: 1.8 },
};

export function createPlayback({ view, timeline, effects, sound, haptics, onEvent }) {
  const { tween } = timeline;
  let speed = 1, skipping = false;
  let landing = []; // falls in progress, waited for before the next step
  let flow = null; // as it is while the events play, which changes when the tide turns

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

  // Travel through a list of cells, gathering speed the whole way. A new piece
  // starts `outside` cells before its lane, and fades in as it enters. A piece
  // sinks into one mirror and swells out of the other, with no way in between.
  async function fall(actor, path, board, outside = 0) {
    const stops = [[actor.x, actor.y], ...path.map(i => [colOf(board, i), rowOf(board, i)])];
    if (prefersLessMotion()) {
      [actor.x, actor.y] = stops.at(-1);
      await tween({ duration: FEEL.fade, update(t) { actor.alpha = t; } });
      return;
    }
    const pairs = flow.mirrors, enters = path.map(i => pairs.some(({ into }) => into === i)); // at the end of each leg
    const legs = stops.slice(1).map(([x, y], n) => (enters[n - 1] ? 0 : Math.hypot(x - stops[n][0], y - stops[n][1])));
    const distance = legs.reduce((sum, leg) => sum + leg, 0);
    await tween({ duration: Math.sqrt((2 * distance) / FEEL.gravity) * 1000 / speed, ease: ease.in, update(t) {
      let gone = t * distance, leg = 0;
      const shown = outside ? Math.max(0, Math.min(1, gone - outside + 1)) : 1;
      if (outside) actor.alpha = shown;
      while (leg < legs.length - 1 && gone > legs[leg]) gone -= legs[leg++];
      const along = legs[leg] ? Math.min(1, gone / legs[leg]) : 1;
      actor.x = stops[leg][0] + (stops[leg + 1][0] - stops[leg][0]) * along;
      actor.y = stops[leg][1] + (stops[leg + 1][1] - stops[leg][1]) * along;
      if (!enters.includes(true)) return;
      const fromGlass = Math.min(1, enters[leg] ? legs[leg] - gone : 1, enters[leg - 1] ? 0 : 1, enters[leg - 2] ? gone : 1); // in cells
      actor.alpha = shown * fromGlass;
      actor.scale = 0.35 + 0.65 * fromGlass;
    } });
    squash(actor);
  }

  function burst(cell, step) {
    const [x, y] = view.centreOf(cell.index);
    const count = Math.min(PARTICLES.perPieceMax, PARTICLES.perPiece + PARTICLES.perStep * (step - 1));
    effects.burst(x, y, view.colourOf(cell), count);
  }

  function showBlast(lookup, { index, effect, cells }) {
    const look = BLAST_LOOKS[effect], { cols, rows } = view.size(), [x, y] = view.centreOf(index).map(at => at + (look.wide ? 0.5 : 0));
    const colour = look.wide ? view.brewColour : view.colourOf(lookup.get(index));
    for (const [across, width] of look.beams || []) effects.beam(x, y, colour, { across, width, length: Math.max(cols, rows) });
    if (look.ring) effects.ring(x, y, colour, look.ring);
    if (look.sparkleEach) cells.forEach(cell => effects.ring(...view.centreOf(cell), view.colourOf(lookup.get(cell)), 0.9));
    effects.shake(FEEL.shake[isPair(effect) ? 'pair' : effect]);
    sound.blast(effect);
    haptics.buzz(isPair(effect) ? 60 : 30);
  }

  // The ravens a blast sends off, each with what happens where it lands.
  function showFlights({ index, flights }) {
    const { cols } = view.size();
    return Promise.all(flights.map(({ to, cells, carries }) => {
      const life = flightTime(index, to, cols) / speed;
      effects.fly(view.centreOf(index), view.centreOf(to), life, carries);
      return tween({ delay: life, duration: 0, update() {
        if (carries) showBlast(new Map(), { index: to, effect: carries, cells });
        else effects.ring(...view.centreOf(to), view.colourOf(null), 1);
      } });
    }));
  }

  function breakSeal(index, layers) {
    view.setSeal(index, layers);
    effects.burst(...view.centreOf(index), view.sealColour, PARTICLES.perPiece);
    sound.crack();
  }

  // A pot takes what it is given with a gulp. When it is full, its burst comes next.
  function feedPot([first, ...rest], layers) {
    const [x, y] = view.centreOf(first).map(at => at + 0.5);
    for (const cell of [first, ...rest]) view.setBlocker(cell, layers ? { ...view.blockerAt(cell), layers } : null);
    effects.burst(x, y - 0.6, view.brewColour, PARTICLES.perPieceMax);
    if (!layers) return;
    effects.ring(x, y, view.brewColour, 1.3);
    sound.feed(layers);
    if (prefersLessMotion()) return;
    tween({ duration: FEEL.gulp, update(t) {
      const shown = view.blockerAt(first);
      if (shown?.type === 'pot') view.setBlocker(first, { ...shown, swell: t < 1 ? Math.sin(t * Math.PI) * 0.12 : 0 });
    } });
  }

  function breakBlocker({ index, type, layers, kind, cells }) {
    if (cells) return feedPot(cells, layers);
    view.setBlocker(index, layers ? { type, layers } : null);
    const isGhost = type === 'ghost';
    effects.burst(...view.centreOf(index), kind || isGhost ? view.colourOf({ kind }) : view.dustColour, PARTICLES.perPieceMax);
    if (isGhost) effects.ring(...view.centreOf(index), view.colourOf(null), 1.1);
    sound[isGhost ? 'caught' : 'crumble']();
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
    effects.say(words, x, Math.max(1, y));
  }

  async function turnInto(pieces) {
    sound.transform();
    await Promise.all(pieces.map(({ piece }, n) => {
      const actor = view.actor(piece.id);
      return tween({ delay: Math.min(n * 18, FEEL.transform / 2), duration: FEEL.transform / 2, update(t) {
        if (t > 0.5) actor.piece = piece;
        actor.scale = 1 + Math.sin(t * Math.PI) * 0.3;
      } });
    }));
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
      if (a === undefined) return sound.reject();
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

    transformed: ({ pieces }) => turnInto(pieces),
    gifted: ({ pieces }) => turnInto(pieces),

    async cleared(event) {
      const { step, cells, blasts } = event;
      speed = speedAt(step);
      const byIndex = new Map(cells.map(cell => [cell.index, cell]));
      const { cellTimes, blastStarts } = blastTimes(event, view.size().cols);

      sound.clear(step, cells.length);
      haptics.buzz(8 + Math.min(step, 6) * 3);
      if (blasts[0]?.effect === 'pot') effects.say('It bubbles over!', ...view.centreOf(blasts[0].index).map(at => at + 0.5));
      else praise(step, cells);
      const shows = blasts.map((blast, n) => {
        const actor = view.actor(byIndex.get(blast.index)?.id);
        const swell = actor && tween({
          delay: (blastStarts[n] - FEEL.fuse) / speed, duration: FEEL.fuse / speed,
          update(t) { actor.scale = 1 + t * 0.25; },
        });
        return [swell, tween({ delay: blastStarts[n] / speed, duration: 0, update: () => showBlast(byIndex, blast) }).then(() => showFlights(blast))];
      });
      const after = index => (cellTimes.get(index) ?? 0) / speed;
      const breaks = [
        ...event.seals.map(({ index, layers }) => tween({ delay: after(index), duration: 0, update: () => breakSeal(index, layers) })),
        ...event.blockers.map(blocker => tween({ delay: Math.min(...(blocker.cells || [blocker.index]).map(after)), duration: 0, update: () => breakBlocker(blocker) })),
      ];
      await Promise.all([...shows.flat(), ...breaks, ...cells.map(cell => clearCell(cell, after(cell.index), step))]);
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
      landing.push(...falls.map(({ id, path }) => fall(view.actor(id), path, board.after)));
    },

    // Those that come in past a wall appear from behind it, by moonlight.
    spawned({ pieces }, board) {
      const { after } = board, walls = new Map(pieces.filter(({ past }) => past !== null).map(({ past, entrance }) => [past, entrance]));
      if (walls.size) sound.slipPast();
      for (const [wall, entrance] of walls) {
        effects.gleam(...view.centreOf(wall), view.colourOf(null), 1.1);
        effects.burst(...view.centreOf(entrance), view.colourOf(null), PARTICLES.perPiece);
      }
      landing.push(...pieces.map(({ piece, entrance, height, path }) => {
        const [dc, dr] = HEADINGS[headingInto(flow, entrance)];
        const actor = view.put(piece, colOf(after, entrance) - dc * height, rowOf(after, entrance) - dr * height);
        actor.alpha = 0;
        return fall(actor, path, after, height);
      }));
    },

    async wentHome({ familiars }) {
      sound.home();
      haptics.buzz(40);
      await Promise.all(familiars.map(({ index, piece }) => {
        const actor = view.actor(piece.id), { x, y } = actor, [dc, dr] = HEADINGS[flow.headings[index]];
        effects.ring(...view.centreOf(index), view.colourOf(null), 1.6);
        effects.burst(...view.centreOf(index), view.colourOf(null), PARTICLES.perPieceMax);
        return tween({ duration: FEEL.goHome, ease: ease.in, update(t) {
          if (!prefersLessMotion()) [actor.x, actor.y] = [x + dc * t * 0.8, y + dr * t * 0.8];
          actor.alpha = 1 - t;
          if (t === 1) view.remove(piece.id);
        } });
      }));
    },

    async crept({ to, id }, board) {
      const actor = view.actor(id);
      sound.creep();
      await tween({ duration: FEEL.creep, update(t) { actor.scale = 1 - t; } });
      view.remove(id);
      view.setBlocker(to, board.after.blockers[to]);
      effects.ring(...view.centreOf(to), view.dustColour, 0.8);
    },

    async drifted({ moves }, board) {
      const { after } = board, still = prefersLessMotion();
      sound.drift();
      await Promise.all(moves.map(async ({ from, to, id }) => {
        const ghost = view.liftBlocker(from), actor = view.actor(id);
        await Promise.all([[ghost, to], [actor, from]].map(([mover, cell]) => glide(mover, colOf(after, cell), rowOf(after, cell), still ? 0 : FEEL.drift)));
        view.putDown(ghost, to);
      }));
    },

    async opened({ cells }) {
      const { cols, rows } = view.size(), centres = cells.map(view.centreOf), middle = [0, 1].map(axis => centres.reduce((sum, at) => sum + at[axis], 0) / cells.length);
      sound.gates();
      haptics.buzz(40);
      effects.say('The gates open!', cols / 2, rows / 2);
      effects.ring(...middle, view.colourOf(null), 3.6);
      await Promise.all(cells.map(async (index, n) => {
        await timeline.wait(prefersLessMotion() ? 0 : n * 30);
        const gate = view.liftBlocker(index), { y } = gate;
        effects.burst(...view.centreOf(index), view.colourOf(null), PARTICLES.perPiece);
        await tween({ duration: FEEL.gates, ease: ease.in, update(t) {
          if (!prefersLessMotion()) gate.y = y - t * 0.7;
          gate.alpha = 1 - t;
        } });
        view.letGo(gate);
      }));
    },

    async won() {
      sound.win();
      haptics.buzz(80);
      effects.say(FINALE.words, view.size().cols / 2, view.size().rows / 2);
      await timeline.wait(FEEL.beforeFinale);
    },

    async powerup({ power }) {
      sound.powerup(power);
      if (power !== 'moonCharm') return;
      const { cols, rows } = view.size();
      effects.say('Full Moon!', cols / 2, rows / 2);
      effects.ring(cols / 2, rows / 2, view.colourOf(null), 3.6);
      await timeline.wait(FEEL.transform);
    },

    async tideTurned(event, board) {
      ({ flow } = board.after);
      view.setFlow(flow);
      sound.tide();
      haptics.buzz(60);
      effects.say('The tide turns!', view.size().cols / 2, view.size().rows / 2);
      await tween({ duration: FEEL.tide, update(t) { if (!prefersLessMotion()) view.setWave(t < 1 ? t : null); } });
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

  function showEnd(after) {
    timeline.clear();
    effects.endFlights();
    landing = [];
    view.sync(after);
  }

  return {
    // Go straight to the end of what is playing.
    skip() {
      skipping = true;
      timeline.rate = FEEL.skipSpeed;
    },
    // `before` and `after` are the states either side of these events.
    async run(events, before, after) {
      const board = { before, after, shownIds: () => shown(before, events) };
      ({ flow } = before);
      speed = 1;
      skipping = false;
      try {
        for (const event of events) {
          if (skipping) return showEnd(after);
          if (!FALL_TOGETHER.includes(event.type)) await land();
          onEvent(event);
          await handlers[event.type]?.(event, board);
        }
      } catch (error) {
        // Show the true board rather than freeze on a broken animation.
        console.error('An animation failed; showing the board as it stands.', error);
        showEnd(after);
      }
    },
    // Shows a piece being tapped twice.
    knock(id) {
      const actor = view.actor(id);
      if (!actor) return;
      tween({ duration: FEEL.hintWiggle, update(t) {
        if (prefersLessMotion()) actor.held = t < 1;
        else actor.scale = t < 1 ? 1 - 0.16 * Math.abs(Math.sin(Math.min(1, t * 1.6) * Math.PI * 2)) : 1;
      } });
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
