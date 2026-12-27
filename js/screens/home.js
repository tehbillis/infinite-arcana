// Home: the way into the next level, today's Moon Tasks, and a shelf of
// curios that open the rest of the game.
import { FEEL, LIVES, PAY } from '../config.js';
import { fortuneWaiting } from '../economy/fortune.js';
import { untilNextLife } from '../economy/lives.js';
import { chapterOf, isFullMoonLevel, placeInChapter, signOf } from '../levels/chapters.js';
import { cauldron, eyeOnStand, globe } from '../view/art/curios.js';
import { playWindow } from '../view/art/playWindow.js';
import { waxSeal } from '../view/art/wax.js';
import { el, painted } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { prefersLessMotion } from '../view/motion.js';
import { openApothecary } from './apothecary.js';
import { openFortune } from './fortune.js';
import { countdown, openLives } from './lives.js';
import { createMoonCloth } from './moonTasks.js';
import { openSettings } from './settings.js';

export function createHome(app) {
  const { profile } = app;
  const root = el('main', { class: 'screen home', id: 'home', hidden: true });
  const lives = el('span', {}), livesNext = el('small', {}), dust = el('span', { id: 'dust' });
  const play = el('button', { type: 'button', class: 'play-btn pb-portal', id: 'playNext', onclick: start });
  const cloth = createMoonCloth(app);
  let starting = false, windowShown = '';

  const curio = (name, art, open) => {
    const thing = painted('span', 'sh-obj', art);
    const node = el('button', { type: 'button', class: `curio sh-${name.id}` }, thing, el('span', { class: 'sh-shelf' }, el('span', { class: 'sh-plate' }, el('span', { class: 'sh-name' }, name.text))));
    // It has its own small moment, then its screen opens.
    node.addEventListener('click', () => {
      if (prefersLessMotion()) return open();
      node.classList.add('tap');
      setTimeout(() => node.classList.remove('tap'), 950);
      setTimeout(() => !root.hidden && !document.querySelector('dialog[open]') && open(), FEEL.shelfBeat);
    });
    return { node, thing };
  };
  const map = curio({ id: 'map', text: 'Star Map' }, '', app.openMap);
  const fortune = curio({ id: 'fortune', text: 'Daily Fortune' }, eyeOnStand(), () => openFortune(app));
  const shop = curio({ id: 'shop', text: 'Apothecary' }, cauldron(), () => openApothecary(app));

  root.append(
    el('div', { class: 'top-bar' },
      el('button', { class: 'pill', type: 'button', id: 'lives', 'aria-label': 'Lives', onclick: () => openLives(app) }, icon('life'), lives, livesNext),
      el('button', { class: 'pill', type: 'button', 'aria-label': 'Stardust', onclick: () => openApothecary(app) }, icon('stardust'), dust),
      el('button', { class: 'round', type: 'button', 'aria-label': 'Settings', onclick: () => openSettings(app) }, icon('gear'))),
    el('div', { class: 'title' }, el('h1', {}, 'Infinite Arcana')),
    play, cloth.root, el('nav', { class: 'shelf', 'aria-label': 'More' }, map.node, fortune.node, shop.node));

  function showPlay({ unlocked, firstWinDay }, { today }) {
    const bonus = firstWinDay !== today, now = `${unlocked} ${bonus}`;
    if (now === windowShown) return;
    windowShown = now;
    const sign = signOf(chapterOf(unlocked)), title = isFullMoonLevel(unlocked) ? 'Full Moon' : sign;
    const stage = painted('span', 'pb-stage', playWindow(sign, placeInChapter(unlocked)));
    stage.append(el('span', { class: 'pb-at pb-plate', style: { '--y': '88%' } }, el('span', { class: 'pb-label' }, 'Play'), el('span', { class: 'pb-sub' }, `Level ${unlocked} · ${title}`)));
    if (bonus) {
      const seal = painted('span', 'pb-seal', waxSeal());
      seal.append(el('span', { class: 'pb-seal-t' }, el('i', {}, 'First win'), el('b', {}, `+${PAY.firstWinOfDay}`, icon('stardust'))));
      stage.append(seal);
    }
    play.replaceChildren(stage);
    play.setAttribute('aria-label', `Play level ${unlocked}, ${title}${bonus ? `. First win today: ${PAY.firstWinOfDay} stardust` : ''}`);
    map.thing.innerHTML = globe(sign.toLowerCase());
  }

  // The next star flares and the window falls towards it, then the level opens.
  function start() {
    if (starting) return;
    const go = () => {
      starting = false;
      play.classList.remove('starting');
      app.playLevel(profile.player.unlocked);
    };
    if (prefersLessMotion()) return go();
    starting = true;
    play.classList.add('starting');
    setTimeout(go, FEEL.playStart);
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
    cloth.show();
    fortune.node.classList.toggle('waiting', fortuneWaiting(player, time));
  }

  profile.watch(() => !root.hidden && show());
  setInterval(() => !root.hidden && showLives(profile.player, profile.refresh()), 1000);

  return {
    root,
    open() {
      root.hidden = false;
      show();
    },
    hide() { root.hidden = true; },
  };
}
