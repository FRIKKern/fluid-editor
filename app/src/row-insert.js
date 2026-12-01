// Insert Row Here, Remove Row Here and Remove Empty Rows on the section menu (section-menu.js), so a space can be opened or
// closed in the middle of a layout without moving every block below by hand. Ours, not read on the oracle. Each works on one
// view's areas (desktop or mobile) and gives the new areas, in the blocks' order, without changing them.
const areaOf = (b, view) => b.layout[view].area;
const shown = (b, view) => !b.layout[view].hidden;

// n rows opened at row: a block starting at or below it moves down n, a block spanning it grows by n, one above stays.
export function insertRows(blocks, row, n, view) {
  return blocks.map((b) => {
    const [r0, c0, r1, c1] = areaOf(b, view);
    if (r0 >= row) return [r0 + n, c0, r1 + n, c1];
    if (r1 > row) return [r0, c0, r1 + n, c1];
    return [r0, c0, r1, c1];
  });
}

// The given rows taken out: every line moves up by the rows taken above it; a block keeps one row at least.
function closeRows(blocks, rows, view) {
  const above = (line) => rows.filter((r) => r < line).length;
  return blocks.map((b) => {
    const [r0, c0, r1, c1] = areaOf(b, view);
    const t = r0 - above(r0);
    return [t, c0, Math.max(t + 1, r1 - above(r1)), c1];
  });
}

// The shown block that starts or ends in row, else null: such a row cannot be taken out.
export const rowBlocker = (blocks, row, view) => blocks.find((b) => shown(b, view) && (areaOf(b, view)[0] === row || areaOf(b, view)[2] - 1 === row)) || null;

// Row taken out, a block spanning it one shorter: { areas } or { blocker } when a block starts or ends in it.
export function removeRow(blocks, row, view) {
  const blocker = rowBlocker(blocks, row, view);
  return blocker ? { blocker } : { areas: closeRows(blocks, [row], view) };
}

// The rows of the section, down to the last shown block's, that no shown block covers.
export function emptyRows(blocks, rows, view) {
  const on = blocks.filter((b) => shown(b, view)).map((b) => areaOf(b, view));
  const last = Math.min(rows, Math.max(0, ...on.map((a) => a[2] - 1)));
  const out = [];
  for (let r = 1; r <= last; r++) if (!on.some((a) => a[0] <= r && a[2] > r)) out.push(r);
  return out;
}

// Every empty row taken out at once: { areas, count }.
export function removeEmptyRows(blocks, rows, view) {
  const gone = emptyRows(blocks, rows, view);
  return { areas: closeRows(blocks, gone, view), count: gone.length };
}

// A number typed with the section menu open (menu: its element, open() true while it is the section menu): the count Insert
// Row Here then opens, shown on its row; any other key leaves it. Up to 99.
export function bindRowCount(docs, { menu, open }) {
  const label = (n) => (n > 1 ? `Insert Rows Here: ${n}` : 'Insert Row Here');
  const onKey = (e) => {
    if (!open() || !/^[0-9]$/.test(e.key) || e.metaKey || e.ctrlKey || e.altKey) return;
    const row = menu.querySelector('[data-cm="sm-row-in"]');
    if (!row) return;
    e.preventDefault(); e.stopPropagation();
    const typed = ((menu.dataset.typed || '') + e.key).replace(/^0+/, '').slice(-2), n = Math.max(1, +typed);
    menu.dataset.typed = typed;
    row.dataset.n = String(n);
    row.setAttribute('aria-label', label(n));
    row.querySelector('span').textContent = label(n);
  };
  for (const d of docs) d.addEventListener('keydown', onKey, true);
}
