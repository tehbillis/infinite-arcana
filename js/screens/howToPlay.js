// How to Play: every lesson met so far, each ready to be practised again.
import { LESSONS, hasMet } from '../levels/lessons.js';
import { button, el } from '../view/dom.js';
import { lessonPicture } from './lessonCard.js';
import { openSheet } from './sheet.js';

const PICTURE = 22;

export function openHowToPlay(app) {
  const met = LESSONS.filter(lesson => hasMet(app.profile.player, lesson));
  const sheet = openSheet({
    title: 'How to play',
    className: 'how-to',
    body: [
      ...met.map(lesson => el('section', { class: 'ht-lesson' },
        el('div', {}, el('h3', {}, lesson.title), button('Practise', () => {
          sheet.close();
          app.practise(lesson);
        }, { 'aria-label': `Practise ${lesson.title}` })),
        lessonPicture(lesson, PICTURE),
        el('p', {}, lesson.text))),
      met.length < LESSONS.length && el('p', { class: 'muted small' }, met.length ? 'There is more to meet as you go.' : 'Press Play, and you’ll be shown how.'),
    ].filter(Boolean),
    actions: [{ label: 'Close' }],
  });
}
