// A familiar as a small picture, in any theme.
import fur from './fur.js';
import { paint } from './kit.js';
import wild from './wild.js';

export const PAINTERS = { ...fur, ...wild };
const IDS = Object.keys(PAINTERS);
const drawn = new Map(); // what has been painted, by theme and familiar

export const drawFamiliar = (id, theme) => paint(PAINTERS[id], theme, IDS.indexOf(id));

export function familiarPicture(id, size, theme) {
  const key = `${theme} ${id}`, img = document.createElement('img');
  if (!drawn.has(key)) drawn.set(key, `data:image/svg+xml,${encodeURIComponent(drawFamiliar(id, theme))}`);
  img.src = drawn.get(key);
  img.alt = '';
  img.draggable = false;
  img.style.width = img.style.height = `${size}px`;
  return img;
}
