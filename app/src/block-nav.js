// Home and End on a selected block that has the focus: the section's first or last block in reading order, as Tab walks it
// (block-tab.js: top row, then left column; the phone rows in Mobile). PageUp and PageDown: the first block of the editable
// section above or below that shows one, scrolled into view. Blocks hidden in the view and stack children are left out. With
// nothing selected the keys scroll the canvas as before; in a field or while writing they are the field's. Ours, not read on
// the oracle.
const inOrder = (section, view) => (section?.blocks || [])
  .map((b, k) => ({ id: b.id, l: b.layout?.[view], k }))
  .filter((x) => x.l?.area && !x.l.hidden)
  .sort((p, q) => p.l.area[0] - q.l.area[0] || p.l.area[1] - q.l.area[1] || p.k - q.k)
  .map((x) => x.id);

export const firstIn = (section, view) => inOrder(section, view)[0] ?? null;
export const lastIn = (section, view) => inOrder(section, view).at(-1) ?? null;

const KEYS = new Set(['Home', 'End', 'PageUp', 'PageDown']);

// The block to go to for a keydown, as { sid, bid, page }, or null. sections: the editable sections in page order.
export function navTarget(key, sel, sections, view) {
  const at = sections.findIndex((s) => s.id === sel.sid);
  if (at < 0) return null;
  if (key === 'Home' || key === 'End') {
    const bid = key === 'Home' ? firstIn(sections[at], view) : lastIn(sections[at], view);
    return bid ? { sid: sel.sid, bid, page: false } : null;
  }
  const step = key === 'PageDown' ? 1 : -1;
  for (let i = at + step; i >= 0 && i < sections.length; i += step) {
    const bid = firstIn(sections[i], view);
    if (bid) return { sid: sections[i].id, bid, page: true };
  }
  return null;
}

// deps: sel() the selection, busy() a gesture, a Text being written or Preview, sections() the editable sections in page
// order, view() 'desktop' or 'mobile', select(sid, bid), blockEl(bid), sectionEl(sid).
export function bindBlockNav(doc, deps) {
  doc.addEventListener('keydown', (e) => {
    if (!KEYS.has(e.key) || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
    const sel = deps.sel(), blk = e.target;
    if (!sel || deps.busy() || doc.documentElement.dataset.lifted || !blk?.matches?.('.fe-block')) return;
    const bid = blk.dataset.blockId;
    if (bid !== sel.bid && !sel.more?.includes(bid)) return;
    const to = navTarget(e.key, sel, deps.sections(), deps.view());
    if (!to) return;
    e.preventDefault();
    e.stopPropagation();
    deps.select(to.sid, to.bid);
    if (to.page) deps.sectionEl(to.sid)?.scrollIntoView({ block: 'start' });
    deps.blockEl(to.bid)?.focus({ preventScroll: to.page });
  }, true);
}
