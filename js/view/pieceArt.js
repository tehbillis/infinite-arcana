// All the art on the board, painted centred on the origin and `size` pixels
// across. To restyle the board, change js/view/pieces/: nothing else knows how
// a piece looks.
import { FAMILIARS, KINDS } from './pieces/kinds.js';
import { BLOCKER_ART, paintSeal } from './pieces/obstacles.js';
import { SPECIAL_ART } from './pieces/specials.js';
import { TOOLS } from './pieces/tools.js';

const BOX = 104; // the art is drawn in a box from -50 to 50, plus its outline

function inBox(ctx, size, paint) {
  ctx.save();
  ctx.scale(size / BOX, size / BOX);
  ctx.lineJoin = 'round';
  paint(ctx);
  ctx.restore();
}

const artOf = ({ kind, special, familiar, tool }) => (tool ? TOOLS[tool] : familiar ? FAMILIARS[familiar] : special ? SPECIAL_ART[special] : KINDS[kind]);

export const drawPiece = (ctx, piece, size) => inBox(ctx, size, artOf(piece));
export const drawBlocker = (ctx, { type, layers }, size) => inBox(ctx, size, () => BLOCKER_ART[type](ctx, layers));
export const drawSeal = (ctx, layers, size) => inBox(ctx, size, () => paintSeal(ctx, layers));
