// A table on the published page (page.html, exportPage) gets a Copy button in its top right corner, shown while the table
// is pointed at or holds the focus: a Text block's table, a Markdown block's, or one a Code block draws in HTML or
// Markdown mode. Ours, inferred: not read on the oracle; the same pattern as the code Copy button (code-copy.js). A press
// puts the table on the clipboard twice over: tab-separated text, which a spreadsheet pastes as cells, and a plain HTML
// table, which a document pastes as a table; the button reads Copied for two seconds. Every row is copied in the order
// shown (a sorted Markdown table copies as sorted), a table with no header row copies its first row as data, and a
// merged cell keeps its columns with empty cells. A table of one cell gets no button. The button sits outside a wide
// table's sideways scroller (page-a11y.js), so it stays at the visible corner. The editor canvas and Preview show none.
import { visibleCellText, tableVisibility, rowHasVisibleCells, watchTables } from './table-cell-text.js';

export function bindTableCopy(doc, cellText = visibleCellText, visibilityOf = tableVisibility,
  hasVisibleCells = rowHasVisibleCells, watch = watchTables) {
  const win = doc.defaultView;
  if (win.__tableCopy) return;
  win.__tableCopy = true;
  const SEL = '.sqs-block-html table, .sqs-block-markdown table, .sqs-block-code .sqs-code-container table';
  const style = doc.createElement('style');
  style.textContent = '.table-copy{position:relative}.table-copy-button{position:absolute;top:4px;right:4px;z-index:1;padding:2px 8px;border:1px solid rgba(0,0,0,.2);border-radius:4px;background:rgba(255,255,255,.9);color:#000;font:12px/1.4 system-ui,sans-serif;cursor:pointer;opacity:0}.table-copy-button[hidden]{display:none!important}.table-copy:hover>.table-copy-button,.table-copy:focus-within>.table-copy-button{opacity:1}.table-copy-button:focus-visible{outline:2px solid currentColor;outline-offset:2px}';
  doc.head.append(style);
  const visibleGroup = (group) => {
    const state = visibilityOf(group, win);
    return state !== null && state !== 'collapse' && !group.classList.contains('table-filter-none');
  };
  const canCopy = (table) => {
    const state = visibilityOf(table, win, true);
    if (state === null || state === 'collapse') return false;
    let group, showGroup, placeholder, cells = 0, visible = false;
    for (const row of table.rows) {
      if (group !== row.parentElement) {
        group = row.parentElement;
        placeholder = group.classList.contains('table-filter-none');
        showGroup = !visible && !placeholder && visibleGroup(group);
      }
      if (placeholder) continue;
      cells += row.cells.length;
      visible ||= showGroup && hasVisibleCells(row, win, cellText, visibilityOf);
      if (visible && cells >= 2) return true;
    }
    return false;
  };
  const signedNumber = /^[+-](?:\d+(?:[.,]\d+)*|[.,]\d+)(?:e[+-]?\d+)?$/i;
  const signedGroups = /^[+-]\d+(?:[ \u00a0\u202f]+\d+)+(?:[.,]\d+)?$/;
  const words = (cell, visibility) => {
    const rendered = visibility === 'visible' && cell.getClientRects().length > 0;
    const visibleText = (rendered ? cell.innerText : null) ?? cellText(cell, win, visibility);
    if (visibleText === null) return null;
    const text = visibleText.replace(/\r\n?/g, '\n');
    // Both clipboard formats can land in a spreadsheet. Prefix formula-like text before quoting or escaping it.
    const value = text.trim();
    const formula = /^\s*[=@\t\n]/u.test(text) || (/^[+-]/.test(value) && !signedNumber.test(value) && !signedGroups.test(value));
    return formula ? "'" + text : text;
  };
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // Rows without layout boxes are skipped. Collapsed or invisible rows still take part in rowspan placement.
  const read = (table) => {
    const rows = [];
    let group, showGroup, spans = [], nextRowIndex = 0;
    for (const r of table.rows) {
      if (r.parentElement !== group) {
        group = r.parentElement;
        showGroup = visibleGroup(group);
        spans = [];
        nextRowIndex = 0;
      }
      if (!showGroup) continue;
      const rowVisibility = visibilityOf(r, win);
      if (rowVisibility === null) continue;
      let visible = rowVisibility === 'visible';
      const index = nextRowIndex++;
      const slots = [];
      spans.forEach((c, col) => { if (c.end > index) slots[col] = c; });
      let col = 0;
      for (const cell of r.cells) {
        const visibility = visibilityOf(cell, win);
        if (visibility === null) continue;
        while (slots[col]) col++;
        const span = cell.colSpan;
        const end = cell.rowSpan === 0 ? Infinity : index + cell.rowSpan;
        const text = rowVisibility === 'collapse' || visibility === 'collapse' ? null : words(cell, visibility);
        visible ||= text !== null;
        const c = { text: text ?? '', head: cell.tagName === 'TH', span, end, height: 0 };
        for (let k = 0; k < span; k++) slots[col++] = c;
      }
      spans = slots;
      if (!visible) continue;
      // A null slot belongs to a merge. An undefined slot is a missing cell.
      rows.push(Array.from(slots, (c, k) => {
        if (!c) return undefined;
        if (c === slots[k - 1]) return null;
        c.height++;
        return c.height === 1 ? c : null;
      }));
    }
    const width = rows.reduce((n, r) => Math.max(n, r.length), 0);
    return rows.map((r) => Array.from({ length: width }, (_, k) => r[k]));
  };
  const quote = (s) => /["\t\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  const tsv = (rows) => rows.map((r) => r.map((c) => quote(c?.text ?? '')).join('\t')).join('\n');
  const html = (rows) => `<table>${rows.map((r) => `<tr>${r.map((c) => {
    if (c === null) return '';
    if (!c) return '<td></td>';
    const tag = c.head ? 'th' : 'td';
    return `<${tag}${c.span > 1 ? ` colspan="${c.span}"` : ''}${c.height > 1 ? ` rowspan="${c.height}"` : ''}>${esc(c.text).replaceAll('\n', '<br>')}</${tag}>`;
  }).join('')}</tr>`).join('')}</table>`;
  // Both forms where the clipboard takes several; else a copy event that sets both; else the text alone.
  const put = (text, markup) => {
    const clip = win.navigator.clipboard;
    if (clip?.write && win.ClipboardItem) {
      return clip.write([new win.ClipboardItem({
        'text/plain': new win.Blob([text], { type: 'text/plain' }),
        'text/html': new win.Blob([markup], { type: 'text/html' }),
      })]);
    }
    let set = false;
    const onCopy = (e) => { e.clipboardData.setData('text/plain', text); e.clipboardData.setData('text/html', markup); e.preventDefault(); set = true; };
    doc.addEventListener('copy', onCopy);
    try { doc.execCommand('copy'); } catch { /* refused */ }
    doc.removeEventListener('copy', onCopy);
    if (set) return Promise.resolve();
    return clip?.writeText ? clip.writeText(text) : Promise.reject(new Error('copy refused'));
  };
  const buttons = new WeakMap();
  const refresh = (table) => {
    const available = canCopy(table);
    const existing = buttons.get(table);
    if (existing) {
      if (existing.hidden !== !available) existing.hidden = !available;
      return;
    }
    if (!available) return;
    table.dataset.tableCopy = '1';
    // A wide table's scroller (page-a11y.js) goes inside the wrapper with it; one wrapped later lands inside too.
    const box = table.parentElement.classList.contains('fe-table-scroll') ? table.parentElement : table;
    const wrap = doc.createElement('div');
    wrap.className = 'table-copy';
    box.replaceWith(wrap);
    wrap.append(box);
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'table-copy-button';
    btn.textContent = 'Copy';
    btn.setAttribute('aria-label', 'Copy table');
    btn.style.visibility = 'visible';
    let timer = 0;
    btn.addEventListener('click', () => {
      if (!canCopy(table)) return;
      const rows = read(table);
      put(tsv(rows), html(rows)).then(() => {
        btn.textContent = 'Copied';
        win.clearTimeout(timer);
        timer = win.setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
      }, () => {});
    });
    wrap.append(btn);
    buttons.set(table, btn);
  };
  watch(doc, SEL, refresh);
}
export const TABLE_COPY_SCRIPT = `(${bindTableCopy})(document, ${visibleCellText}, ${tableVisibility}, ${rowHasVisibleCells}, ${watchTables});`;
