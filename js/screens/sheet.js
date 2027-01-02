// A sheet that opens over the screen, on the browser's own dialog element.
import { button, el } from '../view/dom.js';

const backFrom = new WeakMap(); // each open sheet's way back

// actions: [{ label, note, primary, disabled, back, run }]. Each closes the sheet
// and then runs, unless it says `stays`. The one with `back` is what Escape and
// the phone's back button do; otherwise they close the sheet, unless it must be
// answered: `mustChoose`. One that shows its title some other way has `heading: false`.
export function openSheet({ title, heading = true, body = [], actions = [], className = '', mustChoose = false, onClose = () => {} }) {
  const content = el('div', { class: 'sheet-body' }, body);
  const footer = el('div', { class: 'sheet-actions' });
  const dialog = el('dialog', { class: `sheet ${className}`, 'aria-label': title }, heading && el('h2', {}, title), content, footer);
  let answered = false, wayBack = null;
  const close = () => {
    answered = true;
    dialog.close();
  };

  function setActions(list) {
    wayBack = null;
    footer.replaceChildren(...list.map(({ label, note, primary, disabled, back, stays, run = () => {} }) => {
      const act = () => {
        if (!stays) close();
        run();
      };
      if (back) wayBack = act;
      return button([label, note && el('small', {}, note)], act, { class: `button${primary ? ' primary' : ''}`, disabled, autofocus: primary });
    }));
  }

  setActions(actions);
  const goBack = () => {
    if (wayBack) wayBack();
    else if (!mustChoose) close();
  };
  backFrom.set(dialog, goBack);
  dialog.addEventListener('cancel', event => {
    if (event.target !== dialog) return; // a picker inside it
    event.preventDefault();
    goBack();
  });
  dialog.addEventListener('click', event => event.target === dialog && !mustChoose && close());
  dialog.addEventListener('close', () => {
    // Some browsers close on a second Escape whatever the page says.
    if (!answered) return dialog.showModal();
    dialog.remove();
    onClose();
  });
  document.body.append(dialog);
  dialog.showModal();
  return { close, content, setActions };
}

// Back a step in the sheet on top.
export const goBackInSheet = () => backFrom.get([...document.querySelectorAll('dialog[open]')].at(-1))?.();
export const sheetIsOpen = () => document.querySelector('dialog[open]') !== null;
