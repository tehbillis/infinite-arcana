// Draws the board on its canvas. Holds one "actor" per piece on screen, which
// animations move about; it knows nothing of the rules.
import { cellAt, colOf, rowOf } from '../core/board.js';
import { isFlowing } from '../core/flow.js';
import { drawMoment } from './idle.js';
import { momentAt } from './idleTime.js';
import { beamsOf, drawBeams, drawWave, paintDoors, paintLanes } from './lanes.js';
import { createSprites } from './sprites.js';
import { layoutBoard } from './layout.js';
import { paintMirrors } from './mirrors.js';
import { prefersLessMotion } from './motion.js';

const FRAME_GILT = ['#ffe7a0', '#d2a64a', '#a8762a', '#d2a64a', '#8a5a1e'];
const TOUCH_REACH = 0.62; // how far from a piece's centre still counts as touching it

export function createBoardView(canvas, theme, effects) {
  const ctx = canvas.getContext('2d');
  const actors = new Map();
  let board, layout, sprites, backdrop, moonlitBackdrop, ratio;
  let cursor = null; // keyboard cursor: { index, picked }
  let selected = null, full = false, highlights = [];
  let beams = [], appeared = 0; // only a flowing board has beams, and they start when it appears
  let wave = null; // how far the turn of the tide has run, from 0 to 1
  let blockers = [], seals = []; // as shown, which can lag behind the rules
  let roaming = []; // blockers out of their cells: { blocker, x, y, alpha }

  const showsFlow = () => isFlowing(board.flow) || !!board.ebb;

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!board || !width || !height) return;
    ratio = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    layout = layoutBoard(width, height, board.cols, board.rows);
    sprites = createSprites(layout.cell * ratio);
    backdrop = paintBackdrop();
    moonlitBackdrop = paintGlow(backdrop);
  }

  function paintBackdrop() {
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const g = out.getContext('2d');
    g.scale(ratio, ratio);
    g.translate(layout.x, layout.y);
    const { cell } = layout;
    const glass = board.flow.mirrors.flatMap(({ into, out }) => [into, out]); // framed with the cells
    const eachCell = draw => board.open.forEach((open, i) => (open || glass.includes(i)) && draw(colOf(board, i) * cell, rowOf(board, i) * cell, i));
    // A gilt frame round the whole shape: cells outlined ever thinner, then
    // filled over.
    g.lineJoin = 'round';
    const gilt = g.createLinearGradient(0, 0, 0, board.rows * cell);
    FRAME_GILT.forEach((colour, i) => gilt.addColorStop(i / (FRAME_GILT.length - 1), colour));
    for (const [width, colour] of [[16, theme.outline], [12, gilt], [5, theme.outline]]) {
      g.strokeStyle = colour;
      g.lineWidth = width;
      eachCell((x, y) => g.strokeRect(x, y, cell, cell));
    }
    g.fillStyle = theme.cellGap;
    eachCell((x, y) => g.fillRect(x, y, cell, cell));
    if (showsFlow()) {
      paintLanes(g, board, cell, theme);
      paintMirrors(g, board, cell, theme);
      if (board.goals.some(goal => goal.type === 'familiars')) paintDoors(g, board, cell, theme);
    } else eachCell((x, y, i) => {
      g.fillStyle = (colOf(board, i) + rowOf(board, i)) % 2 ? theme.cellDark : theme.cellLight;
      g.beginPath();
      g.roundRect(x + 1, y + 1, cell - 2, cell - 2, cell * 0.16);
      g.fill();
    });
    return out;
  }

  // The blur is slow to draw, so it is painted once rather than every frame.
  function paintGlow(source) {
    const out = document.createElement('canvas');
    out.width = source.width;
    out.height = source.height;
    const g = out.getContext('2d');
    g.shadowColor = theme.moonlight;
    g.shadowBlur = 18 * ratio;
    g.drawImage(source, 0, 0);
    return out;
  }

  const put = (piece, x, y) => {
    const actor = { id: piece.id, piece, x, y, dx: 0, dy: 0, scale: 1, sx: 1, sy: 1, turn: 0, alpha: 1, held: false, since: performance.now() };
    actors.set(piece.id, actor);
    return actor;
  };

  // Put every piece exactly where the state says.
  function sync(state) {
    const resized = !board || board.open !== state.open;
    blockers = state.blockers.slice();
    seals = state.seals.slice();
    roaming = [];
    board = state;
    beams = showsFlow() ? beamsOf(state) : [];
    wave = null;
    actors.clear();
    state.pieces.forEach((piece, i) => piece && put(piece, colOf(state, i), rowOf(state, i)));
    if (resized) {
      appeared = performance.now();
      resize();
    }
  }

  function drawActor(actor) {
    const { cell } = layout, { special } = actor.piece, sprite = sprites.piece(actor.piece);
    const lift = actor.held ? 1.12 : 1;
    if (actor.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = actor.alpha;
    ctx.translate((actor.x + actor.dx + 0.5) * cell, (actor.y + actor.dy + 0.5) * cell);
    if (actor.turn) ctx.rotate(actor.turn);
    ctx.scale(actor.scale * actor.sx * lift, actor.scale * actor.sy * lift);
    if (actor.id === selected || actor.held) drawHalo(cell);
    const moment = special && !actor.held && !prefersLessMotion() ? momentAt(performance.now() - actor.since, actor.id) : null;
    if (moment === null) ctx.drawImage(sprite, -cell / 2, -cell / 2, cell, cell);
    else drawMoment(ctx, cell, special, moment, { sprite, sprites, theme });
    ctx.restore();
  }

  function drawInCells(list, spriteOf) {
    const { cell } = layout;
    list.forEach((item, i) => item && ctx.drawImage(spriteOf(item), colOf(board, i) * cell, rowOf(board, i) * cell, cell, cell));
  }

  // A wide blocker is drawn once, over all four of its cells.
  function drawBlockers() {
    const { cell } = layout;
    blockers.forEach((blocker, i) => {
      if (!blocker || blocker.corner) return;
      const width = blocker.corner === 0 ? cell * 2 : cell, swell = blocker.swell || 0;
      ctx.drawImage(sprites.blocker(blocker), colOf(board, i) * cell - swell * width / 2, rowOf(board, i) * cell - swell * width, width * (1 + swell), width * (1 + swell));
    });
  }

  function drawHalo(cell) {
    ctx.fillStyle = theme.moonlight;
    ctx.save();
    ctx.globalAlpha *= 0.35;
    ctx.beginPath();
    ctx.arc(0, 0, cell * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function outlineCell(index, colour, inset) {
    const { cell } = layout;
    ctx.strokeStyle = colour;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(colOf(board, index) * cell + inset, rowOf(board, index) * cell + inset, cell - inset * 2, cell - inset * 2, cell * 0.16);
    ctx.stroke();
  }

  function draw() {
    if (!layout) resize();
    if (!layout) return;
    const [shakeX, shakeY] = effects.shakeOffset();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(shakeX * ratio, shakeY * ratio);
    ctx.drawImage(full ? moonlitBackdrop : backdrop, 0, 0);
    ctx.scale(ratio, ratio);
    ctx.translate(layout.x, layout.y);
    drawInCells(seals, sprites.seal);
    if (wave === null) drawBeams(ctx, beams, layout.cell, theme, performance.now() - appeared);
    else drawWave(ctx, board, layout.cell, theme, wave);
    for (const index of highlights) outlineCell(index, theme.moonlight, 2);
    for (const actor of actors.values()) if (!actor.held) drawActor(actor);
    drawBlockers();
    for (const { blocker, x, y, alpha } of roaming) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprites.blocker(blocker), x * layout.cell, y * layout.cell, layout.cell, layout.cell);
    }
    ctx.globalAlpha = 1;
    for (const actor of actors.values()) if (actor.held) drawActor(actor);
    if (cursor) outlineCell(cursor.index, cursor.picked ? '#fff' : theme.moonlight, cursor.picked ? 5 : 2);
    effects.draw(ctx, layout.cell, board.cols, sprites, theme);
  }

  // Resizing wipes the canvas, so it is drawn again before the player sees it.
  new ResizeObserver(() => {
    resize();
    draw();
  }).observe(canvas);

  return {
    sync,
    draw,
    put,
    actor: id => actors.get(id),
    // Where the player left a piece, if anywhere, back to its own place.
    putBack(id) {
      const actor = actors.get(id);
      if (actor && !actor.held) actor.dx = actor.dy = 0;
    },
    remove: id => actors.delete(id),
    colourOf: piece => (piece?.kind ? theme.pieces[piece.kind] : theme.moonlight),
    mirrorColour: n => theme.mirrors[n],
    sealColour: theme.seal,
    dustColour: '#a99fc6',
    brewColour: theme.pieces.potion,
    centreOf: index => [colOf(board, index) + 0.5, rowOf(board, index) + 0.5],
    size: () => ({ cols: board.cols, rows: board.rows }),

    // A point on the page, in cells from the board's corner.
    toCells(clientX, clientY) {
      const box = canvas.getBoundingClientRect();
      return [(clientX - box.left - layout.x) / layout.cell, (clientY - box.top - layout.y) / layout.cell];
    },
    // The piece seen at a point, even while it is falling.
    pieceNear(x, y) {
      let found = null, nearest = TOUCH_REACH;
      for (const actor of actors.values()) {
        const away = Math.hypot(actor.x + 0.5 - x, actor.y + 0.5 - y);
        if (away < nearest) [found, nearest] = [actor, away];
      }
      return found;
    },

    // The centre of a cell on the page.
    toPage(index) {
      const box = canvas.getBoundingClientRect(), { cell, x, y } = layout;
      return [box.left + x + (colOf(board, index) + 0.5) * cell, box.top + y + (rowOf(board, index) + 0.5) * cell];
    },
    // The open cell at a point, or -1.
    cellNear: (x, y) => cellAt(board, Math.floor(x), Math.floor(y)),

    setBlocker(index, blocker) { blockers[index] = blocker; },
    blockerAt: index => blockers[index],
    // Takes a blocker out of its cell, to be moved about until it is put down in another.
    liftBlocker(index) {
      const lifted = { blocker: blockers[index], x: colOf(board, index), y: rowOf(board, index), alpha: 1 };
      blockers[index] = null;
      roaming.push(lifted);
      return lifted;
    },
    letGo(lifted) { roaming = roaming.filter(other => other !== lifted); },
    putDown(lifted, index) {
      this.letGo(lifted);
      blockers[index] = lifted.blocker;
    },
    setSeal(index, layers) { seals[index] = layers; },
    setHighlights(cells) { highlights = cells; },
    setSelected(id) { selected = id; },
    setCursor(next) { cursor = next; },
    setFullMoon(on) { full = on; },
    // From here on the board flows another way, and shows it once the wave is over.
    setFlow(flow) {
      board = { ...board, flow };
      beams = beamsOf(board);
    },
    setWave(t) {
      if (t === null) appeared = performance.now();
      wave = t;
    },
  };
}
