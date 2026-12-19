// Fill in Chart's data grid (ours, not read on the oracle). Cmd+D (Ctrl+D) in a cell fills the empty cells below it in
// its column, down to the last row, from the filled cells above; Cmd+R (Ctrl+R) fills the empty cells to the right along
// its row. A filled cell is never overwritten. The values stay text, as typed ones are.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const empty = (v) => String(v ?? '').trim() === '';
const decimals = (t) => (t.split('.')[1] || '').replace(/e.*$/i, '').length;

// A month or weekday name, whole or cut short to 3 letters or more ('Sept', 'Thurs'), as [list, index, whole?].
function named(t) {
  const w = t.toLowerCase();
  if (w.length < 3 || !/^[a-z]+$/.test(w)) return null;
  for (const list of [MONTHS, DAYS]) {
    const i = list.findIndex((n) => n.toLowerCase().startsWith(w));
    if (i >= 0) return [list, i, list[i].toLowerCase() === w];
  }
  return null;
}
// The kind of a cell's text: a number, a month or weekday name, a label ending in a number, or plain text. A number is
// digits with an optional dot and more digits after it (not \d+\.?\d*, whose digits split between \d+ and \d* every way
// when the text is no number, so 40,000 digits and an x took about 1.7 s).
function kindOf(t) {
  if (/^[-+]?(\d+(\.\d*)?|\.\d+)(e[-+]?\d+)?$/i.test(t)) return { kind: 'num', n: Number(t) };
  const nm = named(t);
  if (nm) return { kind: nm[0] === MONTHS ? 'month' : 'day', i: nm[1], whole: nm[2] };
  const m = /^(.*\D)(\d+)$/.exec(t);
  if (m) return { kind: `label:${m[1]}`, n: Number(m[2]), width: m[2].length };
  return { kind: 'text' };
}
// The one step between each value and the next, or null when they go by no even step.
function evenStep(ns, mod) {
  if (ns.length < 2) return null;
  const at = (d) => (mod ? ((d % mod) + mod) % mod : d);
  const s = at(ns[1] - ns[0]);
  return ns.every((n, k) => k === 0 || Math.abs(at(n - ns[k - 1]) - s) < 1e-9) ? s : null;
}
const caseLike = (t, like) => (like === like.toUpperCase() ? t.toUpperCase() : like === like.toLowerCase() ? t.toLowerCase() : t);

// The next n values after cells, as a spreadsheet's fill goes on: numbers by their even step (else the last repeats),
// month and weekday names through the year or week, a label ending in a number counting on; other text repeats. Only the
// cells at the end that are of the last one's kind make the pattern.
export function continueSeries(cells, n) {
  const texts = cells.map((v) => String(v ?? '').trim()).filter((t) => t !== '');
  if (!texts.length || n <= 0) return [];
  const kinds = texts.map(kindOf), last = kinds.at(-1), lastText = texts.at(-1);
  let from = kinds.length - 1;
  while (from > 0 && kinds[from - 1].kind === last.kind) from--;
  const run = kinds.slice(from), runText = texts.slice(from);
  const out = [];
  if (last.kind === 'num') {
    const step = evenStep(run.map((k) => k.n)), d = Math.max(...runText.map(decimals));
    for (let k = 1; k <= n; k++) out.push(step == null ? lastText : (last.n + step * k).toFixed(Math.min(d, 20)));
  } else if (last.kind === 'month' || last.kind === 'day') {
    const list = last.kind === 'month' ? MONTHS : DAYS, whole = run.some((k, j) => k.whole && runText[j].length > 3) || (last.whole && lastText.length > 3);
    const step = evenStep(run.map((k) => k.i), list.length) || 1;
    for (let k = 1; k <= n; k++) {
      const name = list[(last.i + step * k) % list.length];
      out.push(caseLike(whole ? name : name.slice(0, 3), lastText));
    }
  } else if (last.kind.startsWith('label:')) {
    const head = last.kind.slice(6), step = evenStep(run.map((k) => k.n)) || 1;
    for (let k = 1; k <= n; k++) out.push(`${head}${String(Math.max(0, last.n + step * k)).padStart(last.width, '0')}`);
  } else for (let k = 1; k <= n; k++) out.push(lastText);
  return out;
}

// Along one line of the grid (get(i) and set(out, i, v) for places first..len-1): the filled run that ends at `at`, or at
// the nearest filled cell before it, gives the pattern; the empty places after it take its values. Nothing to fill gives
// the data back as it was.
function fillLine(data, at, len, first, get, set) {
  let end = at;
  while (end >= first && empty(get(end))) end--;
  if (end < first || end >= len - 1) return data;
  let start = end;
  while (start > first && !empty(get(start - 1))) start--;
  const src = [];
  for (let i = start; i <= end; i++) src.push(get(i));
  const more = continueSeries(src, len - 1 - end);
  let out = null;
  more.forEach((v, k) => {
    const i = end + 1 + k;
    if (!empty(get(i))) return;
    out ||= data.map((row) => [...row]);
    set(out, i, v);
  });
  return out || data;
}

// Cmd+D: the column under row r, below the header row. Cmd+R: the row right of column c, past the label column.
export const fillDown = (data, r, c) => (r >= 1 ? fillLine(data, r, data.length, 1, (i) => data[i]?.[c], (o, i, v) => { o[i][c] = v; }) : data);
export const fillRight = (data, r, c) => (c >= 1 && data[r] ? fillLine(data, c, data[0].length, 1, (i) => data[r][i], (o, i, v) => { o[r][i] = v; }) : data);

// The grid's keydown calls this with the cell under the caret (r, c); true when the key was a fill. The fill is one undo
// step (write) and the focus stays in the cell. With nothing to fill the grid says so to a screen reader and on the cell.
export function fillKey(e, cell, r, c, dialogEl, read, write) {
  const k = e.key.toLowerCase();
  if (!(e.metaKey || e.ctrlKey) || e.shiftKey || (k !== 'd' && k !== 'r')) return false;
  e.preventDefault();
  cell.blur(); // a typed value is kept before the fill
  const data = read(), next = data && (k === 'd' ? fillDown(data, r, c) : fillRight(data, r, c));
  if (next && next !== data) write(next);
  const at = dialogEl.querySelector(`[data-dl-cell="${r},${c}"]`);
  at?.focus({ preventScroll: true });
  if (next && next === data) {
    let live = dialogEl.querySelector('.dl-fill-live');
    if (!live) {
      live = dialogEl.appendChild(Object.assign(document.createElement('span'), { className: 'dl-fill-live' }));
      live.setAttribute('role', 'status');
      live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
    }
    live.textContent = '';
    live.textContent = 'Nothing to fill';
    if (at) { at.title = 'Nothing to fill'; setTimeout(() => { if (at.title === 'Nothing to fill') at.removeAttribute('title'); }, 2000); }
  }
  return true;
}
