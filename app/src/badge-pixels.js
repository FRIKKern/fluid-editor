// Ours, not read on the oracle: the size badge's words (gesture-badge.js). The grid size, '6 × 3', then after a dot the target
// ring's own box in whole pixels at the width the canvas is drawn at, '480 × 216 px', and for a move where it lands. Nothing stored.

// A box's width and height, rounded to whole pixels; null when there is no box to read.
export function pixelSize(rect) {
  if (!rect || !Number.isFinite(rect.width) || !Number.isFinite(rect.height)) return null;
  return [Math.round(rect.width), Math.round(rect.height)];
}

// The badge's text for the target area t = [r0, c0, r1, c1] in grid lines; px is pixelSize's pair or null.
export function badgeText(t, move, px) {
  let text = `${t[3] - t[1]} × ${t[2] - t[0]}`;
  if (px) text += ` · ${px[0]} × ${px[1]} px`;
  return move ? `${text} · col ${t[1] - 1}, row ${t[0]}` : text;
}

// The pixels in words for a screen reader, ', 480 by 216 pixels', or nothing.
export const pixelWords = (px) => (px ? `, ${px[0]} by ${px[1]} pixels` : '');
