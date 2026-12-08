// A long table in a published Markdown block (or a Code block's Markdown) gets a Filter box above it. Ours, inferred: not
// read on the oracle. A table of eight or more body rows shows a 'Filter rows' box; typing hides each row that does not
// hold every typed word in some cell, with accents and case folded. A polite line under the table reads 'Showing 3 of 24
// rows', and a 'No rows match' row stands in when none are left. Escape or the box's Clear button shows every row again.
// Rows are only hidden, never moved, so the header sort (md-table-sort.js) and the filter work together: a sorted table
// filters in its sorted order and a filtered one sorts its shown rows. The words typed are not kept. Tables under eight
// rows get no box. The editor canvas and Preview keep plain tables: only page.html and the exported page run this, as
// part of MD_TABLE_SORT_SCRIPT.
import { visibleCellText, tableVisibility, rowHasVisibleCells, watchTables } from './table-cell-text.js';

export function bindTableFilter(doc, cellText = visibleCellText, visibilityOf = tableVisibility,
  hasVisibleCells = rowHasVisibleCells, watch = watchTables) {
  const win = doc.defaultView;
  if (win.__tableFilter) return;
  win.__tableFilter = true;
  const SEL = '.sqs-block-markdown table, .sqs-block-code .sqs-code-container table';
  const MIN_ROWS = 8;
  const style = doc.createElement('style');
  style.textContent = '.table-filter{display:flex;align-items:center;gap:.5em;margin:0 0 .5em;font-size:.9em}.table-filter input{font:inherit;padding:.2em .4em;min-width:0;flex:0 1 16em}.table-filter input::-webkit-search-cancel-button{display:none}.table-filter-clear{font:inherit;cursor:pointer}.table-filter[hidden],.table-filter-count[hidden],.table-filter-clear[hidden],tr[data-table-filter-hidden][hidden]:not([hidden="until-found" i]){display:none!important}.table-filter-count{font-size:.85em;margin:.2em 0 0}.table-filter-count:empty{display:none}.table-filter-none td{font-style:italic;opacity:.7}';
  doc.head.append(style);
  // Letters NFD keeps whole (ø, æ, ß ...) fold by hand, so 'tromso' finds Tromsø.
  const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase().replace(/[øœæßđłþ]/g, (c) => ({ ø: 'o', œ: 'oe', æ: 'ae', ß: 'ss', đ: 'd', ł: 'l', þ: 'th' })[c]);
  const textInCell = (cell) => cellText(cell, win, visibilityOf(cell, win));
  const visibleBodies = (table) => {
    const tableState = visibilityOf(table, win, true);
    if (tableState === null || tableState === 'collapse') return [];
    return [...table.tBodies].filter((body) => {
      const visibility = visibilityOf(body, win);
      return visibility !== null && visibility !== 'collapse' && !body.classList.contains('table-filter-none');
    });
  };
  const visibleRows = (bodies) => bodies.flatMap((body) => [...body.rows]
    .filter((row) => hasVisibleCells(row, win, cellText, visibilityOf)));
  const filters = new WeakMap();
  const owners = new WeakMap();
  const release = (row) => {
    const owner = owners.get(row);
    if (!owner) return false;
    owners.delete(row);
    owner.delete(row);
    row.removeAttribute('data-table-filter-hidden');
    return true;
  };
  // An authored write takes ownership, even when it sets the same hidden value.
  const authorship = (records) => { for (const { target } of records) release(target); };
  const authoredChanges = new win.MutationObserver(authorship);
  const restore = (row) => { if (release(row)) row.hidden = false; };
  const restoreIncoming = (table) => {
    authorship(authoredChanges.takeRecords());
    // A moved row can still be hidden by its previous table when the destination refreshes first.
    for (const row of table.rows) restore(row);
  };
  let n = 0;
  const refresh = (table) => {
    const existing = filters.get(table);
    if (existing) {
      existing();
      return;
    }
    restoreIncoming(table);
    authoredChanges.takeRecords();
    if (table.rows.length < MIN_ROWS || visibleRows(visibleBodies(table)).length < MIN_ROWS) return;
    table.dataset.tableFilter = '1';
    const id = `table-filter-${++n}`;
    let anchor = table.parentElement.classList.contains('fe-table-scroll') ? table.parentElement : table;
    if (anchor.parentElement.classList.contains('table-copy')) anchor = anchor.parentElement;
    const box = doc.createElement('div');
    box.className = 'table-filter';
    box.style.visibility = 'visible';
    const label = doc.createElement('label');
    label.htmlFor = id;
    label.textContent = 'Filter rows';
    const input = doc.createElement('input');
    input.type = 'search';
    input.id = id;
    input.autocomplete = 'off';
    const clear = doc.createElement('button');
    clear.type = 'button';
    clear.className = 'table-filter-clear';
    clear.textContent = 'Clear';
    clear.setAttribute('aria-label', 'Clear filter');
    clear.hidden = true;
    box.append(label, input, clear);
    anchor.before(box);
    // The count goes on the line under the table, after the sort's line when the table has one.
    const count = doc.createElement('p');
    count.className = 'table-filter-count';
    count.setAttribute('aria-live', 'polite');
    count.style.visibility = 'visible';
    const next = anchor.nextElementSibling;
    (next && next.classList.contains('md-sort-status') ? next : anchor).after(count);
    // The stand-in row lives in its own tbody, there only while nothing matches, so the sort never moves it.
    const none = doc.createElement('tbody');
    none.className = 'table-filter-none';
    none.style.visibility = 'visible';
    const cell = doc.createElement('td');
    cell.colSpan = Math.max(1, ...[...table.rows].map((r) => [...r.cells].reduce((k, c) => k + (c.colSpan || 1), 0)));
    cell.textContent = 'No rows match';
    none.append(doc.createElement('tr'));
    none.rows[0].append(cell);
    const filtered = new Set();
    const apply = () => {
      restoreIncoming(table);
      for (const r of filtered) restore(r);
      const bodies = visibleBodies(table);
      const rows = visibleRows(bodies);
      const available = rows.length >= MIN_ROWS;
      if (box.hidden === available) box.hidden = count.hidden = !available;
      const want = available ? fold(input.value).split(/\s+/).filter(Boolean) : [];
      if (want.length) {
        for (const r of rows) {
          const text = fold([...r.cells].map(textInCell).join('\n'));
          if (!want.every((w) => text.includes(w))) filtered.add(r);
        }
      }
      for (const r of filtered) {
        owners.set(r, filtered);
        r.hidden = true;
        r.setAttribute('data-table-filter-hidden', '');
        authoredChanges.observe(r, { attributeFilter: ['hidden'] });
      }
      authoredChanges.takeRecords();
      const shown = rows.length - filtered.size;
      clear.hidden = !want.length;
      const status = want.length ? `Showing ${shown} of ${rows.length} rows` : '';
      if (count.textContent !== status) count.textContent = status;
      if (want.length && !shown && bodies.length) { if (!none.isConnected) bodies.at(-1).after(none); } else none.remove();
    };
    input.addEventListener('input', apply);
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !input.value) return;
      e.preventDefault();
      input.value = '';
      apply();
    });
    clear.addEventListener('click', () => { input.value = ''; apply(); input.focus(); });
    filters.set(table, apply);
  };
  watch(doc, SEL, refresh);
}
export const TABLE_FILTER_SCRIPT = `(${bindTableFilter})(document, ${visibleCellText}, ${tableVisibility}, ${rowHasVisibleCells}, ${watchTables});`;
