// The play screen: joins the rules, the board on screen, the player and their
// progress. The rules decide a turn at once and it is saved at once; the
// screen then catches up.
import { FEEL } from '../config.js';
import { areNeighbours, colOf, rowOf } from '../core/board.js';
import { suggestMove } from '../core/moves.js';
import { RULES, play } from '../core/play.js';
import { endLevel, isUnderway, recordAction, winLevel } from '../economy/journey.js';
import { costsLife } from '../economy/lives.js';
import { powerup } from '../economy/powerups.js';
import { buyMoreMoves } from '../economy/shop.js';
import { level } from '../levels/levels.js';
import { startLevel } from '../levels/startLevel.js';
import { createBoardView } from '../view/boardView.js';
import { el } from '../view/dom.js';
import { createEffects } from '../view/effects.js';
import { attachInput } from '../view/input.js';
import { createPlayback } from '../view/playback.js';
import { readTheme } from '../view/theme.js';
import { createTimeline } from '../view/timeline.js';
import { offerPowerup } from './apothecary.js';
import { goalCount } from './goals.js';
import { createHud } from './hud.js';
import { createPowerBar } from './powerBar.js';
import { confirmLeaving, showLoss } from './results.js';
import { sheetIsOpen } from './sheet.js';
import { createStartCard } from './startCard.js';
import { showWin } from './victory.js';

const KEYBOARD_HELP = 'Game board. Arrow keys move, Enter picks up a piece, then an arrow swaps it.';

