// The shared way of painting a board piece: a thick outline in the piece's own
// dark hue, a body lit from the upper left, and soft light and shade inside.
export function dot(ctx, x, y, r, fill) {
  if (fill) ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function oval(ctx, x, y, rx, ry, turn, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
}

export function fillPath(ctx, d, fill) {
  ctx.fillStyle = fill;
  ctx.fill(new Path2D(d));
}

export function line(ctx, d, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D(d));
}

export function star(ctx, points, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer, a = (i * Math.PI) / points - Math.PI / 2;
    ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  ctx.closePath();
}

const withStops = (gradient, colours) => {
  colours.forEach((colour, i) => gradient.addColorStop(i / (colours.length - 1), colour));
  return gradient;
};
export const down = (ctx, y0, y1, ...colours) => withStops(ctx.createLinearGradient(0, y0, 0, y1), colours);
export const glow = (ctx, x, y, r, ...colours) => withStops(ctx.createRadialGradient(x, y, 0, x, y, r), colours);

export function within(ctx, path, paint) {
  ctx.save();
  ctx.clip(path);
  paint();
  ctx.restore();
}

// A wing's outline part way through a beat about its shoulder: lift is 1 when
// raised as drawn, and below 0 when it is down.
export const beaten = (d, shoulder, lift) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${x} ${(shoulder + (y - shoulder) * lift).toFixed(2)}`);

// tones: { light, base, dark, line }. details paints inside the outline,
// before the light and shade go over everything.
export function body(ctx, d, tones, details = () => {}) {
  const path = new Path2D(d);
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'; // lifts the piece off the board
  ctx.shadowBlur = ctx.getTransform().a * 5;
  ctx.shadowOffsetY = ctx.getTransform().a * 3;
  ctx.strokeStyle = tones.line;
  ctx.lineWidth = 9;
  ctx.stroke(path);
  ctx.restore();
  ctx.fillStyle = down(ctx, -44, 44, tones.light, tones.base, tones.dark);
  ctx.fill(path);
  within(ctx, path, () => {
    details();
    ctx.fillStyle = glow(ctx, -18, -24, 62, 'rgba(255, 255, 255, 0.42)', 'rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0)');
    ctx.fillRect(-60, -60, 120, 120);
    // A lit edge above and a shaded one below, each a stroke pushed off the outline.
    ctx.save();
    ctx.translate(2, 2.5);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 4;
    ctx.stroke(path);
    ctx.translate(-4, -6);
    ctx.strokeStyle = tones.shade || 'rgba(40, 0, 60, 0.28)';
    ctx.lineWidth = 7;
    ctx.stroke(path);
    ctx.restore();
  });
}
