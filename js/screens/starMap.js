// The Star Map: every chapter so far, its ten levels strung along a path under
// its constellation, with the next chapter waiting in the dark.
import { DECK, countPainted } from '../economy/deck.js';
import { totalStars } from '../economy/player.js';
import { chapterOf, firstOf, isFullMoonLevel, levelsIn, signOf } from '../levels/chapters.js';
import { levelStars, s4 } from '../view/art/draw.js';
import { signPath } from '../view/art/signs.js';
import { el, painted } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { openDeck } from './deck.js';
import { emblemIcon } from './raceBoard.js';

const STARS = 3;
const FACES = 3; // friends drawn at one level, before the rest are only counted
const W = 100, H = 58; // a chapter's panel, in its own units
// Five along the top, then five back along the bottom.
const PLACES = Array.from({ length: 10 }, (_, i) => {
  const across = i < 5 ? i : 9 - i;
  return [11 + across * 19.5, (i < 5 ? 19 : 45) + (across % 2 ? -3.4 : 2)];
});
const PATH = PLACES.map(([x, y], i) => {
  if (!i) return `M${x} ${y}`;
  const [px, py] = PLACES[i - 1];
  return i === 5 ? `C${px + 9} ${py + 4} ${x + 9} ${y - 4} ${x} ${y}` : `Q${(px + x) / 2} ${(py + y) / 2 + (i % 2 ? 3 : -3)} ${x} ${y}`;
}).join('');

function chapterSky(sign) {
  const { stars, lines } = levelStars(sign.toLowerCase()), at = ({ x, y }) => [14 + x * 72, 3 + y * 52];
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
<g class="map-con"><path d="${lines.map(([a, b]) => `M${at(stars[a]).join(' ')}L${at(stars[b]).join(' ')}`).join('')}"/><path class="map-stars" d="${stars.map(star => s4(...at(star), star.minor ? 0.8 : 1.5)).join('')}"/></g>
<path class="map-path" d="${PATH}"/></svg>`;
}

// The friends who have reached one level, drawn above it.
const friendsHere = friends => el('span', { class: 'map-friends' },
  el('span', { class: 'map-faces' }, friends.slice(0, FACES).map(({ emblem }) => el('i', {}, emblemIcon(emblem, 20)))),
  el('span', { class: 'map-who' }, friends.length > 1 ? `${friends.length} friends` : friends[0].name));

// Those further on than the map shows, nearest first.
const furtherOn = friends => el('section', { class: 'map-further' }, el('h2', {}, 'Further on'),
  el('ul', {}, friends.map(({ name, emblem, level }) => el('li', {}, emblemIcon(emblem, 30), el('b', {}, name), el('span', {}, `Level ${level}`)))));

export function createStarMap(app) {
  const { profile } = app;
  const total = el('span', { class: 'map-total' }), cards = el('b', {}), list = el('div', { class: 'map-list' });
  const root = el('main', { class: 'screen map', id: 'map', hidden: true },
    el('div', { class: 'map-top' }, el('button', { type: 'button', class: 'round', 'aria-label': 'Home', id: 'mapBack', onclick: app.goHome }, icon('back')), el('h1', {}, 'Star Map'), total),
    el('button', { type: 'button', class: 'button map-deck', onclick: () => openDeck(app) }, 'Your tarot deck ', cards),
    list);

  let labels = new Map(); // each level's own words, before any friends are added

  function levelNode(n, i, { unlocked, levels }) {
    const stars = levels[n]?.stars || 0, state = n > unlocked ? 'locked' : stars ? 'won' : n === unlocked ? 'next' : 'open';
    return el('button', {
      type: 'button', class: `node ${state}${isFullMoonLevel(n) ? ' moon' : ''}`, 'data-level': n, disabled: n > unlocked,
      style: { left: `${PLACES[i][0]}%`, top: `${(PLACES[i][1] / H) * 100}%` },
      'aria-label': n > unlocked ? `Level ${n}, locked` : `Level ${n}, ${stars} of ${STARS} stars`, onclick: () => app.playLevel(n),
    }, el('span', { class: 'node-orb' }, String(n)), stars > 0 && el('span', { class: 'node-stars' }, Array.from({ length: STARS }, (_, s) => el('i', { class: s < stars ? 'on' : '' }, icon('star')))));
  }

  function chapterPanel(chapter, player) {
    const sign = signOf(chapter), open = firstOf(chapter) <= player.unlocked, levels = levelsIn(chapter);
    const earned = levels.reduce((sum, n) => sum + (player.levels[n]?.stars || 0), 0);
    return el('section', { class: `chapter${open ? '' : ' dark'}`, 'data-chapter': chapter },
      el('header', {}, painted('span', 'chapter-sign', `<svg viewBox="0 0 24 24"><path d="${signPath(sign)}"/></svg>`), el('h2', {}, sign),
        el('span', { class: 'chapter-stars' }, open ? [icon('star'), `${earned}/${levels.length * STARS}`] : [icon('lock'), `Level ${firstOf(chapter)}`])),
      el('div', { class: 'chapter-sky' }, painted('div', 'chapter-art', chapterSky(sign)), levels.map((n, i) => levelNode(n, i, player))));
  }

  function showFriends(friends) {
    list.querySelectorAll('.map-friends, .map-further').forEach(node => node.remove());
    const beyond = [], at = new Map();
    for (const friend of [...friends].sort((a, b) => a.level - b.level)) {
      const node = list.querySelector(`[data-level="${friend.level}"]`);
      if (node) at.set(node, [...(at.get(node) || []), friend]);
      else if (friend.level > profile.player.unlocked) beyond.push(friend);
    }
    for (const [node, here] of at) {
      node.append(friendsHere(here));
      node.setAttribute('aria-label', `${labels.get(node)}. Here: ${here.map(({ name }) => name).join(', ')}`);
    }
    if (beyond.length) list.append(furtherOn(beyond));
  }

  return {
    root,
    open() {
      const { player } = profile, now = chapterOf(player.unlocked);
      total.replaceChildren(icon('star'), String(totalStars(player)));
      cards.textContent = `${countPainted(player)}/${DECK.length}`;
      list.replaceChildren(...Array.from({ length: now + 2 }, (_, chapter) => chapterPanel(chapter, player)));
      labels = new Map([...list.querySelectorAll('.node')].map(node => [node, node.getAttribute('aria-label')]));
      showFriends(app.racing.friends());
      app.racing.findFriends().then(friends => !root.hidden && showFriends(friends));
      root.hidden = false;
      list.querySelector(`[data-chapter="${now}"]`).scrollIntoView({ block: 'center' });
    },
    hide() { root.hidden = true; },
  };
}
