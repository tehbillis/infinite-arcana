// A piece of board art as a small picture for the interface.
import { drawPiece, drawSeal } from './pieceArt.js';
import { readTheme } from './theme.js';

let theme = null;

// what: { kind }, { familiar } or { seal: layers }
export function artIcon(what, size = 34) {
  theme ??= readTheme();
  const canvas = document.createElement('canvas'), ratio = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(size * ratio);
  canvas.style.width = canvas.style.height = `${size}px`;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  if (what.seal) drawSeal(ctx, what.seal, canvas.width * 0.95, theme);
  else drawPiece(ctx, { kind: null, special: null, familiar: null, ...what }, canvas.width * 0.92, theme);
  return canvas;
}
