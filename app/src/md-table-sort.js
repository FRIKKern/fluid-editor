// A table in a published Markdown block (or a Code block's Markdown) sorts by a press on a column header. Ours, inferred:
// not read on the oracle. Each header's words become a button: a first press sorts the rows up by that column, a second
// down, a third back to the written order; the th's aria-sort says which and a small arrow shows it. A column whose filled
// cells are all numbers (separators, %, currency signs, a minus) sorts as numbers, all dates written 2026-12-01 as dates,
// the rest by the visitor's language with accents and case folded; empty cells stay last. A line under the table reads
// 'Sorted by Price, down' as a polite live region. A table of one row is left alone. The editor canvas and Preview keep
// plain headers: only page.html and the exported page run this. Self-contained, as it runs as page source. The script
// also carries a long table's Filter box (table-filter.js) and its pinned header and first column (table-sticky.js), and
// a [[contents]] line's On this page list (md-contents.js).
import { TABLE_FILTER_SCRIPT } from './table-filter.js';
import { TABLE_STICKY_SCRIPT } from './table-sticky.js';
import { TOC_SCRIPT } from './md-contents.js';

export function bindMdTableSort(doc) {
  const win = doc.defaultView;
  if (win.__mdTableSort) return;
  win.__mdTableSort = true;
  const SEL = '.sqs-block-markdown table, .sqs-block-code .sqs-code-container table';
  const style = doc.createElement('style');
  style.textContent = '.md-sort{all:unset;cursor:pointer;display:inline-flex;align-items:baseline;gap:.3em}.md-sort:focus-visible{outline:2px solid currentColor;outline-offset:2px}.md-sort::after{content:"\\2195";font-size:.75em;opacity:.35}th[aria-sort=ascending] .md-sort::after{content:"\\25B2";opacity:1}th[aria-sort=descending] .md-sort::after{content:"\\25BC";opacity:1}.md-sort-status{font-size:.85em;margin:.4em 0 0;min-height:1em}';
  doc.head.append(style);
  const collator = new win.Intl.Collator(win.navigator.language || undefined, { sensitivity: 'base', numeric: true });
  // '1,5' is one and a half, '1,500' and '1.500,25' carry thousands: the last of . and , is the decimal mark, unless every
  // group after a lone kind of mark has three digits.
  const num = (s) => {
    let t = s.replace(/[\s  '’$€£¥₹¢%]/g, '').replace(/^\((.*)\)$/, '-$1').replace(/^[−–]/, '-');
    if (!/^[-+]?\d[\d.,]*$/.test(t) || /[.,]$/.test(t)) return null;
    const dot = t.lastIndexOf('.'), comma = t.lastIndexOf(',');
    if (dot >= 0 && comma >= 0) t = dot > comma ? t.replace(/,/g, '') : t.replace(/\./g, '').replace(',', '.');
    else {
      const mark = dot >= 0 ? '.' : comma >= 0 ? ',' : '';
      if (mark) {
        const parts = t.split(mark);
        t = parts.length > 2 || parts.slice(1).every((p) => p.length === 3) && mark === ',' ? parts.join('') : parts.join('.');
      }
    }
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  };
  const date = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? Date.parse(s) : null);
  const words = (e) => e.textContent.replace(/\s+/g, ' ').trim();
  const bind = (table) => {
    if (table.dataset.mdSort) return;
    const head = table.querySelector(':scope > thead > tr'), body = table.querySelector(':scope > tbody');
    if (!head || !body || body.rows.length < 2) return;
    table.dataset.mdSort = '1';
    const ths = [...head.cells], written = [...body.rows];
    const status = doc.createElement('p');
    status.className = 'md-sort-status';
    status.setAttribute('aria-live', 'polite');
    (table.parentElement.classList.contains('fe-table-scroll') ? table.parentElement : table).after(status);
    let col = -1, dir = 0;
    const sortBy = (k) => {
      dir = col === k ? (dir + 1) % 3 : 1;
      col = dir ? k : -1;
      ths.forEach((th, j) => { if (j === col) th.setAttribute('aria-sort', dir === 1 ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort'); });
      let rows = written;
      if (dir) {
        const cells = written.map((r) => words(r.cells[k] || doc.createElement('td')));
        const filled = cells.filter(Boolean);
        const asNum = filled.length && filled.every((c) => num(c) !== null), asDate = !asNum && filled.length && filled.every((c) => date(c) !== null);
        const keyOf = (c) => (asNum ? num(c) : asDate ? date(c) : c);
        const order = written.map((r, j) => j).sort((a, b) => {
          const x = cells[a], y = cells[b];
          if (!x || !y) return !x && !y ? a - b : x ? -1 : 1;
          const kx = keyOf(x), ky = keyOf(y), d = asNum || asDate ? kx - ky : collator.compare(kx, ky);
          return (dir === 1 ? d : -d) || a - b;
        });
        rows = order.map((j) => written[j]);
      }
      body.append(...rows);
      status.textContent = dir ? `Sorted by ${words(ths[k])}, ${dir === 1 ? 'up' : 'down'}` : '';
    };
    ths.forEach((th, k) => {
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'md-sort';
      btn.append(...th.childNodes);
      th.append(btn);
      btn.addEventListener('click', () => sortBy(k));
    });
  };
  const upgrade = () => { for (const t of doc.querySelectorAll(SEL)) bind(t); };
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new blocks.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const MD_TABLE_SORT_SCRIPT = `(${bindMdTableSort})(document);${TABLE_FILTER_SCRIPT}${TABLE_STICKY_SCRIPT}${TOC_SCRIPT}`;
