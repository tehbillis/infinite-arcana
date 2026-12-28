// The Moon Forge's four potions, one for each difficulty, from Infinite Bubble.
// Styled in css/forge.css.
const BOTTLES = [
  { colour: '#7fd6c2', glass: 'M15 6h8v9c7 3 11 9 11 17 0 10-7 18-15 18S4 42 4 32c0-8 4-14 11-17Z', liquid: 'M5.4 34h27.2c-.6 8-7 15-13.6 15S6 42 5.4 34Z', cork: 'M14 1h10v6H14Z' },
  { colour: '#f0b93c', glass: 'M15 4h8v12l9 6v26a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V22l9-6Z', liquid: 'M7.4 30h23.2v18a1.6 1.6 0 0 1-1.6 1.6H9a1.6 1.6 0 0 1-1.6-1.6Z', cork: 'M14 0h10v5H14Z' },
  { colour: '#e0405f', glass: 'M16 4h6v10l10 22c3 7-1 15-9 15H15c-8 0-12-8-9-15L16 14Z', liquid: 'M9.3 32h19.4l2 4.8c2.3 5.6-.8 12.6-7.4 12.6H14.7c-6.6 0-9.7-7-7.4-12.6Z', cork: 'M15 0h8v5h-8Z' },
  { colour: '#8a4be0', glass: 'M16 3h6v8c5 2 9 5 9 11v24c0 3-2 5-5 5H12c-3 0-5-2-5-5V22c0-6 4-9 9-11Z', liquid: 'M8.4 22h21.2v24c0 2.2-1.5 3.6-3.6 3.6H12c-2.1 0-3.6-1.4-3.6-3.6Z', cork: 'M15 0h8v4h-8Z', eye: true },
];

export function bottle(difficulty) {
  const { colour, glass, liquid, cork, eye } = BOTTLES[difficulty];
  return `<svg viewBox="0 0 38 54" aria-hidden="true"><path d="${liquid}" style="fill:${colour}"/>`
    + (eye ? '<path d="M12 36Q19 30 26 36Q19 42 12 36Z" fill="#fff3cf"/><circle cx="19" cy="36" r="2.4" fill="#2a0c3e"/>' : '')
    + `<path class="fg-glassy" d="${glass}"/><path class="fg-cork" d="${cork}"/><path class="fg-shine" d="M9.5 27q-1 6 0 11"/></svg>`;
}
