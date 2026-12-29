// The moon dial above the board: a moon that waxes with every move.
import { MOON } from '../config.js';
import { isFullMoon, moonPhase, movesToFullMoon } from '../core/moon.js';

const R = 26;

// The lit part of a waxing moon, `lit` from 0 (new) to 1 (full).
function litPath(lit) {
  if (lit <= 0) return '';
  const bulge = Math.abs(1 - 2 * lit) * R;
  return `M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${bulge} ${R} 0 0 ${lit < 0.5 ? 0 : 1} 0 ${-R}Z`;
}

export function createMoonDial(root) {
  root.innerHTML = `
    <svg class="dial-moon" viewBox="-30 -30 60 60" aria-hidden="true">
      <circle class="dark" r="${R}"/><path class="lit"/>
      <path class="craters" d="M-9 -8a5 5 0 1 0 .1 0M8 2a6.5 6.5 0 1 0 .1 0M-6 10a3.6 3.6 0 1 0 .1 0M8 -15a3 3 0 1 0 .1 0"/><circle class="ring" r="28"/>
    </svg>
    <div class="dial-words">
      <div class="dial-title"></div>
      <div class="dial-pips" aria-hidden="true">${'<i></i>'.repeat(MOON.cycle)}</div>
    </div>`;
  const lit = root.querySelector('.lit'), title = root.querySelector('.dial-title');
  const pips = [...root.querySelectorAll('.dial-pips i')];

  // `moves` made so far. tidal: whether the Full Moon turns the tide.
  return function show(moves, tidal) {
    const phase = moonPhase(moves), full = isFullMoon(moves);
    lit.setAttribute('d', litPath(phase / (MOON.cycle - 1)));
    title.textContent = full ? 'Full Moon!' : `${tidal ? 'Tide turns' : 'Full Moon'} in ${movesToFullMoon(moves)}`;
    pips.forEach((pip, i) => pip.classList.toggle('on', i <= phase));
    root.classList.toggle('is-full', full);
  };
}
