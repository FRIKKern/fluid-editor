// A table on the published page (page.html, exportPage) gets a Copy button in its top right corner, shown while the table
// is pointed at or holds the focus: a Text block's table, a Markdown block's, or one a Code block draws in HTML or
// Markdown mode. Ours, inferred: not read on the oracle; the same pattern as the code Copy button (code-copy.js). A press
// puts the table on the clipboard twice over: tab-separated text, which a spreadsheet pastes as cells, and a plain HTML
// table, which a document pastes as a table; the button reads Copied for two seconds. Every row is copied in the order
// shown (a sorted Markdown table copies as sorted), a table with no header row copies its first row as data, and a
// merged cell keeps its columns with empty cells. A table of one cell gets no button. The button sits outside a wide
// table's sideways scroller (page-a11y.js), so it stays at the visible corner. The editor canvas and Preview show none.
// Self-contained, as it runs as page source.
export function bindTableCopy(doc) {
  const win = doc.defaultView;
  if (win.__tableCopy) return;
  win.__tableCopy = true;
  const SEL = '.sqs-block-html table, .sqs-block-markdown table, .sqs-block-code .sqs-code-container table';
  const style = doc.createElement('style');
  style.textContent = '.table-copy{position:relative}.table-copy-button{position:absolute;top:4px;right:4px;z-index:1;padding:2px 8px;border:1px solid rgba(0,0,0,.2);border-radius:4px;background:rgba(255,255,255,.9);color:#000;font:12px/1.4 system-ui,sans-serif;cursor:pointer;opacity:0}.table-copy:hover>.table-copy-button,.table-copy:focus-within>.table-copy-button{opacity:1}.table-copy-button:focus-visible{outline:2px solid currentColor;outline-offset:2px}';
  doc.head.append(style);
  const words = (cell) => cell.textContent.replace(/\s+/g, ' ').trim();
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // The rows as shown, each cell's words; a cell spanning columns is followed by empty ones so the columns line up.
  const read = (table) => [...table.rows].map((r) => [...r.cells].map((c) => ({ text: words(c), head: c.tagName === 'TH', span: c.colSpan || 1 })));
  const tsv = (rows) => rows.map((r) => r.flatMap((c) => [c.text, ...Array(c.span - 1).fill('')]).join('\t')).join('\n');
  const html = (rows) => `<table>${rows.map((r) => `<tr>${r.map((c) => {
    const tag = c.head ? 'th' : 'td';
    return `<${tag}${c.span > 1 ? ` colspan="${c.span}"` : ''}>${esc(c.text)}</${tag}>`;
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
  const bind = (table) => {
    if (table.dataset.tableCopy) return;
    if (read(table).reduce((n, r) => n + r.length, 0) < 2) return;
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
    let timer = 0;
    btn.addEventListener('click', () => {
      const rows = read(table);
      put(tsv(rows), html(rows)).then(() => {
        btn.textContent = 'Copied';
        win.clearTimeout(timer);
        timer = win.setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
      }, () => {});
    });
    wrap.append(btn);
  };
  const upgrade = () => { for (const t of doc.querySelectorAll(SEL)) bind(t); };
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new blocks.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const TABLE_COPY_SCRIPT = `(${bindTableCopy})(document);`;