export function createPlayScreen(app) {
  const { profile, storage, sound, haptics } = app;
  const canvas = el('canvas', { class: 'board', id: 'board', tabindex: 0, role: 'application', 'aria-label': KEYBOARD_HELP });
  const tip = el('p', { class: 'tip', id: 'tip', 'aria-live': 'polite' }), announcer = el('div', { class: 'visually-hidden', 'aria-live': 'polite' });
  const hud = createHud({ onBack: leave, sound });
  const startCard = createStartCard({ onBegin: () => canvas.focus({ preventScroll: true }) });
  const powers = createPowerBar({ profile, onReady: showTip, onEmpty: id => offerPowerup(app, id, () => powers.setReady(id)) });
  const root = el('main', { class: 'screen play', id: 'play', hidden: true }, hud.root, el('div', { class: 'stage' }, canvas), tip, powers.root, announcer, startCard.root);

  const timeline = createTimeline(), effects = createEffects();
  const view = createBoardView(canvas, readTheme(), effects);
  const playback = createPlayback({ view, timeline, effects, sound, haptics, onEvent });

  let def = null, state = null;
  let busy = false, queued = null; // queued: makes the next action once the board has settled
  let idle = 0, last = 0;

  const input = attachInput(canvas, view, {
    getState: () => state,
    onSwap: (idA, idB) => request(() => swapOf(idA, idB)),
    onPick: at => request(() => powerAt(at)),
    isPicking: () => powers.ready() !== null,
    onTouch() {
      idle = 0;
      startCard.dismiss();
      if (busy && state.status === 'won') playback.skip();
    },
    announce(text) { announcer.textContent = text; },
  });

  // ---- Starting and showing a level ----

  // Opens the level the player's progress says is in play, wherever it had got to.
  function open(gifts = []) {
    const { n, attempt, actions, rules, tuning } = profile.player.current;
    if (rules !== RULES) throw new Error('This level was saved under older rules');
    def = level(n, tuning);
    state = actions.reduce((before, action) => replay(before, action), startLevel(def, attempt));
    busy = false;
    queued = null;
    idle = 0;
    timeline.clear();
    timeline.rate = 1;
    root.hidden = false;
    input.reset();
    view.sync(state);
    hud.show(state, n);
    powers.setReady(null);
    if (gifts.length) powers.glow(gifts[0].id);
    markSettled();
    if (state.status === 'lost') lose();
    else startCard.show(state, n, profile.player.levels[n]);
    last = performance.now();
  }

  function replay(before, action) {
    const { state: after, events } = play(before, action);
    if (events[0].type === 'rejected') throw new Error('The saved level no longer plays the same');
    return after;
  }

  function markSettled() {
    canvas.dataset.moves = state.moves;
    canvas.dataset.settled = 'true';
    view.setFullMoon(hud.setMoon(state));
    showTip();
  }

  const lesson = () => (state.status === 'playing' ? def.tips[state.moves] : null);

  // Near the end, say again what is still to do.
  function reminder() {
    if (state.status !== 'playing' || state.movesLeft > FEEL.fewMoves) return '';
    const toDo = state.goals.filter(goal => goal.left).map(goal => goalCount(goal, goal.left)).join(' and ');
    return `${state.movesLeft === 1 ? 'Last move' : `${state.movesLeft} moves left`}. Still to go: ${toDo}.`;
  }

  function showTip() {
    const ready = powers.ready(), current = lesson();
    tip.textContent = ready ? powerup(ready).prompt : current?.text || reminder();
    view.setHighlights(!ready && current?.move ? current.move.map(([col, row]) => row * state.cols + col) : []);
  }

  // ---- Taking a turn ----

  function swapOf(idA, idB) {
    const [a, b] = [idA, idB].map(id => state.pieces.findIndex(piece => piece?.id === id));
    if (a >= 0 && b >= 0 && areNeighbours(state, a, b)) return { type: 'swap', a, b };
    playback.wiggle(idA, 1, 0); // cleared or parted while the board settled
    return null;
  }

  function powerAt(at) {
    const type = powers.ready();
    powers.setReady(null);
    return type && { type, at };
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
    const before = state, { state: after, events } = play(before, action);
    const outcome = events[0].type === 'rejected' ? null : save(action, after, events);
    state = after;
    busy = true;
    canvas.dataset.settled = 'false';
    view.setHighlights([]);
    await playback.run(events, before, after);
    busy = false;
    timeline.rate = 1;
    if (after.status === 'won') return win(outcome);
    powers.show();
    markSettled();
    if (after.status === 'lost') return lose();
    const next = queued;
    queued = null;
    if (next) request(next);
  }

  // The turn, what it used up and all it earned go into one save.
  function save(action, after, events) {
    if (after.status === 'won') keepAttempt(after);
    return profile.update((player, time) => {
      const recorded = recordAction(player, action, events, time);
      return after.status === 'won' ? winLevel(recorded, after, time) : recorded;
    });
  }

  function keepAttempt(end) {
    const { n, attempt, actions, bought } = profile.player.current;
    storage.recordAttempt({
      level: n, attempt, won: end.status === 'won', moves: end.moves, limit: def.moveLimit, movesLeft: end.movesLeft, score: end.score, stars: end.stars,
      goalsLeft: end.goals.map(goal => goal.left), powerups: actions.filter(a => a.type !== 'swap' && a.type !== 'moreMoves').length, bought, at: Date.now(),
    });
  }

  // ---- What the screen shows as events play ----

  function onEvent(event) {
    if (event.type === 'swapped') hud.setMoves(state.movesLeft);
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

  function win({ lines, newBest }) {
    hud.show(state, def.n);
    canvas.dataset.settled = 'true';
    showWin(app, { n: def.n, state, lines, newBest }, { onNext: () => app.playLevel(def.n + 1), onReplay: () => app.playLevel(def.n), onHome: app.goHome });
  }

  function lose() {
    showLoss(app, { n: def.n, state }, {
      onMore() {
        profile.update(buyMoreMoves);
        const before = state, { state: after, events } = play(before, profile.player.current.actions.at(-1));
        state = after;
        playback.run(events, before, after).then(markSettled);
      },
      onRetry() {
        giveUp();
        app.playLevel(def.n);
      },
      onHome() {
        giveUp();
        app.goHome();
      },
    });
  }

  function giveUp() {
    if (isUnderway(profile.player)) keepAttempt(state);
    profile.update(endLevel);
  }

  function leave() {
    if (state.status === 'won') return; // already won and paid; the sheet is on its way
    const go = () => {
      giveUp();
      app.goHome();
    };
    if (isUnderway(profile.player) && costsLife(def.n)) confirmLeaving(go);
    else go();
  }

  // ---- Every frame ----

  function hint() {
    const taught = lesson()?.move?.map(([col, row]) => row * state.cols + col);
    const move = taught ? { a: taught[0], b: taught[1] } : suggestMove(state);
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
    const waiting = busy || startCard.isShowing() || input.isHolding() || powers.ready() || state.status !== 'playing' || sheetIsOpen();
    idle = waiting ? 0 : idle + dt;
    if (idle >= (lesson()?.move ? FEEL.tipRepeat : FEEL.hintIdle)) {
      idle = 0;
      hint();
    }
    view.draw();
  }
  requestAnimationFrame(frame);

  return {
    root, open,
    hide() {
      startCard.hide();
      root.hidden = true;
    },
  };
}
