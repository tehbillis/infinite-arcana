// The play screen: joins the rules, the board on screen and a session. The rules
// decide a turn at once and it is saved at once; the screen then catches up.
//
// A session is what is being played: a real level (campaign.js), a lesson
// (practice.js), the Weekly Moon (weekly.js) or one from the Moon Forge (forged.js). It has
//   name, title      for the top of the screen; practice: true for a
//                    lesson, scoring: true where only the score counts;
//                    noPowers: true where there are no powerups
//   start            the state to begin from; gift: a powerup to point out
//   company          the player's familiars, to stand in for the cat and the owl
//   player()         whose powerups are in the bar
//   card(state, act) for openingCard.js; act(action) plays one as the card goes
//   tip(state)       { text, move: { a, b }, press, target, wantsPower }, all
//                    optional; press: the cell of a special piece to tap twice
//   allows(action, state), save(action, after, events), isOver(state)
//   over(state, saved, table), lost(state, resume, table), leave(state)
//   onEmpty(id, ready)  when a powerup has run out
import { FEEL } from '../config.js';
import { areNeighbours, colOf, rowOf } from '../core/board.js';
import { canSetOff, suggestMove } from '../core/moves.js';
import { play } from '../core/play.js';
import { powerup } from '../economy/powerups.js';
import { createBoardView } from '../view/boardView.js';
import { keepCompany } from '../view/company.js';
import { el } from '../view/dom.js';
import { createEffects } from '../view/effects.js';
import { attachInput } from '../view/input.js';
import { createPlayback } from '../view/playback.js';
import { readTheme } from '../view/theme.js';
import { createTimeline } from '../view/timeline.js';
import { createHud } from './hud.js';
import { createOpeningCard } from './openingCard.js';
import { createPowerBar } from './powerBar.js';
import { sheetIsOpen } from './sheet.js';

const KEYBOARD_HELP = 'Game board. Arrow keys move, Enter picks up a piece, then an arrow swaps it; Enter again sets off a special piece, and Escape puts any piece down. With a powerup ready, Enter uses it; a Broom goes down instead of across with Shift and Enter.';

