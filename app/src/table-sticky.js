// A long or wide table in a published Markdown block (or a Code block's Markdown) stays readable while it scrolls. Ours,
// inferred: not read on the oracle. A table taller than the window pins its header row at the window's top while its rows
// scroll by (position sticky; inside a sideways scroller, which would hold a sticky header to itself, the header is moved
// by the window's scroll instead, measured against its own height so it never leaves the table). A table wider than its
// block, which already scrolls sideways (page-a11y.js), keeps its first column fixed, as that column names the row in
// most tables, and shows a soft shadow on each side that has more to see; the shadows follow the scroll. Header and
// cells stay the same elements, so the sort (md-table-sort.js) and the filter (table-filter.js) keep working. Print draws
// the table plain. Short and narrow tables are unchanged. Only page.html and the exported page run this, as part of
// MD_TABLE_SORT_SCRIPT. Self-contained, as it runs as page source.
export function bindTableSticky(doc) {
  const win = doc.defaultView;
  if (win.__tableSticky) return;
  win.__tableSticky = true;
  const SEL = '.sqs-block-markdown table, .sqs-block-code .sqs-code-container table';
  const HEAD = 'fe-sticky-head', COL = 'fe-sticky-col', LEFT = 'has-more-left', RIGHT = 'has-more-right';
  const style = doc.createElement('style');
  style.textContent = `table.${HEAD}>thead{position:sticky;top:0;z-index:2}table.${HEAD}>thead>tr>*{background:var(--fe-table-bg,#fff)}`
    + `.fe-scrollbox>table.${HEAD}>thead{position:relative;will-change:transform}`
    + `.fe-scrollbox>table.${COL}>*>tr>:first-child{position:sticky;left:0;z-index:1;background:var(--fe-table-bg,#fff)}`
    + `.fe-scrollbox>table.${COL}>thead>tr>:first-child{z-index:3}`
    + `.fe-scrollbox.${LEFT}>table.${COL}>*>tr>:first-child{box-shadow:6px 0 6px -4px rgba(0,0,0,.18)}`
    + `.fe-scrollbox.${RIGHT}{background:linear-gradient(to left,rgba(0,0,0,.14),rgba(0,0,0,0)) right/12px 100% no-repeat scroll}`
    + `@media print{table.${HEAD}>thead,.fe-scrollbox>table.${COL}>*>tr>:first-child{position:static!important;transform:none!important;box-shadow:none!important}.fe-scrollbox.${RIGHT}{background:none}}`;
  doc.head.append(style);
  // The page colour behind the table, so a pinned header or column hides the rows passing under it.
  const backdrop = (el) => {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const c = win.getComputedStyle(e).backgroundColor;
      if (c && c !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(c)) return c;
    }
    return '#fff';
  };
  const boxOf = (t) => (t.parentElement && t.parentElement.classList.contains('fe-table-scroll') && t.parentElement.classList.contains('fe-scrollbox') ? t.parentElement : null);
  const shadows = (box) => {
    const max = box.scrollWidth - box.clientWidth;
    box.classList.toggle(LEFT, box.scrollLeft > 1);
    box.classList.toggle(RIGHT, box.scrollLeft < max - 1);
  };
  // A header inside a sideways scroller follows the window by a transform, kept inside its table.
  const follow = () => {
    for (const t of doc.querySelectorAll(`table.${HEAD}`)) {
      const head = t.tHead;
      if (!head) continue;
      if (!boxOf(t)) { head.style.transform = ''; continue; }
      const r = t.getBoundingClientRect();
      const y = Math.max(0, Math.min(-r.top, r.height - head.offsetHeight));
      head.style.transform = y ? `translateY(${y}px)` : '';
    }
  };
  const run = () => {
    for (const t of doc.querySelectorAll(SEL)) {
      const head = t.tHead, body = t.tBodies[0], box = boxOf(t);
      const tall = !!head && !!body && body.rows.length > 1 && t.offsetHeight > win.innerHeight;
      const first = head && head.rows[0] && head.rows[0].cells[0];
      // A first column that takes most of the box would leave nothing to scroll past it: it stays put.
      const wide = !!box && !!first && first.offsetWidth < box.clientWidth / 2;
      if (tall || wide) t.style.setProperty('--fe-table-bg', backdrop(t));
      t.classList.toggle(HEAD, tall);
      t.classList.toggle(COL, wide);
      if (!tall && head) head.style.transform = '';
      const wrap = t.parentElement;
      if (!wrap || !wrap.classList.contains('fe-table-scroll')) continue;
      if (!wrap.dataset.tableSticky) { wrap.dataset.tableSticky = '1'; wrap.addEventListener('scroll', () => { if (boxOf(t)) shadows(wrap); }, { passive: true }); }
      if (box) shadows(wrap); else wrap.classList.remove(LEFT, RIGHT);
    }
    follow();
  };
  let queued = false;
  const later = () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; run(); }); };
  run();
  win.addEventListener('scroll', follow, { passive: true });
  win.addEventListener('resize', later);
  win.addEventListener('load', later);
  // A redraw of the page brings new blocks; page-a11y.js wraps a wide table later; a sort or filter changes the rows.
  new win.MutationObserver(later).observe(doc.body, { childList: true, subtree: true });
}
export const TABLE_STICKY_SCRIPT = `(${bindTableSticky})(document);`;
