// Charms between friends, on the Multiplayer screen: those waiting to be
// taken, and sending one to each friend a day.
import { canTake, charmsToSend, charmsWaiting, takeCharm } from '../economy/charms.js';
import { powerup } from '../economy/powerups.js';
import { button, el } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { emblemIcon } from './raceBoard.js';
import { rewardChips } from './rewards.js';

const nameOf = what => (what === 'life' ? 'Life' : powerup(what).short);
const aCharm = what => `${/^[AEIOU]/.test(nameOf(what)) ? 'an' : 'a'} ${what === 'life' ? 'life' : nameOf(what)}`;

// The charms friends have sent, or null.
export function charmsBox({ profile, racing, sound }) {
  const waiting = charmsWaiting(profile.player, racing.charms().waiting);
  if (!waiting.length) return null;
  const row = charm => {
    const take = button('Take', () => {
      if (!canTake(profile.player, charm)) return;
      const { given } = profile.update(player => takeCharm(player, charm), 'charm'); // saved first, and only then is the server told
      racing.tookCharm(charm.id);
      sound.reward();
      take.replaceWith(rewardChips(given));
      box.querySelectorAll('[data-life]').forEach(other => { other.disabled = !canTake(profile.player, { what: 'life' }); });
    }, { class: 'rc-small', disabled: !canTake(profile.player, charm), ...(charm.what === 'life' && { 'data-life': '' }) });
    return el('li', {}, emblemIcon(charm.emblem, 34), el('span', {}, el('b', {}, charm.name), el('small', {}, `sent you ${aCharm(charm.what)}`)), take);
  };
  const box = el('section', { class: 'ch-box' }, el('h3', {}, 'Charms for you'), el('ul', { class: 'ch-list' }, waiting.map(row)),
    waiting.some(({ what }) => what === 'life') && !canTake(profile.player, { what: 'life' }) && el('p', { class: 'small' }, 'Your lives are full. A life waits here for two weeks.'));
  return box;
}

// Choosing a charm, and who it goes to. send(friend, what) asks the server.
export function charmSender({ profile, racing }, send) {
  let what = 'life';
  const list = el('ul', { class: 'ch-list' }), picks = el('div', { class: 'ch-picks', role: 'radiogroup', 'aria-label': 'Which charm to send' });
  function show() {
    const { player } = profile, friends = racing.friends(), { sent } = racing.charms(), choices = charmsToSend(player);
    if (!choices.includes(what)) what = 'life';
    picks.replaceChildren(...choices.map(id => el('label', { class: 'ch-pick' }, el('input', { type: 'radio', name: 'charm', value: id, checked: id === what, onchange: () => { what = id; } }),
      icon(id), el('b', {}, nameOf(id)), el('small', {}, id === 'life' ? 'Free to send' : `You have ${player.powerups[id]}`))));
    list.replaceChildren(...friends.map(friend => el('li', {}, emblemIcon(friend.emblem, 34), el('span', {}, el('b', {}, friend.name), el('small', {}, `Level ${friend.level}`)),
      sent.includes(friend.id) ? el('small', { class: 'ch-sent' }, 'Sent today') : button('Send', () => send(friend, what), { class: 'rc-small', 'aria-label': `Send a charm to ${friend.name}` }))));
  }
  show();
  return { nodes: [el('p', {}, 'One charm a day for each friend. A powerup comes out of your own.'), picks, list], show };
}

