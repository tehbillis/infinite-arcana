// A piece of board art as a small picture for the interface.
import { drawBlocker, drawPiece, drawSeal } from './pieceArt.js';

// what: { kind }, { special }, { familiar }, { blocker: type, kind: of a lantern }, { tool: powerup } or { seal: layers }.
// theme: one other than the player's own, for pieces only.
export function artIcon(what, size = 34, theme = null) {
  const canvas = document.createElement('canvas'), ratio = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(size * ratio);
  canvas.style.width = canvas.style.height = `${size}px`;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  if (what.seal) drawSeal(ctx, what.seal, canvas.width * 0.95);
  else if (what.blocker) drawBlocker(ctx, { type: what.blocker, layers: 1, kind: what.kind || 'crystal' }, canvas.width * 0.95);
  else drawPiece(ctx, { kind: null, special: null, familiar: null, ...what }, canvas.width * 0.92, theme?.art);
  return canvas;
}
