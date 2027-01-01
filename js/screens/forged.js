// A level from the Moon Forge, as the play screen runs it. It has no place in
// the campaign, so nobody's powerups or streak come into it: only the level, the
// moves the bot thought fair, and a life if it is lost.
import { FEEL, PAY } from '../config.js';
import { companyFor } from '../economy/company.js';
import { bestForged, isKept, keepForged, loseForged, winForged } from '../economy/forge.js';
import { DIFFICULTIES, adviceFor, forgedLevel, nameOf } from '../levels/forge.js';
import { opensAt } from '../levels/introductions.js';
import { startLevel } from '../levels/startLevel.js';
import { challengeLink, share } from '../services/share.js';
import { button, el } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { openForge } from './forge.js';
import { goalCount } from './goals.js';
import { price } from './rewards.js';
import { openSheet } from './sheet.js';
import { cardFace } from './startCard.js';

const ROOMS = ['teal', 'violet', 'crimson', 'indigo']; // by difficulty
const points = score => score.toLocaleString();

export function challenge(code, score, say) {
  const link = challengeLink(code, score);
  return share(`${score ? `I scored ${points(score)} on “${nameOf(code)}”. Can you beat it` : `I made a level for you: “${nameOf(code)}”. Can you win it`} in Infinite Arcana? ${link}`, say, `Send your friend this code: ${code}`);
}

// tuning: from tuneForged. beat: a friend's score, if they sent one.
export function forgedSession(app, { code, tuning, beat = 0 }) {
  const { profile, sound } = app, def = forgedLevel(code, tuning), { difficulty } = def, name = nameOf(code);
  const newTry = () => startLevel(def, 1 + Math.floor(Math.random() * 1e6)); // the same board, and falls of its own
  const advice = adviceFor(code, id => profile.player.unlocked >= opensAt(id));
  const again = () => app.playForged({ code, tuning, beat });
  const toForge = () => {
    app.goHome();
    openForge(app, { code, beat });
  };
  const start = newTry();

  return {
    name: DIFFICULTIES[difficulty],
    company: companyFor(profile.player, profile.player.unlocked),
    noPowers: true,
    start,
    player: () => ({ unlocked: 0, gifted: [], powerups: {} }),
    card: state => ({ label: name, className: 'fg-card', face: cardFace(state, {
      top: DIFFICULTIES[difficulty], room: ROOMS[difficulty], title: name, best: bestForged(profile.player, code),
      note: beat > 0 && el('p', { class: 'fg-beat' }, 'A friend scored ', el('b', {}, points(beat)), '. Beat it!'),
    }) }),
    tip({ moves, movesLeft, goals, status }) {
      if (!moves) return { text: advice };
      if (status !== 'playing' || movesLeft > FEEL.fewMoves) return {};
      return { text: `${movesLeft === 1 ? 'Last move' : `${movesLeft} moves left`}. Still to go: ${goals.filter(goal => goal.left).map(goal => goalCount(goal, goal.left)).join(' and ')}.` };
    },
    allows: () => true,
    isOver: state => state.status === 'won',
    onEmpty: () => {},

    save(action, after) {
      if (after.status === 'won') return profile.update(player => winForged(player, def, after), 'forge');
      if (after.status === 'lost') profile.update(loseForged);
      return null;
    },

    over({ score, stars }, { stardust, newBest }) {
      const said = el('p', { class: 'fg-said', role: 'status' }), beaten = beat > 0 && score > beat;
      const keep = button('Keep it on my shelf', () => {
        profile.update(player => keepForged(player, code));
        keep.replaceWith(el('p', { class: 'muted' }, 'It is on your shelf.'));
      }, { class: 'fg-quiet' });
      sound.reward();
      openSheet({
        title: beaten ? 'Challenge won!' : 'Victory!', className: 'fg-end', mustChoose: true,
        body: [
          el('p', { class: 'fg-stars', role: 'img', 'aria-label': `${stars} of 3 stars` }, [1, 2, 3].map(n => el('span', { class: n <= stars ? 'on' : '' }, icon('star')))),
          el('p', { class: 'wk-score', id: 'forgeScore' }, points(score)),
          beat > 0 && el('p', {}, beaten ? `You beat your friend’s ${points(beat)}.` : `Your friend’s ${points(beat)} still stands.`),
          newBest && el('p', {}, 'A new best on this level!'),
          stardust > 0 && el('p', {}, 'First win: ', price(`+${stardust}`)),
          isKept(profile.player, code) ? null : keep, said,
        ].filter(Boolean),
        actions: [
          { label: 'Challenge a friend', primary: true, stays: true, run: () => challenge(code, score, text => { said.textContent = text; }) },
          { label: 'Play again', run: again },
          { label: 'Back to the Forge', run: toForge },
        ],
      });
    },

    lost({ goals }) {
      sound.lose();
      openSheet({
        title: 'Out of moves', className: 'fg-end', mustChoose: true,
        body: [el('p', {}, `Still to go: ${goals.filter(goal => goal.left).map(goal => goalCount(goal, goal.left)).join(' and ')}.`), el('p', { class: 'muted' }, `It took a life. You have ${profile.player.lives} left.`)],
        actions: [{ label: 'Try again', primary: true, run: again }, { label: 'Back to the Forge', run: toForge }],
      });
    },

    leave({ moves, status }) {
      if (status !== 'playing') return; // its sheet is on the way
      if (!moves) return toForge();
      openSheet({
        title: 'Leave this level?', body: [el('p', {}, 'Leaving now uses a life.')],
        actions: [{ label: 'Keep playing', primary: true }, { label: 'Leave', note: 'uses a life', run() {
          profile.update(loseForged);
          toForge();
        } }],
      });
    },
  };
}

export const firstWinPay = difficulty => PAY.forge[difficulty];
