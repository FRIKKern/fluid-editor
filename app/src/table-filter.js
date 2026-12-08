// A long table in a published Markdown block (or a Code block's Markdown) gets a Filter box above it. Ours, inferred: not
// read on the oracle. A table of eight or more body rows shows a 'Filter rows' box; typing hides each row that does not
// hold every typed word in some cell, with accents and case folded. A polite line under the table reads 'Showing 3 of 24
// rows', and a 'No rows match' row stands in when none are left. Escape or the box's Clear button shows every row again.
// Rows are only hidden, never moved, so the header sort (md-table-sort.js) and the filter work together: a sorted table
// filters in its sorted order and a filtered one sorts its shown rows. The words typed are not kept. Tables under eight
// rows get no box. The editor canvas and Preview keep plain tables: only page.html and the exported page run this, as
// part of MD_TABLE_SORT_SCRIPT.
import { visibleCellText, tableVisibility } from './table-cell-text.js';

export function bindTableFilter(doc, cellText = visibleCellText, visibilityOf = tableVisibility) {
  const win = doc.defaultView;
  if (win.__tableFilter) return;
  win.__tableFilter = true;
  const SEL = '.sqs-block-markdown table, .sqs-block-code .sqs-code-container table';
  const MIN_ROWS = 8;
  const style = doc.createElement('style');
  style.textContent = '.table-filter{display:flex;align-items:center;gap:.5em;margin:0 0 .5em;font-size:.9em}.table-filter input{font:inherit;padding:.2em .4em;min-width:0;flex:0 1 16em}.table-filter input::-webkit-search-cancel-button{display:none}.table-filter-clear{font:inherit;cursor:pointer}.table-filter-clear[hidden],table[data-table-filter] tr[hidden]{display:none!important}.table-filter-count{font-size:.85em;margin:.2em 0 0}.table-filter-count:empty{display:none}.table-filter-none td{font-style:italic;opacity:.7}';
  doc.head.append(style);
  // Letters NFD keeps whole (ø, æ, ß ...) fold by hand, so 'tromso' finds Tromsø.
  const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase().replace(/[øœæßđłþ]/g, (c) => ({ ø: 'o', œ: 'oe', æ: 'ae', ß: 'ss', đ: 'd', ł: 'l', þ: 'th' })[c]);
  const textInCell = (cell) => cellText(cell, win, visibilityOf(cell, win));
  const visibleRow = (row) => {
    const visibility = visibilityOf(row, win);
    return visibility === 'visible' || (visibility === 'hidden' && [...row.cells].some((cell) => textInCell(cell) !== null));
  };
  let n = 0;
  const bind = (table) => {
    if (table.dataset.tableFilter) return;
    const visibleBodies = () => {
      const tableState = visibilityOf(table, win, true);
      if (tableState === null || tableState === 'collapse') return [];
      return [...table.tBodies].filter((body) => {
        const visibility = visibilityOf(body, win);
        return visibility !== null && visibility !== 'collapse' && !body.classList.contains('table-filter-none');
      });
    };
    const visibleRows = (bodies) => bodies.flatMap((body) => [...body.rows].filter(visibleRow));
    if (visibleRows(visibleBodies()).length < MIN_ROWS) return;
    table.dataset.tableFilter = '1';
    const id = `table-filter-${++n}`;
    const anchor = table.parentElement.classList.contains('fe-table-scroll') ? table.parentElement : table;
    const revealControls = visibilityOf(anchor.parentElement, win) !== 'visible';
    const box = doc.createElement('div');
    box.className = 'table-filter';
    if (revealControls) box.style.visibility = 'visible';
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
    if (revealControls) count.style.visibility = 'visible';
    const next = anchor.nextElementSibling;
    (next && next.classList.contains('md-sort-status') ? next : anchor).after(count);
    // The stand-in row lives in its own tbody, there only while nothing matches, so the sort never moves it.
    const none = doc.createElement('tbody');
    none.className = 'table-filter-none';
    if (visibilityOf(table, win) === 'hidden') none.style.visibility = 'visible';
    const cell = doc.createElement('td');
    cell.colSpan = Math.max(1, ...[...table.rows].map((r) => [...r.cells].reduce((k, c) => k + (c.colSpan || 1), 0)));
    cell.textContent = 'No rows match';
    none.append(doc.createElement('tr'));
    none.rows[0].append(cell);
    const filtered = new Set();
    const apply = () => {
      const want = fold(input.value).split(/\s+/).filter(Boolean);
      // Sample authored visibility after lifting the hidden attribute set by the previous filter pass.
      for (const r of filtered) r.hidden = false;
      filtered.clear();
      const bodies = visibleBodies();
      const rows = visibleRows(bodies);
      let shown = 0;
      for (const r of rows) {
        const text = fold([...r.cells].map(textInCell).join('\n'));
        const hit = want.every((w) => text.includes(w));
        if (hit) shown++;
        else filtered.add(r);
      }
      for (const r of filtered) r.hidden = true;
      clear.hidden = !want.length;
      count.textContent = want.length ? `Showing ${shown} of ${rows.length} rows` : '';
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
  };
  const upgrade = () => { for (const t of doc.querySelectorAll(SEL)) bind(t); };
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new blocks.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const TABLE_FILTER_SCRIPT = `(${bindTableFilter})(document, ${visibleCellText}, ${tableVisibility});`;
