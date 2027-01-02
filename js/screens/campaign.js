// A real level, as the play screen runs it: every turn is saved with all it
// earned, and winning, losing and leaving are settled with the player's progress.
import { FEEL } from '../config.js';
import { RULES, play } from '../core/play.js';
import { companyFor } from '../economy/company.js';
import { endLevel, isUnderway, recordAction, winLevel } from '../economy/journey.js';
import { costsLife } from '../economy/lives.js';
import { isOpen } from '../economy/powerups.js';
import { buyMoreMoves } from '../economy/shop.js';
import { pointsOutMoves } from '../levels/lessons.js';
import { editionOf, level } from '../levels/levels.js';
import { startLevel } from '../levels/startLevel.js';
import { offerPowerup } from './apothecary.js';
import { goalCount } from './goals.js';
import { luckStrip } from './luck.js';
import { confirmLeaving, showLoss } from './results.js';
import { openingCharms } from './openingCharms.js';
import { levelCard } from './startCard.js';
import { showWin } from './victory.js';

function replay(before, action) {
  const { state, events } = play(before, action);
  if (events[0].type === 'rejected') throw new Error('The saved level no longer plays the same');
  return state;
}

// Near the end, say again what is still to do.
function reminder({ status, movesLeft, goals }) {
  if (status !== 'playing' || movesLeft > FEEL.fewMoves) return '';
  const toDo = goals.filter(goal => goal.left).map(goal => goalCount(goal, goal.left)).join(' and ');
  return `${movesLeft === 1 ? 'Last move' : `${movesLeft} moves left`}. Still to go: ${toDo}.`;
}

// The level the player's progress says is in play, wherever it had got to.
// See play.js for what a session is.
export function campaignLevel(app, gifts = []) {
  const { profile, storage, playData } = app, { n, attempt, actions, rules, edition = 0, tuning, luck } = profile.player.current;
  if (rules !== RULES) throw new Error('This level was saved under older rules');
  if (edition !== editionOf(n)) throw new Error('This level has been worked out again since it was saved');
  const def = level(n, tuning);

  const opened = Date.now();

  function keepAttempt(end) {
    const { current, levels, streak } = profile.player, powerups = current.actions.filter(a => !['swap', 'setOff', 'moreMoves'].includes(a.type)).length;
    const done = end.goals.reduce((sum, goal) => sum + (goal.total - goal.left) / goal.total, 0) / end.goals.length;
    playData.attempt({
      level: n, attempt, ended: { won: 'won', lost: 'lost' }[end.status] || 'quit', replay: !!levels[n], stars: end.stars || 0, score: end.score,
      allowed: def.moveLimit, used: end.moves, left: end.movesLeft, done: Math.floor(100 * done), bought: current.bought, powerups, streak,
      gift: luck ? (luck.moon ? `moon${luck.moon}` : `pieces${luck.pieces.length}`) : '', seconds: Math.round((Date.now() - opened) / 1000),
    });
    storage.recordAttempt({
      level: n, attempt, won: end.status === 'won', moves: end.moves, limit: def.moveLimit, movesLeft: end.movesLeft, score: end.score, stars: end.stars,
      goalsLeft: end.goals.map(goal => goal.left), powerups, bought: current.bought, luck, at: Date.now(),
    });
  }

  function giveUp(state) {
    if (isUnderway(profile.player)) keepAttempt(state);
    profile.update(endLevel);
  }

  return {
    name: `Level ${n}`,
    company: companyFor(profile.player, n),
    start: actions.reduce(replay, startLevel(def, attempt, luck)),
    gift: gifts[0]?.id,
    player: () => profile.player,
    card: (state, act) => levelCard(state, n, {
      best: profile.player.levels[n], luck: luck && luckStrip(profile.player, luck),
      charms: !profile.player.current.actions.length && isOpen(profile.player, 'opening') ? openingCharms(profile.player, act) : null,
    }),
    tip(state) {
      const taught = state.status === 'playing' && def.tips[state.moves];
      if (!taught) return { text: reminder(state) };
      const [a, b] = (taught.move || []).map(([col, row]) => row * state.cols + col);
      return { text: taught.text, move: taught.move && pointsOutMoves(profile.player) && { a, b } };
    },
    allows: () => true,
    isOver: state => state.status === 'won',
    onEmpty: (id, ready) => offerPowerup(app, id, ready),

    // The turn, what it used up and all it earned go into one save.
    save(action, after, events) {
      if (after.status === 'won') keepAttempt(after);
      return profile.update((player, time) => {
        const recorded = recordAction(player, action, events, time);
        return after.status === 'won' ? winLevel(recorded, after, time) : recorded;
      });
    },

    over(state, { lines, reward, card, newBest }) {
      showWin(app, { n, state, lines, reward, card, newBest }, { onNext: () => app.playLevel(n + 1), onReplay: () => app.playLevel(n), onHome: app.goHome });
    },

    // resume(action) carries on with the moves bought.
    lost(state, resume) {
      showLoss(app, { n, state }, {
        onMore() {
          profile.update(buyMoreMoves, 'moves');
          resume(profile.player.current.actions.at(-1));
        },
        onRetry() {
          giveUp(state);
          app.playLevel(n);
        },
        onHome() {
          giveUp(state);
          app.goHome();
        },
      });
    },

    leave(state) {
      if (state.status === 'won') return; // already won and paid; the sheet is on its way
      const go = () => {
        giveUp(state);
        app.goHome();
      };
      if (isUnderway(profile.player) && costsLife(n)) confirmLeaving(profile.player, go);
      else go();
    },
  };
}
