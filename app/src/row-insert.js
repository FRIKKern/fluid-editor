// Insert Row Here, Remove Row Here and Remove Empty Rows on the section menu (section-menu.js), so a space can be opened or
// closed in the middle of a layout without moving every block below by hand. Ours, not read on the oracle. Each works on one
// view's areas (desktop or mobile) and gives the new areas, in the blocks' order, without changing them.
const areaOf = (b, view) => b.layout[view].area;
const shown = (b, view) => !b.layout[view].hidden;

// A child picked in Layers belongs to its enclosing stack. The menu and the eventual
// insert both check the lock, since the selection can change while the menu is open.
export function lockedParent(blocks, ids) {
  const picked = new Set(ids);
  const held = (b, above) => (above && picked.has(b.id)) || b.children?.some((c) => held(c, above || b.locked));
  return blocks.some((b) => held(b, false));
}

// Add Block opens space after the last selected block in reading order, or below the whole section.
// A wide block can reach under an earlier column. Clear it first, then move the remaining rows together,
// using any gap already there. Hidden blocks keep their places in this view.
export function insertAfter(blocks, block, ids, view, lastLine) {
  const area = (b) => areaOf(b, view);
  const order = blocks.filter((b) => shown(b, view))
    .sort((a, b) => area(a)[0] - area(b)[0] || area(a)[1] - area(b)[1]);
  const selected = new Set(ids);
  let i = order.findLastIndex((b) => selected.has(b.id) || b.children?.some((c) => selected.has(c.id)));
  const [r, c, end, right] = area(block), w = right - c, h = end - r;
  const col = view === 'desktop' && i >= 0 ? Math.max(2, Math.min(area(order[i])[1], lastLine - 1 - w)) : c;
  let row = 1;
  for (let k = 0; k < order.length && (i < 0 || k <= i); k++) {
    const [, left, bottom, last] = area(order[k]);
    if (i < 0 || k === i || (left < col + w && col < last)) row = Math.max(row, bottom);
  }
  // A lock stops reflow. Use a gap before it if the shifted rows fit there. Otherwise
  // clear the locked block and try the next stretch, leaving everything above it still.
  let stop = order.length, bottom = 0;
  for (let k = i + 1; i >= 0 && k < order.length; k++) {
    const [top, , endRow] = area(order[k]);
    if (order[k].locked) {
      const shift = row + h - area(order[i + 1])[0];
      if (shift <= 0 || Math.max(row + h, bottom + shift) <= top) { stop = k; break; }
      i = k;
      row = Math.max(row, bottom, endRow);
    }
    bottom = Math.max(bottom, endRow);
  }
  block.layout[view].area = [row, col, row + h, col + w];
  if (i < 0 || !order[i + 1]) return;
  const shift = row + h - area(order[i + 1])[0];
  if (shift <= 0) return;
  for (const b of order.slice(i + 1, stop)) {
    const [top, left, bottom, last] = area(b);
    b.layout[view].area = [top + shift, left, bottom + shift, last];
  }
}

