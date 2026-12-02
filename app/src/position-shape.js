// Keep shape (ours, not read on the oracle): the Position and Size box's chain button between Width and Height. On, a typed
// Width gives the Height that keeps the block's width to height in canvas pixels, rounded to whole rows, and a typed Height
// gives the Width, rounded to whole columns. The ratio is the one the block had when the lock was turned on.
import { LAST_LINE } from './render.js';

const whole = (v) => (/^\d+$/.test(String(v ?? '').trim()) && +v >= 1 ? +v : 0);

// The block's width to height in pixels: rect is its box on the screen (width and height), fields its cells; without a
// rect, a column and a row count as the same size.
export function shapeRatio(fields, rect) {
  const w = whole(fields.width), h = whole(fields.height);
  if (!w || !h) return 0;
  return rect?.width > 0 && rect?.height > 0 ? rect.width / rect.height : w / h;
}

// One column's and one row's size in pixels, from the block's box and its cells; square cells without a rect.
export function cellOf(fields, rect) {
  const w = whole(fields.width), h = whole(fields.height);
  return w && h && rect?.width > 0 && rect?.height > 0 ? { w: rect.width / w, h: rect.height / h } : { w: 1, h: 1 };
}

// The fields with the other one of Width and Height worked out from the changed one, or null when the changed field is
// not a whole number from 1 or there is no ratio. minHeight: the rows a Text's words need; the Width never goes past the
// whole canvas in that view (a Width past the block's edge is still marked by Apply).
export function keepShape(fields, changed, ratio, { minHeight = 1, view = 'desktop', cell = { w: 1, h: 1 } } = {}) {
  const v = whole(fields[changed]);
  if (!v || !(ratio > 0) || (changed !== 'width' && changed !== 'height')) return null;
  if (changed === 'width') return { ...fields, height: Math.max(1, minHeight, Math.round((v * cell.w) / ratio / cell.h)) };
  return { ...fields, width: Math.max(1, Math.min(LAST_LINE[view] - 1, Math.round((v * cell.h * ratio) / cell.w))) };
}

// The block types the lock starts on for: pictures and shapes keep their shape; text and the rest flow.
export const lockStart = (kind) => ['image', 'video', 'shape'].includes(String(kind || '').toLowerCase());
