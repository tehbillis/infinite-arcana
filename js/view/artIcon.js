// A piece of board art as a small picture for the interface.
import { PAINTERS, familiarPicture } from './familiars/index.js';
import { drawMirror } from './mirrors.js';
import { drawBlocker, drawPiece, drawSeal, wornTheme } from './pieceArt.js';
import { readTheme } from './theme.js';

// what: { kind }, { special }, { familiar: cat, owl or a bought one }, { blocker: type, kind: of a lantern }, { tool: powerup },
// { seal: layers } or { mirror: 'into' or 'out' }.
// theme: one other than the player's own, for pieces only.
export function artIcon(what, size = 34, theme = null) {
  if (Object.hasOwn(PAINTERS, what.familiar || '')) return familiarPicture(what.familiar, size, theme?.id || wornTheme());
  const canvas = document.createElement('canvas'), ratio = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(size * ratio);
  canvas.style.width = canvas.style.height = `${size}px`;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  if (what.seal) drawSeal(ctx, what.seal, canvas.width * 0.95);
  else if (what.mirror) drawMirror(ctx, 0, what.mirror === 'out', canvas.width * 0.95, readTheme().mirrors);
  else if (what.blocker) drawBlocker(ctx, { type: what.blocker, layers: 1, kind: what.kind || 'crystal' }, canvas.width * 0.95);
  else drawPiece(ctx, { kind: null, special: null, familiar: null, ...what }, canvas.width * 0.92, theme?.art);
  return canvas;
}
