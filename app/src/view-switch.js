// A switch between Desktop and Mobile keeps the place (ours, not read on the oracle): a press on Desktop or Mobile, or
// Alt+Shift+M on the canvas, leaves the selected block at the same height in the canvas, at its place in the other
// layout; with nothing selected, the section in the canvas's middle keeps the same point of it in the middle.
// The canvas's scroll number alone would land the phone's long page sections away from what was being edited.

// Alt+Shift+M (Option+Shift+M on a Mac): e.code, as Option changes e.key there.
export const isViewKey = (e) => e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.repeat && e.code === 'KeyM';

// How far the canvas scrolls so the place sits where it sat: before and now are viewport rects ({ top, height }) of the
// same block or section in the canvas. A block keeps its top; a section (mid: the canvas's middle) keeps the point of it
// that was in the middle, as a share of its height, so a section of another height stays around the same words.
export function keepAt(before, now, mid = null) {
  if (mid == null) return Math.round(now.top - before.top);
  const at = before.height > 0 ? Math.min(1, Math.max(0, (mid - before.top) / before.height)) : 0;
  return Math.round(now.top + at * now.height - mid);
}

// The place before the switch: the selected block's element if it shows, else the section in the canvas's middle.
export function readPlace(doc, block) {
  if (!doc) return null;
  const q = block?.isConnected && block.getBoundingClientRect();
  if (q && q.height > 0) return { bid: block.dataset.blockId || block.dataset.kid, rect: { top: q.top, height: q.height } };
  const mid = doc.defaultView.innerHeight / 2;
  for (const el of doc.querySelectorAll('section[data-section-id]')) {
    const r = el.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) return { sid: el.dataset.sectionId, mid, rect: { top: r.top, height: r.height } };
  }
  return null;
}

// After the redraw: scroll the canvas so the place is back. block and section give the element by id.
export function givePlace(doc, place, { block, section }) {
  if (!doc || !place) return;
  const el = place.bid ? block(place.bid) : section(place.sid);
  const q = el?.getBoundingClientRect();
  if (!q || (place.bid && !q.height)) return;
  const dy = keepAt(place.rect, q, place.bid ? null : place.mid);
  if (dy) doc.defaultView.scrollBy(0, dy);
}
