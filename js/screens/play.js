// The play screen: joins the rules, the board on screen and the player.
import { FEEL, KINDS } from '../config.js';
import { areNeighbours, colOf, rowOf } from '../core/board.js';
import { isFullMoon } from '../core/moon.js';
import { suggestMove } from '../core/moves.js';
import { createGame, play } from '../core/play.js';
import { createBoardView } from '../view/boardView.js';
import { createEffects } from '../view/effects.js';
import { attachInput } from '../view/input.js';
import { createMoonDial } from '../view/moonDial.js';
import { createPlayback } from '../view/playback.js';
import { readTheme } from '../view/theme.js';
import { createTimeline } from '../view/timeline.js';
import { DEFAULTS, createOptionsPanel, shapeOf } from './toyOptions.js';

const byId = id => document.getElementById(id);

export function startPlayScreen({ sound, haptics, firstSeed }) {
  const canvas = byId('board'), scoreText = byId('score'), bestText = byId('best'), dialRoot = byId('dial');
  const options = { ...DEFAULTS };
  const timeline = createTimeline(), effects = createEffects();
  const view = createBoardView(canvas, readTheme(), effects);
  const showDial = createMoonDial(dialRoot);
  const playback = createPlayback({ view, timeline, effects, sound, haptics, onEvent });

  let state, busy = false, queued = null;
  let score = 0, best = 0, idle = 0;

  const input = attachInput(canvas, view, {
    getState: () => state,
    onSwap: requestSwap,
    onTouch() { idle = 0; },
    announce(text) { byId('announcer').textContent = text; },
  });

  function newBoard(seed = randomSeed()) {
    state = createGame({ shape: shapeOf(options), kinds: KINDS.slice(0, Number(options.kinds)), seed, moonDial: options.moonDial });
    timeline.clear();
    busy = false;
    queued = null;
    score = best = idle = 0;
    timeline.rate = 1;
    input.reset();
    view.sync(state);
    dialRoot.hidden = !state.moonDial;
    showMoon(state.moves);
    showScore();
    canvas.dataset.moves = 0;
    canvas.dataset.settled = 'true';
  }

  function showMoon(moves) {
    showDial(moves);
    view.setFullMoon(state.moonDial && isFullMoon(moves));
  }

  function showScore() {
    scoreText.textContent = score.toLocaleString();
    bestText.textContent = `Best chain ${best}`;
  }

  // Keep the counters in step with what is on screen, not with the final state.
  function onEvent(event) {
    if (event.type === 'moonTurned') {
      showMoon(state.moves);
      if (isFullMoon(state.moves)) sound.fullMoon();
    }
    if (event.type !== 'cleared') return;
    score += event.points;
    best = Math.max(best, event.step);
    showScore();
  }

  // A swap made while the board is settling is kept, and the settling hurries.
  function requestSwap(idA, idB) {
    idle = 0;
    if (!busy) return takeTurn(idA, idB);
    queued = [idA, idB];
    timeline.rate = FEEL.queuedSpeed;
    const actor = view.actor(idA);
    if (actor) actor.dx = actor.dy = 0;
  }

  async function takeTurn(idA, idB) {
    const [a, b] = [idA, idB].map(id => state.pieces.findIndex(piece => piece?.id === id));
    if (a < 0 || b < 0 || !areNeighbours(state, a, b)) {
      // The pieces were cleared or parted while the board settled.
      playback.wiggle(idA, 1, 0);
      const actor = view.actor(idA);
      if (actor) actor.dx = actor.dy = 0;
      return;
    }
    const before = state;
    const { state: after, events } = play(before, { type: 'swap', a, b });
    state = after;
    busy = true;
    canvas.dataset.settled = 'false';
    await playback.run(events, before, after);
    busy = false;
    timeline.rate = 1;
    canvas.dataset.moves = state.moves;
    canvas.dataset.settled = 'true';
    if (!queued) return;
    const next = queued;
    queued = null;
    takeTurn(...next);
  }

  function hint() {
    const move = suggestMove(state);
    const dx = colOf(state, move.b) - colOf(state, move.a), dy = rowOf(state, move.b) - rowOf(state, move.a);
    playback.wiggle(state.pieces[move.a].id, dx, dy);
    playback.wiggle(state.pieces[move.b].id, -dx, -dy);
  }

  function update(dt) {
    timeline.update(dt);
    effects.update(dt);
    idle = busy || input.isHolding() || byId('options').open ? 0 : idle + dt;
    if (idle >= FEEL.hintIdle) {
      idle = 0;
      hint();
    }
  }

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); // first, so one bad frame can't stop the game
    const dt = Math.min(FEEL.maxFrame, Math.max(0, now - last));
    last = now;
    update(dt);
    view.draw();
  }

  createOptionsPanel(byId('options'), options, (changed, needsNewBoard) => {
    sound.setSound(changed.sound);
    sound.setMusic(changed.music);
    haptics.enabled = changed.haptics;
    if (needsNewBoard) newBoard();
  });
  byId('openOptions').addEventListener('click', () => byId('options').showModal());
  byId('newBoard').addEventListener('click', () => newBoard());

  newBoard(firstSeed ?? randomSeed());
  requestAnimationFrame(frame);
}

// Only the choice of board is left to chance; everything after it is seeded.
const randomSeed = () => Math.floor(Math.random() * 2 ** 31);
