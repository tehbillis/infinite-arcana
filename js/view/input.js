// Turns touches, clicks and keys on the board into swaps of two pieces, and
// special pieces set off where they stand. Pieces are named by id, so a swap
// made while the board is moving still means the two pieces the player saw.
import { INPUT } from '../config.js';
import { areNeighbours, cellAt, colOf, rowOf } from '../core/board.js';
import { nameOf } from './company.js';

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const PICK = ['Enter', ' '];

export function attachInput(canvas, view, { getState, canSwap, canSetOff, onSwap, onSetOff, onStuck, onPick, isPicking, isAiming, onTouch, announce }) {
  let drag = null; // { pointer, actor, x, y }
  let aim = null; // { pointer, cell, x, y }: a powerup being swiped along a row or down a column
  let selected = null;
  let tapped = { actor: null, time: 0 }; // the last tap
  let cursor = null;

  const select = id => {
    selected = id;
    view.setSelected(id);
  };

  const letGo = () => {
    if (!drag) return;
    drag.actor.held = false;
    drag.actor.dx = drag.actor.dy = 0;
    drag = null;
  };

  // The state may already be ahead of the screen, so go by where pieces are seen.
  const lookNextTo = (one, two) => {
    const across = Math.abs(one.x - two.x), down = Math.abs(one.y - two.y);
    return across + down > 0.5 && across + down < 1.5 && Math.min(across, down) < 0.5;
  };

  // The piece that one would swap with if it were moved that way, or null.
  function towards(actor, dx, dy) {
    const [sx, sy] = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
    const other = view.pieceNear(actor.x + 0.5 + sx, actor.y + 0.5 + sy);
    return other === actor ? null : other;
  }

  // A lesson may want nothing of a piece: then it can't be picked up at all.
  const canMove = actor => Object.values(ARROWS).some(([dx, dy]) => {
    const other = towards(actor, dx, dy);
    return other && canSwap(actor.id, other.id);
  });

  function swipe(dx, dy) {
    const { actor } = drag, other = towards(actor, dx, dy);
    if (!other) return letGo();
    if (canSwap(actor.id, other.id)) drag = null; // the swap animation takes the piece from here, held as it is
    else letGo();
    actor.held = false;
    select(null);
    onSwap(actor.id, other.id);
  }

  function tap(actor, time) {
    const again = tapped.actor === actor && time - tapped.time <= INPUT.doubleTap, other = selected !== null && view.actor(selected);
    tapped = { actor: again ? null : actor, time };
    if (again && canSetOff(actor.id)) {
      select(null);
      return onSetOff(actor.id);
    }
    if (other === actor) return select(null);
    if (other && lookNextTo(other, actor)) {
      select(null);
      return onSwap(other.id, actor.id);
    }
    select(actor.id);
  }

  canvas.addEventListener('pointerdown', event => {
    if (drag || aim || event.button > 0) return;
    onTouch();
    hideCursor();
    const [x, y] = view.toCells(event.clientX, event.clientY);
    if (isPicking()) {
      const cell = view.cellNear(x, y);
      if (cell < 0) return;
      if (!isAiming()) return onPick(cell);
      canvas.setPointerCapture(event.pointerId);
      aim = { pointer: event.pointerId, cell, x, y };
      return;
    }
    const actor = view.pieceNear(x, y);
    if (!actor) return select(null);
    if (!canMove(actor) && !canSetOff(actor.id)) {
      select(null);
      return onStuck();
    }
    canvas.setPointerCapture(event.pointerId);
    actor.held = true;
    drag = { pointer: event.pointerId, actor, x, y };
  });

  // Across unless it was swiped up or down.
  function release(down) {
    const { cell } = aim;
    aim = null;
    onPick(cell, down);
  }

  canvas.addEventListener('pointermove', event => {
    if (event.pointerId === aim?.pointer) {
      const [x, y] = view.toCells(event.clientX, event.clientY), across = Math.abs(x - aim.x), down = Math.abs(y - aim.y);
      if (Math.max(across, down) >= INPUT.swipe) release(down > across);
      return;
    }
    if (event.pointerId !== drag?.pointer) return;
    const [x, y] = view.toCells(event.clientX, event.clientY);
    const dx = x - drag.x, dy = y - drag.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= INPUT.swipe) return swipe(dx, dy);
    const other = towards(drag.actor, dx, dy);
    if (other && !canSwap(drag.actor.id, other.id)) { // it stays where it is
      drag.actor.dx = drag.actor.dy = 0;
      return;
    }
    const follow = v => Math.max(-INPUT.dragFollow, Math.min(INPUT.dragFollow, v));
    drag.actor.dx = Math.abs(dx) > Math.abs(dy) ? follow(dx) : 0;
    drag.actor.dy = Math.abs(dx) > Math.abs(dy) ? 0 : follow(dy);
  });

  canvas.addEventListener('pointerup', event => {
    if (event.pointerId === aim?.pointer) return release(false);
    if (event.pointerId !== drag?.pointer) return;
    const { actor } = drag;
    letGo();
    tap(actor, event.timeStamp);
  });

  canvas.addEventListener('pointercancel', event => {
    if (event.pointerId === aim?.pointer) aim = null;
    if (event.pointerId === drag?.pointer) letGo();
  });

  // ---- Keyboard ----
  const describe = index => {
    const { pieces, blockers, seals } = getState();
    const { kind, special, familiar } = pieces[index] || {}, animal = familiar && nameOf(pieces[index]);
    const names = { cometRow: 'comet across', cometCol: 'comet down', bomb: 'moon bomb', prism: 'prism', raven: 'raven' };
    const name = [kind, names[special], animal, blockers[index]?.kind, blockers[index]?.type, seals[index] && 'on a wax seal'].filter(Boolean).join(', ');
    return `${name}, row ${rowOf(getState(), index) + 1}, column ${colOf(getState(), index) + 1}`;
  };

  function showCursor(next) {
    cursor = next;
    view.setCursor(next);
  }

  const hideCursor = () => showCursor(null);

  // The next cell that way, stepping over gaps in the board.
  function cellTowards(from, [dc, dr]) {
    const state = getState();
    let col = colOf(state, from) + dc, row = rowOf(state, from) + dr;
    while (col >= 0 && row >= 0 && col < state.cols && row < state.rows) {
      const i = cellAt(state, col, row);
      if (i >= 0) return i;
      col += dc;
      row += dr;
    }
    return from;
  }

  canvas.addEventListener('keydown', event => {
    if (event.key === 'Escape' && cursor?.picked) {
      event.preventDefault();
      showCursor({ ...cursor, picked: false });
      return announce('Put down');
    }
    const arrow = ARROWS[event.key], pick = PICK.includes(event.key);
    if (!arrow && !pick) return;
    event.preventDefault();
    onTouch();
    const state = getState();
    if (!cursor || !state.open[cursor.index]) {
      showCursor({ index: state.open.indexOf(true), picked: false });
      return announce(describe(cursor.index));
    }
    if (pick && isPicking()) return onPick(cursor.index, isAiming() && event.shiftKey);
    if (pick) {
      const piece = state.pieces[cursor.index], goesOff = !!piece && canSetOff(piece.id);
      if (cursor.picked && goesOff) {
        showCursor({ ...cursor, picked: false });
        return onSetOff(piece.id);
      }
      showCursor({ ...cursor, picked: !cursor.picked });
      return announce(cursor.picked ? `Picked up ${describe(cursor.index)}${goesOff ? '. Enter again sets it off' : ''}` : 'Put down');
    }
    const to = cellTowards(cursor.index, arrow);
    if (cursor.picked && areNeighbours(state, cursor.index, to) && state.pieces[cursor.index] && state.pieces[to]) onSwap(state.pieces[cursor.index].id, state.pieces[to].id);
    else announce(describe(to));
    showCursor({ index: to, picked: false });
  });

  canvas.addEventListener('blur', hideCursor);

  return {
    isHolding: () => drag !== null || aim !== null,
    reset() {
      drag = aim = null;
      tapped = { actor: null, time: 0 };
      select(null);
      hideCursor();
    },
  };
}
