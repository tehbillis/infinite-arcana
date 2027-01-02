// The victory screen: a tarot card where the level's stars land one by one, the
// score counts up and every reward is listed. A tap brings it all in at once.
import { SCORE } from '../config.js';
import { mustChooseDeck } from '../economy/decks.js';
import { familiarToShow } from '../economy/familiars.js';
import { claimTask, describeTasks } from '../economy/tasks.js';
import { chapterOf, isFullMoonLevel, signOf } from '../levels/chapters.js';
import { goldStar, hollowStar } from '../view/art/cardArt.js';
import { artIcon } from '../view/artIcon.js';
import { roomPicture } from '../view/card.js';
import { button, el, painted } from '../view/dom.js';
import { prefersLessMotion } from '../view/motion.js';
import { newCard, waitingCard } from './deck.js';
import { openDecks } from './decks.js';
import { luckWon } from './luck.js';
import { taskIcon } from './moonTasks.js';
import { price } from './rewards.js';
import { openSheet } from './sheet.js';

const STARS = 3, WIDE = 330, ICON = 30; // the last two in CSS pixels
const FIRST_STAR = 350, STAR_GAP = 420, STARS_LAND = 500; // ms
const ROW_GAP = 170, COUNT_TIME = 900;
const ICONS = {
  level: () => artIcon({ kind: 'moon' }, ICON), stars: () => painted('span', 'star-icon', goldStar), fullMoon: () => artIcon({ familiar: 'owl' }, ICON), firstOfDay: () => artIcon({ special: 'prism' }, ICON),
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

const row = (picture, title, end, className = '') => el('div', { class: `v-row v-wait ${className}` }, el('span', { class: 'v-icon' }, picture), el('span', { class: 'v-title' }, title), el('span', { class: 'v-end' }, end));
const starSocket = () => el('span', { class: 'v-star', 'aria-hidden': 'true' }, painted('span', '', hollowStar), painted('span', 'v-gold', goldStar));

export function showWin(app, { n, state, lines, reward, card, newBest }, { onNext, onReplay, onHome }) {
  const { profile, sound, haptics } = app;
  const sign = signOf(chapterOf(n)), moon = isFullMoonLevel(n), sequence = createSequence();
  const stars = Array.from({ length: STARS }, starSocket), score = el('span', { id: 'finalScore' }, '0');
  const purse = el('p', { class: 'v-purse v-wait' });
  const showPurse = () => purse.replaceChildren('You now have ', price(profile.player.stardust.toLocaleString()));

  const { movesLeft } = state;
  const spare = movesLeft > 0 && el('p', { class: 'v-spare v-wait' }, `${movesLeft} ${movesLeft === 1 ? 'move' : 'moves'} to spare `, el('b', {}, `+${(movesLeft * SCORE.spareMove).toLocaleString()} points`));

  // A finished Moon Task can be claimed without going home for it.
  function taskRow(task) {
    const claim = button(['Claim', price(task.pays)], () => {
      profile.update(player => claimTask(player, task.id), 'tasks');
      sound.reward();
      haptics.buzz(20);
      claim.replaceWith(el('span', { class: 'v-claimed' }, 'Claimed'));
      showPurse();
    }, { class: 'mc-claim', 'aria-label': `Claim ${task.pays} stardust for: ${task.text}` });
    return row(taskIcon(task, ICON), task.text, claim, 'ready');
  }
  const tasks = describeTasks(profile.player), going = tasks.filter(task => !task.done);
  const luck = reward && luckWon(profile.player, { reward, isNew: lines.some(line => line.id === 'level') });
  // A tarot card with no deck to go in waits here until one is chosen.
  const waiting = mustChooseDeck(profile.player) && waitingCard(() => openDecks(app, { choosing: true, onChosen(chosen) {
    const row = newCard(chosen, profile.player);
    row.classList.remove('v-wait');
    waiting.replaceWith(row);
  } }));
  const rows = [
    waiting || (card && newCard(card, profile.player)),
    ...lines.map(({ id, label, stardust }) => row(ICONS[id](), label, price(`+${stardust}`))),
    ...tasks.filter(task => task.done && !task.claimed).map(taskRow),
    luck && luck.node,
    going.length > 0 && el('div', { class: 'v-tasks v-wait' }, going.map(task => el('div', { role: 'img', 'aria-label': `${task.text}: ${task.progress} of ${task.goal}` }, taskIcon(task, ICON), el('b', {}, `${task.progress}/${task.goal}`)))),
  ].filter(Boolean);
  const best = newBest && el('p', { class: 'v-best v-wait' }, '✦ New best! ✦');
  const complete = lines.some(line => line.id === 'fullMoon') && el('p', { class: 'v-best v-wait' }, `✦ ${sign} is complete! ✦`);
  const title = moon ? 'Full Moon conquered!' : 'Victory!';

  const picture = roomPicture(moon ? 'indigo' : 'amber', [{ familiar: familiarToShow(profile.player, moon) }], { wide: WIDE, size: 28, y: 70, fullMoon: moon });
  picture.removeAttribute('aria-hidden');
  picture.append(el('div', { class: 'v-stars', role: 'img', 'aria-label': `${state.stars} of ${STARS} stars` }, stars));
  const body = el('div', { class: 'victory card' },
    el('span', { class: 'card-top' }, `${sign} · level ${n}`), picture,
    el('div', { class: 'ribbon' }, el('h2', {}, title)),
    el('p', { class: 'v-score' }, score),
    complete, best, spare,
    rows.length > 0 && el('section', { class: 'v-ledger', 'aria-label': lines.length ? 'Rewards' : 'Moon Tasks' }, rows),
    purse);
  showPurse();
  const { content } = openSheet({
    title, heading: false, className: `bare win${moon ? ' full-moon' : ''}`, mustChoose: true, body: [body],
    actions: [{ label: 'Next level', primary: true, run: onNext }, { label: 'Play again', run: onReplay }, { label: 'Home', back: true, run: onHome }],
  });

  const settleScore = countUp(score, state.score);
  for (let i = 0; i < state.stars; i++) {
    sequence.at(FIRST_STAR + i * STAR_GAP, hurried => {
      stars[i].classList.add('lit');
      if (hurried) return;
      sound.star(i);
      haptics.buzz(20);
    });
  }
  const landed = FIRST_STAR + (state.stars - 1) * STAR_GAP + STARS_LAND;
  sequence.at(Math.max(landed, COUNT_TIME), settleScore);
  // On a small screen it scrolls to keep up with the rewards.
  let time = landed;
  for (const node of [complete, best, spare, ...rows, purse].filter(Boolean)) {
    sequence.at(time, hurried => {
      node.classList.remove('v-wait');
      if (!hurried && (rows.includes(node) || node === purse)) content.scrollTo({ top: node.offsetTop + node.offsetHeight - content.clientHeight, behavior: 'smooth' });
    });
    time += ROW_GAP;
    if (node !== luck?.node) continue;
    // The new stars go in, and a full reward opens.
    for (const [wait, act] of luck.acts) {
      time += wait;
      sequence.at(time, hurried => {
        act();
        if (!hurried) sound.reward();
      });
    }
  }
  body.addEventListener('pointerdown', sequence.finish);
  if (prefersLessMotion()) sequence.finish();
}
