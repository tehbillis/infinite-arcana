// Small line icons for the interface, in a 24-unit box.
const SVG = 'http://www.w3.org/2000/svg';

const PATHS = {
  back: 'M15 5L8 12L15 19',
  gear: 'M10.3 5.0L10.6 2.3L13.4 2.3L13.7 5.0L15.7 5.8L17.9 4.2L19.8 6.1L18.2 8.3L19.0 10.3L21.7 10.6L21.7 13.4L19.0 13.7L18.2 15.7L19.8 17.9L17.9 19.8L15.7 18.2L13.7 19.0L13.4 21.7L10.6 21.7L10.3 19.0L8.3 18.2L6.1 19.8L4.2 17.9L5.8 15.7L5.0 13.7L2.3 13.4L2.3 10.6L5.0 10.3L5.8 8.3L4.2 6.1L6.1 4.2L8.3 5.8ZM12 8.8A3.2 3.2 0 1 0 12 15.2A3.2 3.2 0 1 0 12 8.8',
  stardust: 'M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8Z',
  life: 'M12 21C7 17.6 2.8 14 2.8 8.9A5 5 0 0 1 12 6.2A5 5 0 0 1 21.2 8.9C21.2 14 17 17.6 12 21Z',
  moon: 'M15.5 2.8A9.6 9.6 0 1 0 21.4 15.6A8 8 0 0 1 15.5 2.8Z',
  star: 'M12 2.5L14.9 9L22 9.7L16.6 14.4L18.2 21.4L12 17.7L5.8 21.4L7.4 14.4L2 9.7L9.1 9Z',
  athame: 'M12 2L15 6V14H9V6ZM6.5 14.5H17.5M12 15V21M10 21.5H14',
  broom: 'M20 3L11.5 11.5M8.5 10L14 15.5C12 20 8 21.5 3 21C2.5 16 4 12 8.5 10ZM6 20L9 15.5',
  cauldron: 'M4 9.5H20M5.5 9.5C3 15 6 20 12 20C18 20 21 15 18.5 9.5M8 20L6.5 22M16 20L17.5 22M9 6.5C8 5 10 4 9 2.5M14 6.5C13 5 15 4 14 2.5',
  chain: 'M9.5 14.5L14.5 9.5M8 11L5.5 13.5A3.5 3.5 0 0 0 10.5 18.5L13 16M11 8L13.5 5.5A3.5 3.5 0 0 1 18.5 10.5L16 13',
  lock: 'M6 11H18V20.5H6ZM8.5 11V8A3.5 3.5 0 0 1 15.5 8V11',
};

export function icon(name) {
  const svg = document.createElementNS(SVG, 'svg'), path = document.createElementNS(SVG, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `icon icon-${name}`);
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}
