// Small line icons for the interface, in a 24-unit box.
const SVG = 'http://www.w3.org/2000/svg';

const PATHS = {
  back: 'M15 5L8 12L15 19',
  gear: 'M12 8.5A3.5 3.5 0 1 0 12 15.5A3.5 3.5 0 1 0 12 8.5M12 2.5V5.5M12 18.5V21.5M2.5 12H5.5M18.5 12H21.5M5.3 5.3L7.4 7.4M16.6 16.6L18.7 18.7M18.7 5.3L16.6 7.4M7.4 16.6L5.3 18.7',
  stardust: 'M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8Z',
  life: 'M12 2C15.5 6 16.5 8 14.5 10.5H9.5C7.5 8 8.5 6 12 2ZM8.5 12.5H15.5V21.5H8.5Z',
  star: 'M12 2.5L14.9 9L22 9.7L16.6 14.4L18.2 21.4L12 17.7L5.8 21.4L7.4 14.4L2 9.7L9.1 9Z',
  athame: 'M12 2L15 6V14H9V6ZM6.5 14.5H17.5M12 15V21M10 21.5H14',
  broom: 'M20 3L11.5 11.5M8.5 10L14 15.5C12 20 8 21.5 3 21C2.5 16 4 12 8.5 10ZM6 20L9 15.5',
  cauldron: 'M4 9.5H20M5.5 9.5C3 15 6 20 12 20C18 20 21 15 18.5 9.5M8 20L6.5 22M16 20L17.5 22M9 6.5C8 5 10 4 9 2.5M14 6.5C13 5 15 4 14 2.5',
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
