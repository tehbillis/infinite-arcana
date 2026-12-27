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

// A small moon, lit from 0 to 1.
export function moonIcon(share) {
  const holder = document.createElement('div');
  holder.innerHTML = `<svg class="dial-moon small" viewBox="-30 -30 60 60" aria-hidden="true"><circle class="dark" r="${R}"/><path class="lit" d="${litPath(share)}"/></svg>`;
  return holder.firstChild;
}

export function createMoonDial(root) {
  root.innerHTML = `
    <svg class="dial-moon" viewBox="-30 -30 60 60" aria-hidden="true">
      <circle class="dark" r="${R}"/><path class="lit"/>
    </svg>
    <div class="dial-words">
      <div class="dial-title"></div>
      <div class="dial-pips" aria-hidden="true">${'<i></i>'.repeat(MOON.cycle)}</div>
    </div>`;
  const lit = root.querySelector('.lit'), title = root.querySelector('.dial-title');
  const pips = [...root.querySelectorAll('.dial-pips i')];

  // `moves` made so far.
  return function show(moves) {
    const phase = moonPhase(moves), full = isFullMoon(moves);
    lit.setAttribute('d', litPath(phase / (MOON.cycle - 1)));
    title.textContent = full ? 'Full Moon!' : `Full Moon in ${movesToFullMoon(moves)}`;
    pips.forEach((pip, i) => pip.classList.toggle('on', i <= phase));
    root.classList.toggle('is-full', full);
  };
}
