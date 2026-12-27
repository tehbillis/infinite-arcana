// The victory screen: the level's stars light up in a constellation, the score
// counts up on a gold plate, and every reward is written into a ledger. A tap
// brings it all in at once.
import { SCORE } from '../config.js';
import { claimTask, describeTasks } from '../economy/tasks.js';
import { chapterOf, isFullMoonLevel, signOf } from '../levels/chapters.js';
import { waxSeal } from '../view/art/wax.js';
import { lightStar, winChart } from '../view/art/winChart.js';
import { artIcon } from '../view/artIcon.js';
import { button, el, painted } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { prefersLessMotion } from '../view/motion.js';
import { goalIcon, goalThings } from './goals.js';
import { taskCard } from './moonTasks.js';
import { price } from './rewards.js';
import { openSheet } from './sheet.js';

const STARS = 3, STAR_ART = 48;
const FIRST_STAR = 350, STAR_GAP = 420, STARS_LAND = 500; // ms
const ROW_GAP = 170, COUNT_TIME = 900;
// What is struck on each reward's medallion.
const MEDALS = {
  level: () => icon('stardust'), stars: () => icon('star'), fullMoon: () => artIcon({ kind: 'moon' }, 26),
  firstOfDay: () => painted('span', 'wax', waxSeal()),
};

// Steps that happen in time, or all at once when hurried.
function createSequence() {
  const steps = [];
  return {
    at(time, run) {
      const step = { run, timer: setTimeout(() => step.go(), time), go(hurried = false) {
        clearTimeout(step.timer);
        step.go = () => {};
        run(hurried);
      } };
      steps.push(step);
    },
    finish: () => steps.forEach(step => step.go(true)),
  };
}

function countUp(node, value) {
  const start = performance.now();
  const tick = now => {
    const left = 1 - Math.min(1, Math.max(0, (now - start) / COUNT_TIME));
    if (node.dataset.done) return;
    node.textContent = Math.round(value * (1 - left ** 3)).toLocaleString();
    if (left) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return () => {
    node.dataset.done = 'true';
    node.textContent = value.toLocaleString();
  };
}

const stat = (picture, value, words, bonus) => el('div', { class: 'v-stat v-wait' }, picture, el('b', {}, String(value)), el('span', {}, words), bonus && el('em', {}, bonus));
const row = (medal, title, end, className = '') => el('div', { class: `v-row v-wait ${className}` }, el('span', { class: 'v-medal' }, medal), el('span', { class: 'v-title' }, title), el('span', { class: 'v-end' }, end));

export function showWin({ profile, sound, haptics }, { n, state, lines, newBest }, { onNext, onReplay, onHome }) {
  const sign = signOf(chapterOf(n)), moon = isFullMoonLevel(n), sequence = createSequence();
  const chart = painted('div', 'v-sky', winChart(sign)), score = el('span', { id: 'finalScore' }, '0');
  const purse = el('p', { class: 'v-purse v-wait' });
  const showPurse = () => purse.replaceChildren('You now have ', price(profile.player.stardust.toLocaleString()));

  const stats = [
    ...state.goals.map(goal => stat(goalIcon(goal, STAR_ART), goal.total, goalThings(goal, goal.total))),
    state.movesLeft > 0 && stat(artIcon({ special: 'cometRow' }, STAR_ART), state.movesLeft, state.movesLeft === 1 ? 'move to spare' : 'moves to spare', `+${(state.movesLeft * SCORE.spareMove).toLocaleString()} points`),
  ].filter(Boolean);

  // A finished Moon Task can be claimed without going home for it.
  function taskRow(task) {
    const claim = button(['Claim', price(task.pays)], () => {
      profile.update(player => claimTask(player, task.id));
      sound.reward();
      haptics.buzz(20);
      claim.replaceWith(el('span', { class: 'v-claimed' }, 'Claimed'));
      showPurse();
    }, { class: 'mc-claim', 'aria-label': `Claim ${task.pays} stardust for: ${task.text}` });
    return row(taskCard(task), task.text, claim, 'ready');
  }
  const tasks = describeTasks(profile.player), going = tasks.filter(task => !task.done);
  const rows = [
    ...lines.map(({ id, label, stardust }) => row(MEDALS[id](), label, price(`+${stardust}`), id === 'firstOfDay' ? 'special' : '')),
    ...tasks.filter(task => task.done && !task.claimed).map(taskRow),
    going.length > 0 && el('div', { class: 'v-tasks v-wait' }, going.map(task => el('div', {}, taskCard(task), el('b', {}, `${task.progress}/${task.goal}`), task.text))),
  ].filter(Boolean);
  const best = newBest && el('p', { class: 'v-best v-wait' }, '✦ New best! ✦');
  const complete = lines.some(line => line.id === 'fullMoon') && el('p', { class: 'v-best v-wait' }, `✦ ${sign} is complete! ✦`);

  const body = el('div', { class: 'victory' },
    el('div', { class: 'v-chart', role: 'img', 'aria-label': `${state.stars} of ${STARS} stars` }, el('p', { class: 'v-sign' }, sign, el('span', {}, ` · level ${n}`)), chart),
    el('p', { class: 'v-plate' }, score),
    complete, best,
    el('div', { class: 'v-stats' }, stats),
    rows.length > 0 && el('section', { class: 'v-ledger' }, el('h3', {}, lines.length ? 'Rewards' : 'Moon Tasks'), rows),
    purse);
  showPurse();
  const { content } = openSheet({
    title: moon ? 'Full Moon conquered!' : 'Victory!', className: `win${moon ? ' full-moon' : ''}`, mustChoose: true, body: [body],
    actions: [{ label: 'Next level', primary: true, run: onNext }, { label: 'Play again', run: onReplay }, { label: 'Home', run: onHome }],
  });

  const settleScore = countUp(score, state.score);
  for (let i = 0; i < state.stars; i++) {
    sequence.at(FIRST_STAR + i * STAR_GAP, hurried => {
      lightStar(chart, i, hurried);
      if (hurried) return;
      sound.star(i);
      haptics.buzz(20);
    });
  }
  const landed = FIRST_STAR + (state.stars - 1) * STAR_GAP + STARS_LAND;
  sequence.at(Math.max(landed, COUNT_TIME), settleScore);
  // On a small screen it scrolls to keep up with the rewards.
  [complete, best, ...stats, ...rows, purse].filter(Boolean).forEach((node, i) => sequence.at(landed + i * ROW_GAP, hurried => {
    node.classList.remove('v-wait');
    if (!hurried && (rows.includes(node) || node === purse)) content.scrollTo({ top: node.offsetTop + node.offsetHeight - content.clientHeight, behavior: 'smooth' });
  }));
  body.addEventListener('pointerdown', sequence.finish);
  if (prefersLessMotion()) sequence.finish();
}
