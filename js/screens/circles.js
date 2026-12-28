// Circles of friends in the Star Race: each one's board, inviting people, and
// looking after it.
import { RACE } from '../config.js';
import { cleanName } from '../economy/race.js';
import { share } from '../services/share.js';
import { button, el, sure } from '../view/dom.js';
import { boardRows } from './raceBoard.js';

const SMALL = { class: 'rc-small' };

// Highest first. The best of last week keeps a mention.
function ranked(members, what) {
  const best = Math.max(...members.map(({ last }) => last[what] || 0));
  const people = members.map(({ now, last, ...person }) => ({ ...person, value: now[what] || 0, crown: best > 0 && last[what] === best })).sort((a, b) => b.value - a.value);
  return people.map(person => ({ ...person, rank: 1 + people.filter(other => other.value > person.value).length }));
}

const invite = ({ name, code }, say) =>
  share(`Race me in Infinite Arcana! Join my circle “${name}” with the code ${code}: ${location.origin}${location.pathname}`, say, `Send your friend this code: ${code}`);

function circleCard(circle, contest, act, say) {
  const { id, name, code, owner, members } = circle, board = contest.board || (({ members: all }) => boardRows(ranked(all, contest.what), contest.mark)), others = members.filter(({ you }) => !you);
  return el('section', { class: 'rc-circle' },
    el('h3', {}, name),
    board(circle),
    !others.length && el('p', { class: 'muted small' }, `Only you so far. Invite a friend to ${contest.verb}.`),
    el('div', { class: 'rc-invite' }, el('span', {}, 'Code ', el('b', {}, code)), button('Invite', () => invite(circle, say), { class: 'rc-small' })),
    el('details', {}, el('summary', {}, owner ? 'Look after this circle' : 'Leave this circle'),
      owner && others.map(person => el('div', { class: 'line' }, person.name, sure('Remove', 'Sure?', () => act('circle_remove', { circle: id, racer: person.id }), SMALL))),
      owner && el('div', { class: 'line' }, 'Stop the old code working', sure('New code', 'Sure?', () => act('circle_new_code', { circle: id }), SMALL)),
      owner ? el('div', { class: 'line' }, 'Delete it for everyone', sure('Delete', 'Sure?', () => act('circle_delete', { circle: id }), SMALL))
      : el('div', { class: 'line' }, 'You can come back with the code', sure('Leave', 'Sure?', () => act('circle_leave', { circle: id }), SMALL))));
}

// contest: as race.js lists them. One with a `board` of its own draws each circle itself.
// act(route, body) makes the change and shows the circles again.
export function circleList({ circles, contest, act, say }) {
  return [
    !circles.length && el('p', {}, `${contest.about} Join one with a code, or start your own and invite people.`),
    ...circles.map(circle => circleCard(circle, contest, act, say)),
    ...circleStart({ act, say }),
  ].filter(Boolean);
}

export const inviteTo = (circle, say) => button(`Invite to ${circle.name}`, () => invite(circle, say), { class: 'button ch-invite' });

// Joining a friend's circle, or starting one.
export function circleStart({ act, say }) {
  const code = el('input', { type: 'text', maxlength: 6, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABC234', 'aria-label': 'Code from a friend' });
  const name = el('input', { type: 'text', maxlength: RACE.circleName, autocomplete: 'off', placeholder: 'Our circle', 'aria-label': 'Name for a new circle' });
  const make = () => {
    const wanted = cleanName(name.value, RACE.circleName);
    return wanted ? act('circle_make', { name: wanted }) : say('Give the circle a name first.');
  };
  return [
    el('div', { class: 'rc-field rc-new' }, 'Join a friend’s circle', el('span', {}, code, button('Join', () => act('circle_join', { code: code.value.trim() }), { class: 'rc-small' }))),
    el('div', { class: 'rc-field rc-new' }, 'Start a circle', el('span', {}, name, button('Start', make, { class: 'rc-small' }))),
  ];
}
