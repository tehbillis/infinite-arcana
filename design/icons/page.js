/* global document, window, navigator, setTimeout, clearTimeout, structuredClone */
import { THEMES } from '../../js/view/pieceArt.js';
import { artIcon } from '../../js/view/artIcon.js';
import { charmPaints } from '../../js/view/charms/kit.js';
import { ICONS, menuIcon } from './icons.js';
import { shelf } from './shelf.js';

const $ = id => document.getElementById(id);
const picture = (what, theme) => artIcon(what, 120, THEMES.find(({ id }) => id === theme)).toDataURL();
document.body.insertAdjacentHTML('afterbegin', charmPaints.replace('<svg ', '<svg style="position:absolute" '));
$('sets').innerHTML = THEMES.map(({ id, name }) => `<section><div class="wide set"><h2>${name}</h2>
<div class="icons" role="group" aria-label="${name}">${ICONS[id].map(([icon, title]) => `<button data-theme="${id}" data-icon="${icon}">${menuIcon(id, icon, picture)}${title}</button>`).join('')}</div>
<div class="menu" id="menu-${id}"></div></div></section>`).join('');

const picks = {};
let doc = null, touched = false, typing, saving = Promise.resolve();
const say = text => { $('state').textContent = text; };
const all = () => structuredClone({ picks, note: $('note').value });
function show() {
  document.querySelectorAll('[data-icon]').forEach(b => b.setAttribute('aria-pressed', picks[b.dataset.theme] === b.dataset.icon));
  THEMES.forEach(({ id }) => { $(`menu-${id}`).innerHTML = shelf(menuIcon(id, picks[id] || ICONS[id][0][0], picture)); });
  $('count').textContent = `${THEMES.filter(({ id }) => picks[id]).length} of ${THEMES.length} picked.`;
}
function save() {
  touched = true;
  show();
  if (!doc) return say('Not saved yet. “Copy my picks” works too.');
  say('Saving…');
  const now = all();
  saving = saving.then(() => doc.set(now)).then(() => say('Saved.'), () => say('Couldn’t save. Copy your picks and paste them to Claude.'));
}
document.addEventListener('click', ({ target }) => {
  const button = target.closest('[data-icon]');
  if (!button) return;
  picks[button.dataset.theme] = button.dataset.icon;
  save();
});
$('note').addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(save, 700); });
$('copy').addEventListener('click', async () => {
  const words = [...THEMES.map(({ id, name }) => `${name}: ${ICONS[id].find(([icon]) => icon === picks[id])?.[1] || 'no pick'}`), $('note').value].filter(Boolean).join('\n');
  try { await navigator.clipboard.writeText(words); $('copy').textContent = 'Copied'; } catch { $('note').value = words; $('note').select(); }
});
show();

const db = await window.claude?.use?.('db');
if (db) try {
  const mine = db.doc('picks/mine'), saved = await mine.get();
  if (saved.exists) {
    const old = saved.data();
    Object.assign(picks, { ...old.picks, ...picks });
    $('note').value ||= old.note || '';
  }
  doc = mine;
  if (touched) save(); else { show(); say(saved.exists ? 'Your saved picks are here.' : ''); }
} catch { say('Saving isn’t available. Use “Copy my picks”.'); }
