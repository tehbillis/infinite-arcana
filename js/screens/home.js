// Home: the next level, today's rewards, and the levels a chapter at a time.
import { LIVES, PAY } from '../config.js';
import { fortuneWaiting } from '../economy/fortune.js';
import { untilNextLife } from '../economy/lives.js';
import { describeTasks, tasksToClaim } from '../economy/tasks.js';
import { chapterOf, isFullMoonLevel, levelsIn, signOf } from '../levels/chapters.js';
import { artIcon } from '../view/artIcon.js';
import { button, el } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { openApothecary } from './apothecary.js';
import { openFortune } from './fortune.js';
import { countdown, openLives } from './lives.js';
import { openMoonTasks, taskMoon } from './moonTasks.js';
import { openSettings } from './settings.js';

const STARS = 3;

export function createHome(app) {
  const { profile } = app;
  const root = el('main', { class: 'screen home', id: 'home', hidden: true });
  const lives = el('span', {}), livesNext = el('small', {}), dust = el('span', { id: 'dust' });
  let chapter = 0; // the one on show
  const play = el('div', { class: 'play-spot' }), daily = el('div', { class: 'daily' }), levels = el('div', { class: 'chapter' });

  root.append(
    el('div', { class: 'top-bar' },
      el('button', { class: 'pill', type: 'button', id: 'lives', onclick: () => openLives(app) }, icon('life'), lives, livesNext),
      el('button', { class: 'pill', type: 'button', onclick: () => openApothecary(app) }, icon('stardust'), dust),
      el('button', { class: 'round', type: 'button', 'aria-label': 'Settings', onclick: () => openSettings(app) }, icon('gear'))),
    el('div', { class: 'title' }, el('div', { class: 'title-art' }, artIcon({ kind: 'crystal' }, 44), artIcon({ kind: 'moon' }, 72), artIcon({ kind: 'potion' }, 44)), el('h1', {}, 'Infinite Arcana')),
    play, daily, levels);

  function showPlay({ unlocked, firstWinDay }, { today }) {
    play.replaceChildren(
      button(isFullMoonLevel(unlocked) ? `Level ${unlocked}: Full Moon` : `Play level ${unlocked}`, () => app.playLevel(unlocked), { class: 'button primary big', id: 'playNext' }),
      ...(firstWinDay === today ? [] : [el('p', { class: 'badge' }, icon('stardust'), `${PAY.firstWinOfDay} for your first win today`)]));
  }

  function showDaily(player, time) {
    const card = (title, note, waiting, onclick, art) => el('button', { type: 'button', class: `daily-card${waiting ? ' waiting' : ''}`, onclick }, art, el('strong', {}, title), el('small', {}, note));
    const waiting = fortuneWaiting(player, time), claims = tasksToClaim(player);
    daily.replaceChildren(
      card('Daily Fortune', waiting ? 'Draw a card' : 'Back tomorrow', waiting, () => openFortune(app), el('div', { class: 'mini-card' }, '☾')),
      card('Moon Tasks', claims ? 'Ready to claim' : 'Three for today', claims > 0, () => openMoonTasks(app), el('div', { class: 'mini-moons' }, describeTasks(player).map(taskMoon))),
      card('Apothecary', 'Spend stardust', false, () => openApothecary(app), icon('cauldron')));
  }

  function showLevels({ unlocked, levels: won }) {
    const turn = by => () => {
      chapter += by;
      showLevels(profile.player);
    };
    const heading = el('div', { class: 'chapter-heading' },
      button(icon('back'), turn(-1), { class: 'round', id: 'chapterBack', 'aria-label': 'Earlier levels', disabled: chapter === 0 }),
      el('h2', {}, signOf(chapter)),
      button(icon('back'), turn(1), { class: 'round forward', 'aria-label': 'Later levels', disabled: chapter >= chapterOf(unlocked) }));
    const grid = el('div', { class: 'levels', role: 'group', 'aria-label': `Levels in ${signOf(chapter)}` }, levelsIn(chapter).map(n => {
      const stars = won[n]?.stars || 0;
      return el('button', { type: 'button', class: `level${isFullMoonLevel(n) ? ' full-moon' : ''}`, 'data-level': n, disabled: n > unlocked, 'aria-label': `Level ${n}, ${stars} of ${STARS} stars`, onclick: () => app.playLevel(n) },
        String(n), el('span', { class: 'level-stars' }, Array.from({ length: STARS }, (_, i) => el('i', { class: i < stars ? 'on' : '' }))));
    }));
    levels.replaceChildren(heading, grid);
  }

  function showLives(player, time) {
    lives.textContent = String(player.lives);
    livesNext.textContent = player.lives >= LIVES.max ? 'full' : countdown(untilNextLife(player, time));
  }

  function show() {
    const time = profile.refresh(), { player } = profile;
    dust.textContent = player.stardust.toLocaleString();
    showLives(player, time);
    showPlay(player, time);
    showDaily(player, time);
    showLevels(player);
  }

  profile.watch(() => !root.hidden && show());
  setInterval(() => !root.hidden && showLives(profile.player, profile.refresh()), 1000);

  return {
    root,
    open() {
      root.hidden = false;
      chapter = chapterOf(profile.player.unlocked);
      show();
    },
    hide() { root.hidden = true; },
  };
}
