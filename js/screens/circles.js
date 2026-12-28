// Circles of friends in the Star Race: each one's board, inviting people, and
// looking after it.
import { RACE } from '../config.js';
import { cleanName } from '../economy/race.js';
import { button, el } from '../view/dom.js';
import { boardRows } from './raceBoard.js';

// Highest first. The best of last week keeps a mention.
function ranked(members, what) {
  const best = Math.max(...members.map(({ last }) => last[what] || 0));
  const people = members.map(({ now, last, ...person }) => ({ ...person, value: now[what] || 0, crown: best > 0 && last[what] === best })).sort((a, b) => b.value - a.value);
  return people.map(person => ({ ...person, rank: 1 + people.filter(other => other.value > person.value).length }));
}

async function invite({ name, code }, say) {
  const text = `Race me in Infinite Arcana! Join my circle “${name}” with the code ${code}: ${location.origin}${location.pathname}`;
  try {
    if (navigator.share) return await navigator.share({ text });
    await navigator.clipboard.writeText(text);
    say('Copied. Paste it to a friend.');
  } catch (error) {
    if (error.name !== 'AbortError') say(`Send your friend this code: ${code}`);
  }
}

// Asks once more in place before doing what can't be undone.
function sure(label, question, run) {
  const node = button(label, () => {
    if (node.classList.contains('sure')) return run();
    node.classList.add('sure');
    node.textContent = question;
  }, { class: 'rc-small' });
  return node;
}

function circleCard(circle, contest, act, say) {
  const { id, name, code, owner, members } = circle, others = members.filter(({ you }) => !you);
  return el('section', { class: 'rc-circle' },
    el('h3', {}, name),
    boardRows(ranked(members, contest.what), contest.mark),
    !others.length && el('p', { class: 'muted small' }, 'Only you so far. Invite a friend to race.'),
    el('div', { class: 'rc-invite' }, el('span', {}, 'Code ', el('b', {}, code)), button('Invite', () => invite(circle, say), { class: 'rc-small' })),
    el('details', {}, el('summary', {}, owner ? 'Look after this circle' : 'Leave this circle'),
      owner && others.map(person => el('div', { class: 'line' }, person.name, sure('Remove', 'Sure?', () => act('circle_remove', { circle: id, racer: person.id })))),
      owner && el('div', { class: 'line' }, 'Stop the old code working', sure('New code', 'Sure?', () => act('circle_new_code', { circle: id }))),
      owner ? el('div', { class: 'line' }, 'Delete it for everyone', sure('Delete', 'Sure?', () => act('circle_delete', { circle: id })))
      : el('div', { class: 'line' }, 'You can come back with the code', sure('Leave', 'Sure?', () => act('circle_leave', { circle: id })))));
}

// contest: { what, mark }, as race.js lists them.
// act(route, body) makes the change and shows the circles again.
export function circleList({ circles, contest, act, say }) {
  const code = el('input', { type: 'text', maxlength: 6, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABC234', 'aria-label': 'Code from a friend' });
  const name = el('input', { type: 'text', maxlength: RACE.circleName, autocomplete: 'off', placeholder: 'Our circle', 'aria-label': 'Name for a new circle' });
  const make = () => {
    const wanted = cleanName(name.value, RACE.circleName);
    return wanted ? act('circle_make', { name: wanted }) : say('Give the circle a name first.');
  };
  return [
    !circles.length && el('p', {}, 'A circle is a race between friends. Join one with a code, or start your own and invite people.'),
    ...circles.map(circle => circleCard(circle, contest, act, say)),
    el('div', { class: 'rc-field rc-new' }, 'Join a friend’s circle', el('span', {}, code, button('Join', () => act('circle_join', { code: code.value.trim() }), { class: 'rc-small' }))),
    el('div', { class: 'rc-field rc-new' }, 'Start a circle', el('span', {}, name, button('Start', make, { class: 'rc-small' }))),
  ].filter(Boolean);
}
