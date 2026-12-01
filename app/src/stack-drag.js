// A block dragged over a stack shows a line between the stack's children where it would go, and let go there it joins the
// stack at that place. A child picked from Layers drags within its stack the same way, or out onto the grid, where it lands
// at the cell under it as a block of its own. Ours, not read on the oracle. Desktop only, as stacks are made there.
import { LAST_LINE } from './render.js';

const LINE = 'rgb(2, 122, 255)';

// The place among the children (0 to childRects.length) a point over the stack takes, by the children's middles along
// the stack's direction; -1 when the point is not over the stack.
export function slotIn(stackRect, direction, childRects, point) {
  const { left, right, top, bottom } = stackRect;
  if (point.x < left || point.x > right || point.y < top || point.y > bottom) return -1;
  const row = direction === 'row';
  return childRects.filter((q) => (row ? (q.left + q.right) / 2 < point.x : (q.top + q.bottom) / 2 < point.y)).length;
}

// The line for place k: across the stack, halfway between the children either side of it, or at the first or last edge.
export function slotLine(stackRect, direction, childRects, k) {
  const row = direction === 'row', [a, b] = row ? ['left', 'right'] : ['top', 'bottom'];
  const n = childRects.length;
  const at = !n ? (stackRect[a] + stackRect[b]) / 2 : k === 0 ? childRects[0][a] : k === n ? childRects[n - 1][b] : (childRects[k - 1][b] + childRects[k][a]) / 2;
  return row ? { left: at - 1, top: stackRect.top, width: 2, height: stackRect.bottom - stackRect.top } : { left: stackRect.left, top: at - 1, width: stackRect.right - stackRect.left, height: 2 };
}

// box in the frame's viewport; ring: an outline (a cell on the grid), else a filled line.
export function showSlot(doc, box, ring = false) {
  let el = doc.querySelector('.fe-stack-slot');
  if (!el) {
    el = doc.createElement('div');
    el.className = 'fe-stack-slot';
    Object.assign(el.style, { position: 'fixed', boxSizing: 'border-box', pointerEvents: 'none', zIndex: '2147483000' });
    doc.body.append(el);
  }
  Object.assign(el.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, background: ring ? 'transparent' : LINE, border: ring ? `2px dashed ${LINE}` : '0' });
}
export function clearSlot(doc) {
  doc.querySelector('.fe-stack-slot')?.remove();
  return null;
}

// While held: the first of the stacks under the pointer and the place there, { id, at }, the line drawn; else null.
// rectOf(id): a block's or child's box in the frame's viewport, or null.
export function heldStack(doc, stacks, heldId, x, y, rectOf) {
  for (const st of stacks) {
    const r = rectOf(st.id), dir = st.direction || 'column';
    const rects = st.children.filter((c) => c.id !== heldId).map((c) => rectOf(c.id));
    if (!r || rects.some((q) => !q)) continue;
    const at = slotIn(r, dir, rects, { x, y });
    if (at < 0) continue;
    showSlot(doc, slotLine(r, dir, rects, at));
    return { id: st.id, at };
  }
  return clearSlot(doc);
}

// The stack's area grows (sign 1) or closes up (sign -1) by a child's own span: along its direction on desktop, in rows
// on the phone, where a stack is a column. Never under one row or column.
export function fitStack(st, kid, sign) {
  for (const name of ['desktop', 'mobile']) {
    const a = st.layout[name]?.area, k = kid.layout?.[name]?.area;
    if (!a || !k) continue;
    if (name === 'desktop' && st.direction === 'row') a[3] = Math.max(a[1] + 1, Math.min(a[3] + sign * (k[3] - k[1]), LAST_LINE.desktop - 1));
    else a[2] = Math.max(a[0] + 1, a[2] + sign * (k[2] - k[0]));
  }
}