// A duplicate or a split Text normally opens its own height directly below the original.
// Where a lock could move, use the same gap search as Add Block and keep the original columns.
export function copyBelow(blocks, orig, copy, view, lastLine) {
  const m = areaOf(orig, view), h = m[2] - m[0];
  if (blocks.some((b) => b.locked)) return insertAfter(blocks, copy, [orig.id], view, lastLine);
  for (const b of blocks) {
    const a = areaOf(b, view);
    if (b !== orig && a[0] >= m[2]) b.layout[view].area = [a[0] + h, a[1], a[2] + h, a[3]];
  }
  copy.layout[view].area = [m[2], m[1], m[2] + h, m[3]];
}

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
// sorted: rows is emptyRows' own plain list (see below), so the rows above a number line are found by a binary search.
function closeRows(blocks, rows, view, sorted = false) {
  let fast = sorted;
  const above = (line) => {
    if (fast && pristine()) {
      if (typeof line !== 'number') return rows.filter((r) => r < line).length;
      let lo = 0, hi = rows.length;
      while (lo < hi) { const m = (lo + hi) >>> 1; if (rows[m] < line) lo = m + 1; else hi = m; }
      return lo;
    }
    fast = false; // a changed filter has had the list, so page code may hold it
    return rows.filter((r) => r < line).length;
  };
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

// Built-ins as they were at load, read by their descriptors so no getter runs. The row walks below skip the old per-row
// reads only while these are unchanged, Array.prototype and Object.prototype hold no index keys (no setter fires on a
// push) and every area is a plain own number, so nothing the old walk did could run page code or tell the two apart.
const GOPD = Object.getOwnPropertyDescriptor, HAS_OWN = Object.hasOwn, NAMES = Object.getOwnPropertyNames;
const PROTO = Object.getPrototypeOf, ARRAY = Array, ARRAY_PROTO = Array.prototype, OBJECT_PROTO = Object.prototype;
const SPECIES = Symbol.species, F64 = Float64Array;
const ownValue = (o, k) => { const d = GOPD(o, k); return d && HAS_OWN(d, 'value') ? d.value : undefined; };
const SOME = ownValue(ARRAY_PROTO, 'some'), PUSH = ownValue(ARRAY_PROTO, 'push'), FILTER = ownValue(ARRAY_PROTO, 'filter');
const SPECIES_D = GOPD(ARRAY, SPECIES), SPECIES_GET = SPECIES_D && HAS_OWN(SPECIES_D, 'get') ? SPECIES_D.get : undefined;
const kept = (o, k, v) => { const d = GOPD(o, k); return !!d && HAS_OWN(d, 'value') && d.value === v; };
const noIndexKeys = (o) => {
  const keys = NAMES(o);
  for (let i = 0; i < keys.length; i++) { const k = keys[i]; if (`${k >>> 0}` === k && k !== '4294967295') return false; }
  return true;
};
function pristine() {
  if (typeof SOME !== 'function' || typeof PUSH !== 'function' || typeof FILTER !== 'function' || typeof SPECIES_GET !== 'function') return false;
  if (!kept(ARRAY_PROTO, 'some', SOME) || !kept(ARRAY_PROTO, 'push', PUSH) || !kept(ARRAY_PROTO, 'filter', FILTER) || !kept(ARRAY_PROTO, 'constructor', ARRAY)) return false;
  const sp = GOPD(ARRAY, SPECIES);
  if (!sp || !HAS_OWN(sp, 'get') || sp.get !== SPECIES_GET || PROTO(ARRAY_PROTO) !== OBJECT_PROTO) return false;
  return noIndexKeys(ARRAY_PROTO) && noIndexKeys(OBJECT_PROTO);
}

// Sorts lo (and hi with it) by lo, a merge sort of our own so no page code runs. Gives { lo, hi } sorted.
function sortSpans(lo, hi, n) {
  let a = lo, b = hi, c = new F64(n), d = new F64(n), t;
  for (let w = 1; w < n; w *= 2) {
    for (let s = 0; s < n; s += 2 * w) {
      const m = s + w < n ? s + w : n, e = s + 2 * w < n ? s + 2 * w : n;
      let i = s, j = m, k = s;
      while (i < m && j < e) { if (a[j] < a[i]) { c[k] = a[j]; d[k++] = b[j++]; } else { c[k] = a[i]; d[k++] = b[i++]; } }
      while (i < m) { c[k] = a[i]; d[k++] = b[i++]; }
      while (j < e) { c[k] = a[j]; d[k++] = b[j++]; }
    }
    t = a; a = c; c = t; t = b; b = d; d = t;
  }
  return { lo: a, hi: b };
}

// The rows 1 to last that no area in on covers, the same rows the old walk (r++ from 1, each row reading every area) found,
// read from the areas' own spans: row r is covered by [a, b) when first(a) <= r < first(b), first(v) the first row r >= v
// (1 at most, R + 1 at least). Gives null, nothing pushed, when on or an area is not plain or last is not below 2^53 (r++
// would stop moving there), so the old walk runs.
function emptyRowsBySpans(on, last, out) {
  if (!(last < 2 ** 53) || !pristine()) return null;
  if (typeof on !== 'object' || on === null || PROTO(on) !== ARRAY_PROTO || HAS_OWN(on, 'some')) return null;
  const n = ownValue(on, 'length');
  if (typeof n !== 'number' || n >>> 0 !== n) return null;
  const R = last >= 1 ? last - (last % 1) : 0;
  const first = (v) => (v <= 1 ? 1 : v > R ? R + 1 : v % 1 === 0 ? v : v - (v % 1) + 1);
  const lo = new F64(n), hi = new F64(n);
  let m = 0;
  for (let i = 0; i < n; i++) {
    const a = ownValue(on, i);
    if (typeof a !== 'object' || a === null) return null;
    const a0 = ownValue(a, 0), a2 = ownValue(a, 2);
    if (typeof a0 !== 'number' || typeof a2 !== 'number') return null;
    if (a0 !== a0 || a2 !== a2) continue; // NaN covers no row
    const l = first(a0), h = first(a2);
    if (l < h) { lo[m] = l; hi[m++] = h; }
  }
  const { lo: slo, hi: shi } = sortSpans(lo, hi, m);
  let at = 1; // the first row not read yet
  for (let k = 0; k < m; k++) {
    for (; at < slo[k]; at++) out.push(at);
    if (shi[k] > at) at = shi[k];
  }
  for (; at <= R; at++) out.push(at);
  return out;
}

// The rows of the section, down to the last shown block's, that no shown block covers. plain: the list came from the
// spans above, so no page code has seen it.
function emptyRowsOf(blocks, rows, view) {
  const on = blocks.filter((b) => shown(b, view)).map((b) => areaOf(b, view));
  const last = Math.min(rows, Math.max(0, ...on.map((a) => a[2] - 1)));
  const out = [];
  if (emptyRowsBySpans(on, last, out)) return { out, plain: true };
  for (let r = 1; r <= last; r++) if (!on.some((a) => a[0] <= r && a[2] > r)) out.push(r);
  return { out, plain: false };
}
export const emptyRows = (blocks, rows, view) => emptyRowsOf(blocks, rows, view).out;

// Every empty row taken out at once: { areas, count }.
export function removeEmptyRows(blocks, rows, view) {
  const { out: gone, plain } = emptyRowsOf(blocks, rows, view);
  return { areas: closeRows(blocks, gone, view, plain), count: gone.length };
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
