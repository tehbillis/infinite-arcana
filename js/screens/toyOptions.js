// The toy's settings: what to try, and what to turn off.
import { parseShape } from '../core/board.js';

export const SHAPES = {
  full: { name: 'Full', rows: Array(9).fill('########') },
  cauldron: { name: 'Cauldron', rows: ['########', '########', '.######.', '########', '########', '########', '########', '.######.', '..####..'] },
  ring: { name: 'Moon ring', rows: ['..####..', '.######.', '########', '###..###', '###..###', '###..###', '########', '.######.', '..####..'] },
  small: { name: 'Small', rows: Array(6).fill('######') },
};

const TOGGLES = [
  { id: 'moonDial', label: 'Moon dial', newBoard: true },
  { id: 'sound', label: 'Sound' },
  { id: 'music', label: 'Music' },
  { id: 'haptics', label: 'Vibration' },
];

const CHOICES = [
  { id: 'kinds', label: 'Kinds of piece', options: { 4: '4, wild', 5: '5, normal', 6: '6, tricky' } },
  { id: 'shape', label: 'Board', options: Object.fromEntries(Object.entries(SHAPES).map(([id, { name }]) => [id, name])) },
];

export const DEFAULTS = { moonDial: true, sound: true, music: true, haptics: true, kinds: '5', shape: 'full' };
export const shapeOf = options => parseShape(SHAPES[options.shape].rows);

// onChange(options, needsNewBoard) runs as each one is changed.
export function createOptionsPanel(dialog, options, onChange) {
  const toggles = TOGGLES.map(({ id, label }) => `
    <label class="option">${label}<input type="checkbox" name="${id}" ${options[id] ? 'checked' : ''}></label>`);
  const choices = CHOICES.map(({ id, label, options: values }) => `
    <label class="option">${label}<select name="${id}">${Object.entries(values).map(([value, text]) =>
      `<option value="${value}" ${options[id] === value ? 'selected' : ''}>${text}</option>`).join('')}</select></label>`);
  dialog.innerHTML = `
    <h2 id="optionsTitle">Options</h2>
    ${toggles.join('')}${choices.join('')}
    <p class="option-note">Changing the moon dial, the pieces or the board deals again.</p>
    <button class="button primary" type="button">Back to the board</button>`;
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('change', ({ target }) => {
    options[target.name] = target.type === 'checkbox' ? target.checked : target.value;
    const toggle = TOGGLES.find(t => t.id === target.name);
    onChange(options, !toggle || !!toggle.newBoard);
  });
}
