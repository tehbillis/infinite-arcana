// A chapter's constellation: each of its first nine levels a star, lit once
// won, the next one pulsing, and its Full Moon waiting. Used by the Play
// window and the card that opens a level. Styled as .pb-art in css/home.css.
import { circ, levelStars, r2, rg, rgo, rng, s4, uniq } from './draw.js';

export const LIGHT = 'var(--pbLight)';

function starOf({ x, y, place, won, next }, i) {
  const origin = `transform-origin:${x}px ${y}px`;
  if (next) return `<g class="cur" style="${origin}"><circle class="halo" cx="${x}" cy="${y}" r="9" fill="url(#pbGlow@)"/><circle class="ring" cx="${x}" cy="${y}" r="5"/><path class="lt" d="${s4(x, y, 4)}"/></g>`;
  if (won) return `<g class="won" style="${origin};--d:${-i * 0.7}s"><circle cx="${x}" cy="${y}" r="6" fill="url(#pbSoft@)"/><path class="lt" d="${s4(x, y, 3)}"/></g>`;
  return `<circle class="${place ? 'todo' : 'minor'}" cx="${x}" cy="${y}" r="${place ? 1.25 : 0.9}"/>`;
}

function moonAt({ x, y }, isNext) {
  if (!isNext) return `<circle class="moon-off" cx="${x}" cy="${y}" r="5.5"/>`;
  return `<g class="cur moon" style="transform-origin:${x}px ${y}px"><circle class="halo" cx="${x}" cy="${y}" r="15" fill="url(#pbGlow@)"/><circle class="ring" cx="${x}" cy="${y}" r="9"/><circle class="lt" cx="${x}" cy="${y}" r="7"/><path class="crater" d="${circ(x - 2.4, y - 1.6, 1.5)}${circ(x + 2.2, y + 2, 2)}${circ(x + 2.4, y - 3.2, 0.9)}"/></g>`;
}

export function scatter(seed, count, { x, y, w, h }) {
  const random = rng(seed);
  return Array.from({ length: count }, () => circ(x + random() * w, y + random() * h, 0.35 + random() * 0.5)).join('');
}

// place: the next level's place in its chapter, 1 to 10. box: where its stars
// go; moon: where its Full Moon does. Returns { next, defs, markup }.
export function chapterSky(sign, place, box, moon) {
  const { stars, lines, levels } = levelStars(sign.toLowerCase()), isMoon = place > levels.length;
  const points = stars.map((star, i) => {
    const at = levels.indexOf(i) + 1; // 0 for a star that is not a level
    return { x: r2(box.x + star.x * box.w), y: r2(box.y + star.y * box.h), place: at, won: at > 0 && at < place, next: at === place };
  });
  const next = isMoon ? moon : points.find(point => point.next);
  const joined = lines.map(([a, b]) => [points[a], points[b]]);
  const drawn = joined.map(([a, b]) => `<path class="cl${a.won && b.won ? ' won' : (a.won && b.next) || (b.won && a.next) ? ' nx' : ''}" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`).join('');
  const drawing = joined.filter(([a, b]) => (a.won && b.next) || (b.won && a.next)).map(([a, b]) => (a.won ? [a, b] : [b, a]))
    .map(([from, to]) => `<path class="draw" pathLength="1" d="M${from.x} ${from.y}L${to.x} ${to.y}"/>`).join('');
  return {
    next,
    defs: rg('pbGlow', next.x, next.y, isMoon ? 15 : 9, LIGHT) + rgo('pbSoft', LIGHT, 0.5),
    markup: `${drawn}${drawing}${moonAt(moon, isMoon)}${points.map(starOf).join('')}`,
  };
}

const PICTURE = { x: 30, y: 16, w: 128, h: 56 }, PICTURE_MOON = { x: 177, y: 28 };
const pictureDust = scatter(19, 34, { x: 6, y: 6, w: 188, h: 78 });

// The sky on its own, for the opening card.
export function chapterPicture(sign, place) {
  const { defs, markup } = chapterSky(sign, place, PICTURE, PICTURE_MOON);
  return uniq(`<svg class="pb-art" viewBox="0 0 200 90"><defs>${defs}</defs><path class="dust" d="${pictureDust}"/>${markup}</svg>`);
}