export function createPlayScreen(app) {
  const { sound, haptics } = app;
  const canvas = el('canvas', { class: 'board', id: 'board', tabindex: 0, role: 'application', 'aria-label': KEYBOARD_HELP });
  const tip = el('p', { class: 'tip', id: 'tip', 'aria-live': 'polite' }), announcer = el('div', { class: 'visually-hidden', 'aria-live': 'polite' });
  const cheers = el('p', { class: 'cheer', role: 'status' });
  const hud = createHud({ onBack: () => session.leave(state), sound });
  const card = createOpeningCard({ onBegin: () => canvas.focus({ preventScroll: true }) });
  const powers = createPowerBar({ getPlayer: () => session.player(), onReady: showTip, onEmpty: id => session.onEmpty(id, () => powers.setReady(id)) });
  const root = el('main', { class: 'screen play', id: 'play', hidden: true }, hud.root, el('div', { class: 'stage' }, canvas, cheers), tip, powers.root, announcer, card.root);

  const timeline = createTimeline(), effects = createEffects();
  const view = createBoardView(canvas, readTheme(), effects);
  const playback = createPlayback({ view, timeline, effects, sound, haptics, onEvent });

  let session = null, state = null;
  let busy = false, queued = null; // queued: makes the next action once the board has settled
  let idle = 0, last = 0;

  const input = attachInput(canvas, view, {
    getState: () => state,
    canSwap,
    canSetOff: id => setsOff(id),
    onStuck: () => hint(),
    onSwap: (idA, idB) => request(() => swapOf(idA, idB)),
    onSetOff: id => request(() => setOffOf(id)),
    onPick: (at, down) => request(() => powerAt(at, down)),
    isPicking: () => powers.ready() !== null && !isReady('pair'), // a pair is swapped by hand
    isAiming: () => isReady('line'),
    onTouch() {
      idle = 0;
      card.dismiss();
      if (busy && state.status === 'won') playback.skip();
    },
    announce(text) { announcer.textContent = text; },
  });

  // ---- Starting and showing a level ----

  function open(next) {
    session = next;
    keepCompany(session.company || []);
    restart();
    if (state.status === 'lost') lose();
    else card.show(session.card(state, action => request(() => action)));
  }

  function restart() {
    state = session.start;
    busy = false;
    queued = null;
    idle = 0;
    timeline.clear();
    timeline.rate = 1;
    cheers.textContent = '';
    root.classList.toggle('practice', !!session.practice);
    root.classList.toggle('scoring', !!session.scoring);
    root.classList.toggle('no-powers', !!(session.practice || session.noPowers) && !session.gift);
    root.hidden = false;
    input.reset();
    view.sync(state);
    hud.show(state, session.name, session.title);
    powers.setReady(null);
    if (session.gift) powers.glow(session.gift);
    markSettled();
    last = performance.now();
  }

  function markSettled() {
    canvas.dataset.moves = state.moves;
    canvas.dataset.settled = 'true';
    view.setFullMoon(hud.setMoon(state));
    showTip();
  }

  const isReady = aim => !!powers.ready() && powerup(powers.ready()).aim === aim;

  function showTip() {
    const ready = powers.ready(), { text = '', move, press = null, target = null } = session.tip(state);
    tip.textContent = ready && !session.practice ? powerup(ready).prompt : text;
    view.setHighlights((move ? [move.a, move.b] : [ready ? target : press]).filter(cell => cell !== null));
  }

  // ---- Taking a turn ----

  // The swap of two pieces, or null if they are no longer side by side.
  function pairUp(idA, idB) {
    const [a, b] = [idA, idB].map(id => state.pieces.findIndex(piece => piece?.id === id));
    return a >= 0 && b >= 0 && areNeighbours(state, a, b) ? { type: isReady('pair') ? powers.ready() : 'swap', a, b } : null;
  }

  // Whether a piece may follow the finger towards another. While the board
  // settles nobody can tell yet, so it may.
  function canSwap(idA, idB) {
    const action = busy ? null : pairUp(idA, idB);
    return !action || session.allows(action, state);
  }

  function swapOf(idA, idB) {
    const action = pairUp(idA, idB);
    if (action) {
      const taken = allowed(action);
      if (!taken) view.putBack(idA); // it was asked for while the board settled
      else if (action.type !== 'swap') powers.setReady(null);
      return taken;
    }
    view.putBack(idA);
    playback.wiggle(idA, 1, 0); // cleared or parted while the board settled
    return null;
  }

  // Two taps on a special piece set it off. While the board settles, any may be asked for.
  function setsOff(id) {
    const at = state.pieces.findIndex(piece => piece?.id === id);
    if (powers.ready() || (!busy && at < 0)) return false;
    return busy ? !!view.actor(id)?.piece.special : canSetOff(state, at) && session.allows({ type: 'setOff', at }, state);
  }

  function setOffOf(id) {
    const at = state.pieces.findIndex(piece => piece?.id === id);
    return at >= 0 && canSetOff(state, at) ? allowed({ type: 'setOff', at }) : null; // unless it went off by itself
  }

  function powerAt(at, down) {
    const type = powers.ready();
    powers.setReady(null);
    return type && allowed({ type, at, ...(down && { down }) });
  }

  // A lesson takes only what it has asked for, and shows it again.
  function allowed(action) {
    if (session.allows(action, state)) return action;
    hint();
    return null;
  }

  // An action asked for while the board is settling is kept, and the settling hurries.
  function request(makeAction) {
    idle = 0;
    if (!busy) {
      const action = makeAction();
      if (action) takeTurn(action);
      return;
    }
    queued = makeAction;
    if (state.status === 'playing') timeline.rate = FEEL.queuedSpeed;
  }

  async function takeTurn(action) {
    const before = state, playing = session, { state: after, events } = play(before, action);
    const outcome = events[0].type === 'rejected' ? null : session.save(action, after, events);
    state = after;
    busy = true;
    canvas.dataset.settled = 'false';
    view.setHighlights([]);
    await playback.run(events, before, after);
    if (session !== playing) return; // left while the board was settling
    busy = false;
    timeline.rate = 1;
    if (session.isOver(after)) return finish(outcome);
    powers.show();
    markSettled();
    if (after.status === 'lost') return lose();
    const next = queued;
    queued = null;
    if (next) request(next);
  }

  // ---- What the screen shows as events play ----

  function onEvent(event) {
    if (event.type === 'swapped' || event.type === 'setOff') hud.setMoves(state.movesLeft);
    if (event.type === 'moonTurned') {
      const full = hud.setMoon(state);
      view.setFullMoon(full);
      if (full) sound.fullMoon();
    }
    if (event.type === 'won') {
      hud.addScore(event.points);
      timeline.rate = FEEL.finaleSpeed;
      tip.textContent = 'Tap the board to skip ahead.';
    }
    if (event.type === 'movesAdded') hud.setMoves(event.count);
    if (event.type === 'cleared') hud.addScore(event.points);
    if (event.type === 'goalProgressed') hud.flyToGoal(event.goal, event.cells.map(view.toPage), event.left);
  }

  // ---- Endings ----

  // What a session may do to the table when it ends.
  const table = {
    restart,
    // Unless what is being played has changed or been left by then.
    later(run, time) {
      const current = session;
      setTimeout(() => session === current && run(), time);
    },
    say(text) { tip.textContent = text; },
    // Words over the board for a moment, and then on.
    cheer(text, time, then) {
      cheers.textContent = text;
      tip.textContent = '';
      sound.goal();
      table.later(then, time);
    },
  };

  function finish(outcome) {
    busy = true; // nothing more to play
    hud.show(state, session.name, session.title);
    canvas.dataset.moves = state.moves;
    canvas.dataset.settled = 'true';
    session.over(state, outcome, table);
  }

  function lose() {
    session.lost(state, action => {
      const before = state, { state: after, events } = play(before, action);
      state = after;
      playback.run(events, before, after).then(markSettled);
    }, table);
  }

  // ---- Every frame ----

  function hint() {
    const { move: taught, press = null, wantsPower } = session.tip(state);
    if (wantsPower) return;
    if (press !== null) return playback.knock(state.pieces[press].id);
    const move = taught || suggestMove(state);
    const dx = colOf(state, move.b) - colOf(state, move.a), dy = rowOf(state, move.b) - rowOf(state, move.a);
    playback.wiggle(state.pieces[move.a].id, dx, dy);
    if (!taught) playback.wiggle(state.pieces[move.b].id, -dx, -dy);
  }

  function frame(now) {
    requestAnimationFrame(frame); // first, so one bad frame can't stop the game
    if (root.hidden) return;
    const dt = Math.min(FEEL.maxFrame, Math.max(0, now - last));
    last = now;
    timeline.update(dt);
    effects.update(dt);
    const waiting = busy || card.isShowing() || input.isHolding() || powers.ready() || state.status !== 'playing' || sheetIsOpen();
    idle = waiting ? 0 : idle + dt;
    const { move: taught, press = null } = session.tip(state), shown = taught || press !== null; // a lesson always shows its move
    if (idle >= (shown ? FEEL.tipRepeat : FEEL.hintIdle)) {
      idle = 0;
      if (shown || app.profile.player.settings.hints) hint();
    }
    view.draw();
  }
  requestAnimationFrame(frame);

  return {
    root, open,
    leave: () => session.leave(state),
    hide() {
      card.hide();
      root.hidden = true;
      session = null;
    },
  };
}
