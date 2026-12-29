// The Weekly Moon, as the play screen runs it: the week's one board, played for
// score. It is free. The first tries of the week count, and the best of them is
// the player's score; after those it is for fun.
import { FEEL, WEEKLY } from '../config.js';
import { triesLeft, useTry } from '../economy/duel.js';
import { recordWeekly, thisWeek, weekOf } from '../economy/race.js';
import { startWeekly } from '../levels/weekly.js';
import { readClock } from '../services/clock.js';
import { roomPicture } from '../view/card.js';
import { button, el } from '../view/dom.js';
import { standing } from './duel.js';
import { openRace } from './race.js';
import { openSheet } from './sheet.js';

const WIDE = 320; // CSS pixels
const NAME = 'The Weekly Moon';
const points = score => score.toLocaleString();

const face = (state, best, left) => begin => el('div', { class: 'sc-face card' },
  roomPicture('indigo', [{ special: 'bomb' }], { wide: WIDE, size: 46, y: 45, fullMoon: true }),
  el('div', { class: 'ribbon wk-ribbon' }, el('h2', {}, NAME)),
  el('p', { class: 'wk-text' }, 'Score all you can. Everyone has the same board and the same falls.'),
  el('p', { class: 'sc-moves' }, 'in ', el('strong', {}, String(state.movesLeft)), ' moves'),
  el('p', { class: 'wk-left' }, left ? `${left === 1 ? 'Your last try' : `${left} tries left`} this week. It counts from your first move.` : `Your ${WEEKLY.tries} tries are used. This one is for fun.`),
  best > 0 && el('p', { class: 'sc-best' }, 'Your best ', el('b', {}, points(best))),
  button('Begin', begin, { class: 'button primary sc-begin' }));

// See play.js for what a session is.
export function weeklyMoon(app) {
  const { profile, sound } = app, week = weekOf(readClock().now), start = startWeekly(week);
  const best = () => thisWeek(profile.player, readClock().now).weekly;
  const isOn = () => weekOf(readClock().now) === week;
  const left = () => triesLeft(profile.player, readClock().now);
  let before = best(), counts = null; // the best when this try began, and whether it counts: known from its first move

  return {
    name: 'Score',
    title: NAME,
    scoring: true,
    noPowers: true,
    start,
    player: () => ({ unlocked: 0, gifted: [], powerups: {} }),
    card: state => ({ label: NAME, className: 'full-moon', face: face(state, before, left()) }),
    tip({ movesLeft }) {
      if (movesLeft && movesLeft <= FEEL.fewMoves) return { text: movesLeft === 1 ? 'Last move' : `${movesLeft} moves left` };
      if (counts === false) return { text: 'For fun: this try doesn’t count' };
      return { text: before ? `Your best: ${points(before)}` : '' };
    },
    allows: () => true,
    isOver: () => false, // it always ends by running out of moves
    onEmpty: () => {},

    // A score only grows, so it counts from the moment it is reached, even if
    // the game is closed before the last move.
    save(action, { score }) {
      if (!isOn()) return;
      const isFirst = counts === null;
      if (isFirst) counts = left() > 0;
      if (counts && (isFirst || score > best())) profile.update((player, time) => recordWeekly(isFirst ? useTry(player, time) : player, score, time));
    },

    lost({ score }, resume, { restart }) {
      const isBest = isOn() && counts && score > before, rival = isOn() && app.racing.duel()?.rival;
      sound.reward();
      openSheet({
        title: isBest ? 'New best!' : 'The moon sets', className: 'weekly-end', mustChoose: true,
        body: [
          el('p', { class: 'wk-score', id: 'weeklyScore' }, points(score)),
          el('p', {}, !isOn() ? 'A new week has begun, with a new board. This score came too late to count.'
          : isBest ? before ? `That beats your ${points(before)}.` : 'That is your score to beat this week.'
          : before ? `Your best is still ${points(before)}.` : 'That was for fun.'),
          rival && el('p', {}, standing(rival.name, best(), rival.value)),
          isOn() && el('p', { class: 'muted small' }, left() ? `${left()} ${left() === 1 ? 'try' : 'tries'} left this week.` : 'Your tries for this week are used. You can still play for fun.'),
        ],
        actions: [
          { label: left() || !isOn() ? 'Try again' : 'Play for fun', primary: true, run() {
            if (!isOn()) return app.playWeekly();
            before = best();
            counts = null;
            restart();
          } },
          { label: 'See the duel', run() {
            app.goHome();
            openRace(app, 'duel');
          } },
          { label: 'Home', run: app.goHome },
        ],
      });
    },

    leave() {
      app.goHome();
      openRace(app, 'duel');
    },
  };
}
