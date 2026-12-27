// Building HTML. Text always goes in as text, never as HTML.

// el('button', { class: 'x', onclick: fn, 'aria-label': 'y' }, 'text', child, …)
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else if (name === 'style') Object.entries(value).forEach(([k, v]) => node.style.setProperty(k, v));
    else node.setAttribute(name, value === true ? '' : value);
  }
  node.append(...children.flat().filter(child => child !== null && child !== undefined && child !== false));
  return node;
}

export const button = (label, onclick, props = {}) => el('button', { type: 'button', class: 'button', onclick, ...props }, label);

// An element holding one of the game's own drawings (js/view/art), which are
// markup. Never for text from anywhere else.
export function painted(tag, className, drawing) {
  const node = el(tag, { class: className, 'aria-hidden': 'true' });
  node.innerHTML = drawing;
  return node;
}
