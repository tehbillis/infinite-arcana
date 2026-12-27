// A sheet that opens over the screen, on the browser's own dialog element.
import { button, el } from '../view/dom.js';

// actions: [{ label, note, primary, disabled, run }]. Each closes the sheet
// and then runs, unless it says `stays`. A sheet that must be answered has
// `mustChoose`; one that shows its title some other way, `heading: false`.
export function openSheet({ title, heading = true, body = [], actions = [], className = '', mustChoose = false, onClose = () => {} }) {
  const content = el('div', { class: 'sheet-body' }, body);
  const footer = el('div', { class: 'sheet-actions' });
  const dialog = el('dialog', { class: `sheet ${className}`, 'aria-label': title }, heading && el('h2', {}, title), content, footer);
  let answered = false;
  const close = () => {
    answered = true;
    dialog.close();
  };

  function setActions(list) {
    footer.replaceChildren(...list.map(({ label, note, primary, disabled, stays, run = () => {} }) => {
      const act = () => {
        if (!stays) close();
        run();
      };
      return button([label, note && el('small', {}, note)], act, { class: `button${primary ? ' primary' : ''}`, disabled, autofocus: primary });
    }));
  }

  setActions(actions);
  dialog.addEventListener('cancel', event => mustChoose && event.preventDefault());
  dialog.addEventListener('click', event => event.target === dialog && !mustChoose && close());
  dialog.addEventListener('close', () => {
    // Some browsers close on a second Escape whatever the page says.
    if (mustChoose && !answered) return dialog.showModal();
    dialog.remove();
    onClose();
  });
  document.body.append(dialog);
  dialog.showModal();
  return { close, content, setActions };
}

export const sheetIsOpen = () => document.querySelector('dialog[open]') !== null;
