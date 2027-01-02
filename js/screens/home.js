// Home: the way into the next level, today's Moon Tasks, how the week's duel
// and race stand, and a shelf of curios that open the rest of the game.
import { FEEL, LIVES, PAY, RACE } from '../config.js';
import { mustChooseDeck } from '../economy/decks.js';
import { forgeIsOpen } from '../economy/forge.js';
import { fortuneWaiting } from '../economy/fortune.js';
import { untilNextLife } from '../economy/lives.js';
import { raceToSuggest } from '../economy/race.js';
import { CHAPTER_LENGTH, chapterOf, isFullMoonLevel, placeInChapter, signOf } from '../levels/chapters.js';
import { boxOfCards, cardOnStand, flask, globe } from '../view/art/curios.js';
import { toadstoolHouse } from '../view/art/toadstool.js';
import { hasPictures, pictureOf, usedDeck } from '../view/deckArt.js';
import { el, painted } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { prefersLessMotion } from '../view/motion.js';
import { wornTheme } from '../view/pieceArt.js';
import { playOrb, rosette } from '../view/playOrb.js';
import { openDecks } from './decks.js';
import { openForge } from './forge.js';
import { openFortune } from './fortune.js';
import { countdown, openLives } from './lives.js';
import { createLuckRow } from './luck.js';
import { openMarket } from './market.js';
import { createMoonCloth } from './moonTasks.js';
import { openRace } from './race.js';
import { createRivals } from './rivals.js';
import { openSettings } from './settings.js';
import { sheetIsOpen } from './sheet.js';

export function createHome(app) {
  const { profile } = app;
  const root = el('main', { class: 'screen home', id: 'home', hidden: true });
  const lives = el('span', {}), livesNext = el('small', {}), dust = el('span', { id: 'dust' });
  const play = el('button', { type: 'button', class: 'play-btn', id: 'playNext', onclick: start });
  const cloth = createMoonCloth(app), luck = createLuckRow(app), rivals = createRivals(app);
  let starting = false, playShown = '', deckShown = '';

  const curio = (name, art, open) => {
    const thing = painted('span', 'sh-obj', art);
    const node = el('button', { type: 'button', class: `curio sh-${name.id}` }, thing, el('span', { class: 'sh-shelf' }, el('span', { class: 'sh-plate' }, el('span', { class: 'sh-name' }, name.text))));
    // It has its own small moment, then its screen opens.
    node.addEventListener('click', () => {
      app.playData.used(name.id);
      if (prefersLessMotion()) return open();
      node.classList.add('tap');
      setTimeout(() => node.classList.remove('tap'), 950);
      setTimeout(() => !root.hidden && !document.querySelector('dialog[open]') && open(), FEEL.shelfBeat);
    });
    return { node, thing };
  };
  const map = curio({ id: 'map', text: 'Star Map' }, '', app.openMap);
  const fortune = curio({ id: 'fortune', text: [el('span', { class: 'sh-long' }, 'Daily '), 'Fortune'] }, '', () => openFortune(app));
  const shop = curio({ id: 'shop', text: 'Market' }, toadstoolHouse(), () => openMarket(app));
  const decks = curio({ id: 'decks', text: [el('span', { class: 'sh-long' }, 'Tarot '), 'Decks'] }, boxOfCards(), () => openDecks(app));
  const forge = curio({ id: 'forge', text: 'Forge' }, flask(), () => openForge(app));
  const shelf = el('nav', { class: 'shelf', 'aria-label': 'More' }, map.node, fortune.node, shop.node, decks.node);

  root.append(
    el('div', { class: 'top-bar' },
      el('button', { class: 'pill', type: 'button', id: 'lives', 'aria-label': 'Lives', onclick: () => openLives(app) }, icon('life'), lives, livesNext),
      el('button', { class: 'pill', type: 'button', 'aria-label': 'Stardust', onclick: () => openMarket(app) }, icon('stardust'), dust),
      el('button', { class: 'round', type: 'button', 'aria-label': 'Settings', onclick: () => openSettings(app) }, icon('gear'))),
    el('div', { class: 'title' }, el('h1', {}, 'Infinite Arcana')),
    luck.root, play, cloth.root, rivals.root, shelf);

  // Multiplayer introduces itself once, to someone who hasn't found it.
  function suggestRace(player) {
    if (app.racing.hasServer() && raceToSuggest(player)) setTimeout(() => !root.hidden && raceToSuggest(profile.player) && !sheetIsOpen() && openRace(app), RACE.inviteAfter);
  }

  function showPlay({ unlocked, firstWinDay }, { today }) {
    const bonus = firstWinDay !== today, now = `${unlocked} ${bonus} ${wornTheme()}`;
    if (now === playShown) return;
    playShown = now;
    const sign = signOf(chapterOf(unlocked)), title = isFullMoonLevel(unlocked) ? 'Full Moon' : sign;
    const stage = el('span', { class: 'orb-stage' }, playOrb(placeInChapter(unlocked) / CHAPTER_LENGTH),
      el('span', { class: `orb-label${isFullMoonLevel(unlocked) ? ' full-moon' : ''}` }, el('b', {}, 'Play'), el('small', {}, `Level ${unlocked} · ${title}`)),
      bonus && el('span', { class: 'orb-rosette' }, rosette(), el('span', { class: 'orb-rosette-text' }, el('i', {}, 'First win'), el('b', {}, `+${PAY.firstWinOfDay}`, icon('stardust')))));
    play.replaceChildren(stage);
    play.setAttribute('aria-label', `Play level ${unlocked}, ${title}${bonus ? `. First win today: ${PAY.firstWinOfDay} stardust` : ''}`);
    map.thing.innerHTML = globe(sign.toLowerCase());
  }

  // The card on its stand is from the deck in use.
  function showCard() {
    const now = usedDeck();
    if (now === deckShown) return;
    deckShown = now;
    fortune.thing.innerHTML = cardOnStand(hasPictures(now) && pictureOf(now, 'back'));
  }

  // The pieces spiral into the moon and the ball fills with light, then the level opens.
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
    showCard();
    luck.show();
    cloth.show();
    if (forgeIsOpen(player) && !forge.node.isConnected) shop.node.after(forge.node);
    rivals.show();
    suggestRace(player);
    shelf.classList.toggle('five', shelf.children.length === 5);
    decks.node.classList.toggle('waiting', mustChooseDeck(player));
    fortune.node.classList.toggle('waiting', fortuneWaiting(player, time));
  }

  profile.watch(() => !root.hidden && show());
  setInterval(() => !root.hidden && !document.hidden && showLives(profile.player, profile.refresh()), 1000);

  return {
    root,
    open() {
      root.hidden = false;
      show();
    },
    hide() { root.hidden = true; },
  };
}
