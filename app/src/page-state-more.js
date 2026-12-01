// More of what Back, Forward and a reload bring back on a published page (page-state.js, ours): each chart's legend
// series the visitor hid (chart-legend.js), each Markdown table's sorted column and direction (md-table-sort.js) and the
// words in its Filter box (table-filter.js), and each Image Compare's split (image-compare.js). A legend, a sort and a
// filter come back through the visitor's own press and typing, so a pie's shares, the sort's line and the filter's count
// follow; the split is set as the slider's own keys set it, which also keeps the first swing (compare-hint.js) still.
// Nothing slides and focus stays put. A table is its block's id and its number in the block from 1, as 'block-x:2'.
// Both run as page text (PAGE_STATE_SCRIPT), so each names nothing outside itself.

// { legend: { block: [hidden items from 1] }, sort: { table: [column from 0, 'ascending' | 'descending'] },
//   filter: { table: words }, compare: { block: split 0..100 } }; each holds only what the visitor changed.
export function moreState(doc) {
  const blockOf = (el) => el.closest('[id^="block-"]')?.id;
  const state = { legend: {}, sort: {}, filter: {}, compare: {} };
  for (const ul of doc.querySelectorAll('.chart-block-legend ul')) {
    const id = blockOf(ul), off = [];
    [...ul.children].filter((e) => e.tagName === 'LI').forEach((li, i) => { if (li.getAttribute('aria-pressed') === 'false') off.push(i + 1); });
    if (id && off.length) state.legend[id] = off;
  }
  for (const block of doc.querySelectorAll('[id^="block-"]')) {
    [...block.querySelectorAll('table')].forEach((table, i) => {
      const key = `${block.id}:${i + 1}`, ths = [...(table.querySelector(':scope > thead > tr')?.cells || [])];
      const k = ths.findIndex((th) => th.hasAttribute('aria-sort'));
      if (k >= 0) state.sort[key] = [k, ths[k].getAttribute('aria-sort')];
      const anchor = table.parentElement?.classList.contains('fe-table-scroll') ? table.parentElement : table;
      const input = anchor.previousElementSibling?.classList.contains('table-filter') ? anchor.previousElementSibling.querySelector('input') : null;
      if (input?.value.trim()) state.filter[key] = input.value;
    });
    const h = block.querySelector('.fe-compare .fe-compare-handle'), v = Number(h?.getAttribute('aria-valuenow'));
    if (h && Number.isFinite(v) && v !== 50) state.compare[block.id] = v;
  }
  return state;
}

// Puts it back. A block, item, table or column the page no longer has is passed over; skip is a block id left as it is.
// Running it again changes nothing: each press is made only while the page still differs from the kept state.
export function restoreMore(doc, state, skip) {
  if (!state || typeof state !== 'object') return;
  const at = (id) => (id && id !== skip ? doc.getElementById(id) : null);
  const map = (o) => Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {});
  const table = (key) => {
    const cut = String(key).lastIndexOf(':'), n = Number(String(key).slice(cut + 1));
    return cut > 0 && Number.isInteger(n) && n > 0 ? [...(at(String(key).slice(0, cut))?.querySelectorAll('table') || [])][n - 1] : undefined;
  };
  for (const [id, off] of map(state.legend)) {
    const ul = at(id)?.querySelector('.chart-block-legend ul'), lis = [...(ul?.children || [])].filter((e) => e.tagName === 'LI');
    if (!Array.isArray(off) || !lis.length || off.some((n) => !Number.isInteger(n) || n < 1 || n > lis.length)) continue;
    lis.forEach((li, i) => { if (li.hasAttribute('aria-pressed') && (li.getAttribute('aria-pressed') === 'false') !== off.includes(i + 1)) li.click(); });
  }
  for (const [key, s] of map(state.sort)) {
    const ths = [...(table(key)?.querySelector(':scope > thead > tr')?.cells || [])], [k, dir] = Array.isArray(s) ? s : [];
    const btn = Number.isInteger(k) ? ths[k]?.querySelector('.md-sort') : null;
    if (!btn || (dir !== 'ascending' && dir !== 'descending')) continue;
    for (let i = 0; i < 3 && ths[k].getAttribute('aria-sort') !== dir; i++) btn.click();
  }
  for (const [key, words] of map(state.filter)) {
    const t = table(key), anchor = t?.parentElement?.classList.contains('fe-table-scroll') ? t.parentElement : t;
    const input = anchor?.previousElementSibling?.classList.contains('table-filter') ? anchor.previousElementSibling.querySelector('input') : null;
    if (!input || typeof words !== 'string' || input.value === words) continue;
    input.value = words;
    input.dispatchEvent(new doc.defaultView.Event('input', { bubbles: true }));
  }
  for (const [id, v] of map(state.compare)) {
    const box = at(id)?.querySelector('.fe-compare'), h = box?.querySelector('.fe-compare-handle');
    if (!h || typeof v !== 'number' || !Number.isFinite(v)) continue;
    const n = Math.round(Math.min(100, Math.max(0, v)));
    box.style.setProperty('--at', `${n}%`);
    h.setAttribute('aria-valuenow', String(n));
    h.setAttribute('aria-valuetext', `${n}%`);
  }
}
