// Charms between friends, on the Multiplayer screen: those waiting to be
// taken, and sending one to each friend a day.
import { CHARMS } from '../config.js';
import { canTake, charmsToSend, charmsWaiting, lifeWaitsFor, takeCharm } from '../economy/charms.js';
import { powerup } from '../economy/powerups.js';
import { readClock } from '../services/clock.js';
import { button, el } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { circleStart, inviteTo } from './circles.js';
import { emblemIcon } from './raceBoard.js';
import { rewardChips } from './rewards.js';

const nameOf = what => (what === 'life' ? 'Life' : powerup(what).short);
const aCharm = what => `${/^[AEIOU]/.test(nameOf(what)) ? 'an' : 'a'} ${what === 'life' ? 'life' : nameOf(what)}`;

const WAITS = {
  full: 'Your lives are full. A life waits here for two weeks.',
  limit: `You have taken ${CHARMS.livesADay} lives from friends today. You can take more tomorrow.`,
};

// The charms friends have sent, or null.
export function charmsBox({ profile, racing, sound }) {
  const waiting = charmsWaiting(profile.player, racing.charms().waiting);
  if (!waiting.length) return null;
  const holds = what => !canTake(profile.player, { what }, readClock());
  const why = el('p', { class: 'small', role: 'status' });
  const explain = () => { why.textContent = waiting.some(({ id, what }) => what === 'life' && !profile.player.charms.taken.includes(id)) ? WAITS[lifeWaitsFor(profile.player, readClock())] || '' : ''; };
  const row = charm => {
    const take = button('Take', () => {
      if (holds(charm.what)) return;
      const { given } = profile.update(player => takeCharm(player, charm, readClock()), 'charm'); // saved first, and only then is the server told
      racing.tookCharm(charm.id);
      sound.reward();
      take.replaceWith(rewardChips(given));
      box.querySelectorAll('[data-life]').forEach(other => { other.disabled = holds('life'); });
      explain();
    }, { class: 'rc-small', disabled: holds(charm.what), ...(charm.what === 'life' && { 'data-life': '' }) });
    return el('li', {}, emblemIcon(charm.emblem, 34), el('span', {}, el('b', {}, charm.name), el('small', {}, `sent you ${aCharm(charm.what)}`)), take);
  };
  const box = el('section', { class: 'ch-box' }, el('h3', {}, 'Charms for you'), el('ul', { class: 'ch-list' }, waiting.map(row)), why);
  explain();
  return box;
}

// Choosing a charm, and who it goes to: anyone in one of the player's circles.
// send(friend, what) asks the server; act(route, body) joins or starts a circle.
export function charmSender({ profile, racing }, { circles, send, act, say }) {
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
  const invites = circles.map(circle => inviteTo(circle, say)), some = racing.friends().length > 0;
  return { show, nodes: [
    some && [el('p', {}, 'One charm a day for each friend. A powerup comes out of your own.'), picks, list],
    el('p', { class: some ? 'small ch-who' : '' }, 'Your friends here are the people in your circles. ', some ? 'Invite someone to add them.'
    : circles.length ? 'Nobody has joined you yet. Invite someone, and then you can send each other charms.'
    : 'Join a friend’s circle with their code, or start your own and invite people.'),
    invites, !circles.length && circleStart({ act, say }),
  ].flat().filter(Boolean) };
}

