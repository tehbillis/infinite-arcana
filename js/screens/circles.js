// A player's groups: the one round the fire, inviting people, and looking after
// it. The server calls them circles.
import { BREW, RACE } from '../config.js';
import { fullness, totalOf } from '../economy/brew.js';
import { cleanName } from '../economy/race.js';
import { groupLink, share } from '../services/share.js';
import { glassCauldron } from '../view/art/brew.js';
import { crown, gladeScene } from '../view/art/glade.js';
import { button, el, painted, sure } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { boardRows, emblemIcon, ranked } from './raceBoard.js';

const SMALL = { class: 'rc-small' };

export const invite = ({ name, code }, say) =>
  share(`Play Infinite Arcana with me! This link brings you straight into my group, “${name}”: ${groupLink(code)}\nAlready have the app? The group’s code is ${code}`, say, `Send your friend this code: ${code}`);
export const inviteTo = (circle, say) => button(`Invite to ${circle.name}`, () => invite(circle, say), { class: 'button ch-invite' });

// Where people sit round the fire, by hundredths across and down; the player is in front.
const SEATS = [[17, 25], [83, 25], [17, 51], [83, 51], [17, 77], [83, 77]];

// The clearing. circle: null for someone in no group yet. people: everyone in it but the player.
export function glade({ circle, people, me, open, openPot, asked }) {
  const sitting = ranked(people, 'stars').slice(0, RACE.seats), full = circle ? fullness(totalOf(circle.members, 'now')) : 0;
  const best = Math.max(me.stars, ...people.map(({ stars }) => stars || 0));
  const seat = (person, [x, y]) => el('button', { type: 'button', class: `vl-seat${person.you ? ' you' : ''}`, style: { left: `${x}%`, top: `${y}%` }, onclick: () => open(person) },
    people.length > 0 && best > 0 && person.stars === best && painted('span', 'vl-crowned', crown()), emblemIcon(person.emblem, 72),
    el('span', { class: 'vl-tag' }, el('b', {}, person.you ? 'You' : person.name), icon('star'), String(person.stars || 0)));
  const empty = SEATS[sitting.length];
  return el('div', { class: 'vl-glade' }, painted('div', '', gladeScene()),
    el('button', { type: 'button', class: 'vl-pot', 'aria-label': `The cauldron you fill together, ${Math.floor(full * 100)}% full`, onclick: openPot }, painted('span', '', glassCauldron(full, BREW.marks.length))),
    sitting.map((person, i) => seat(person, SEATS[i])), seat(me, [50, 84]),
    empty && el('button', { type: 'button', class: 'vl-seat vl-empty', style: { left: `${empty[0]}%`, top: `${empty[1]}%` }, onclick: asked }, el('span', { 'aria-hidden': 'true' }, '+'), el('span', { class: 'vl-tag' }, el('b', {}, 'Invite'))));
}

// Everyone in the group, and what its owner or a member can do.
export function groupDetails({ circle, people, me, open, act, say }) {
  const { id, name, code, owner } = circle;
  return el('section', { class: 'rc-circle' },
    el('h3', { class: 'vl-head' }, name),
    boardRows(ranked([...people, me], 'stars'), 'stars', open),
    el('div', { class: 'rc-invite' }, el('span', {}, 'Code ', el('b', {}, code)), button('Invite', () => invite(circle, say), SMALL)),
    el('details', {}, el('summary', {}, owner ? 'Look after this group' : 'Leave this group'),
      owner && people.map(person => el('div', { class: 'line' }, person.name, sure('Remove', 'Sure?', () => act('circle_remove', { circle: id, racer: person.id }), SMALL))),
      owner && el('div', { class: 'line' }, 'Stop the old code and links working', sure('New code', 'Sure?', () => act('circle_new_code', { circle: id }), SMALL)),
      owner ? el('div', { class: 'line' }, 'Delete it for everyone', sure('Delete', 'Sure?', () => act('circle_delete', { circle: id }), SMALL))
      : el('div', { class: 'line' }, 'You can come back with the code', sure('Leave', 'Sure?', () => act('circle_leave', { circle: id }), SMALL))));
}

// Joining a friend's group, or starting one.
export function circleStart({ act, say }) {
  const code = el('input', { type: 'text', maxlength: 6, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABC234', 'aria-label': 'Code from a friend' });
  const name = el('input', { type: 'text', id: 'groupName', maxlength: RACE.circleName, autocomplete: 'off', placeholder: 'Our group', 'aria-label': 'Name for a new group' });
  const make = () => {
    const wanted = cleanName(name.value, RACE.circleName);
    return wanted ? act('circle_make', { name: wanted }) : say('Give the group a name first.');
  };
  return [
    el('div', { class: 'rc-field rc-new' }, 'Start a group and invite friends', el('span', {}, name, button('Start', make, SMALL))),
    el('div', { class: 'rc-field rc-new' }, 'Join a friend’s group', el('span', {}, code, button('Join', () => act('circle_join', { code: code.value.trim() }), SMALL))),
  ];
}
