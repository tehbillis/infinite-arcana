// How to Play: the special pieces, pairings and powerups, then every lesson met
// so far, each ready to be practised again.
import { LESSONS, hasMet } from '../levels/lessons.js';
import { button, el } from '../view/dom.js';
import { lessonPicture } from './lessonCard.js';
import { openSheet } from './sheet.js';
import { spellBook } from './spells.js';

const PICTURE = 22;

export function openHowToPlay(app) {
  const met = LESSONS.filter(lesson => hasMet(app.profile.player, lesson));
  const sheet = openSheet({
    title: 'How to play',
    className: 'how-to',
    body: [
      ...spellBook(app.profile.player),
      met.length > 0 && el('h3', { class: 'sp-title' }, 'Lessons'),
      ...met.map(lesson => el('section', { class: 'ht-lesson' },
        el('div', {}, el('h3', {}, lesson.title), button('Practise', () => {
          sheet.close();
          app.practise(lesson);
        }, { 'aria-label': `Practise ${lesson.title}` })),
        lessonPicture(lesson, PICTURE),
        el('p', {}, lesson.text))),
      met.length < LESSONS.length && el('p', { class: 'muted small' }, met.length || !app.profile.player.settings.lessons ? 'There is more to meet as you go.' : 'Press Play, and you’ll be shown how.'),
    ].filter(Boolean),
    actions: [{ label: 'Close' }],
  });
}
