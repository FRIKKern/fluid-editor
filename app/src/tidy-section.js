// Tidy Section (ours, not read on the oracle): Alt+Shift+T, with a block of a section selected or the pointer over one, tidies
// that section in one undo step. Blocks of the same z that overlap by a single row or column are pushed one cell apart; the
// empty rows between blocks close up, keeping one row as a gap where there were more; and an edge one column or row off the
// same edge of a block before it (top to bottom, then left to right) moves onto it. A height never goes under its words' rows,
// and nothing moves onto a block it did not overlap before. A locked block stays, and the others tidy around it: rows above a
// locked block stay open.
import { LAST_LINE } from './render.js';
import { sayLocked } from './block-lock.js';

export const isTidyKey = (e) => e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyT';

const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const key = (i, j) => (i < j ? `${i},${j}` : `${j},${i}`);
// The one-cell step that takes a away from b, when a's edge sits one row or column inside b's far edge.
const steps = (a, b) => [
  a[0] === b[2] - 1 && a[0] > b[0] && [1, 0], a[2] === b[0] + 1 && a[2] < b[2] && [-1, 0],
  a[1] === b[3] - 1 && a[1] > b[1] && [0, 1], a[3] === b[1] + 1 && a[3] < b[3] && [0, -1],
].filter(Boolean);
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

// The empty rows to close, read from top down to bottom: of each run of rows no live block covers, every row but its
// first, when a covered row follows the run and the run starts below lockTop. Gives how many (length) and up(line): the
// line moved up by the closed rows above it. The rows are top, top + 1, top + 2, … (r++); while each of those sums is
// exact in a double (whole rows up to 2^53, half rows up to 2^52, …), row k is top + k, and the rows are read from the
// blocks' spans, sorted and merged, so time and memory follow the blocks, not how many rows lie between them. Any other
// row number (not a number, endless, or a step that would round) walks the rows as before.
function emptyRows(A, live, top, bottom, lockTop) {
  // q: the smallest power of two top is a whole multiple of (1 for a whole top); top + k is then exact while |top + k| <= 2^53 q.
  let q = 1;
  if (Number.isFinite(top)) while (!Number.isInteger(top / q)) q /= 2;
  if (!Number.isFinite(top) || !(Math.max(Math.abs(top), Math.abs(bottom) + 1) <= 2 ** 53 * q)
    || !live.every((i) => typeof A[i][0] === 'number' && typeof A[i][2] === 'number')) {
    const cut = [];
    for (let r = top, run = []; r < bottom; r++) {
      if (!live.some((i) => A[i][0] <= r && r < A[i][2])) { run.push(r); continue; }
      if (run.length > 1 && run[0] > lockTop) cut.push(...run.slice(1));
      run = [];
    }
    return { length: cut.length, up: (line) => line - cut.filter((r) => r < line).length };
  }
  // K: how many rows the walk reads (the first k with top + k >= bottom). first(v): the first row k with top + k >= v, at
  // most K. v - top is only a guess; the exact sums top + k settle it.
  const settle = (k, v, most) => {
    while (k > 0 && top + (k - 1) >= v) k--;
    while (k < most && top + k < v) k++;
    return k;
  };
  const K = top < bottom ? settle(Math.max(1, Math.ceil(bottom - top)), bottom, Infinity) : 0;
  const first = (v) => (!(v > top) ? 0 : !(v < bottom) ? K : settle(Math.min(K, Math.max(0, Math.ceil(v - top))), v, K));
  // Row k is covered by [a, b) when first(a) <= k < first(b).
  const spans = [];
  for (const i of live) {
    const lo = first(A[i][0]), hi = first(A[i][2]);
    if (lo < hi) spans.push([lo, hi]);
  }
  spans.sort((p, r) => p[0] - r[0]);
  // Closed runs of rows from[n] to to[n] (row numbers k), and the rows the runs before run n close.
  const from = [], to = [], before = [];
  let at = 0, length = 0; // at: the first row not read yet
  for (const [lo, hi] of spans) {
    if (lo - at > 1 && top + at > lockTop) { from.push(at + 1); to.push(lo); before.push(length); length += lo - (at + 1); }
    if (hi > at) at = hi;
  }
  return {
    length,
    up: (line) => {
      const last = first(line); // row k is above line when k < first(line)
      let a = 0, b = from.length;
      while (a < b) { const m = (a + b) >> 1; if (from[m] < last) a = m + 1; else b = m; }
      return line - (a === 0 ? 0 : before[a - 1] + (Math.min(to[a - 1], last) - from[a - 1]));
    },
  };
}

// blocks: a section's blocks; view 'desktop' or 'mobile'; minRows(b) the rows its content needs; locked(b) true when it stays.
// Returns the new area of each block, in order, the counts, and the note.
export function tidy(blocks, view, minRows = () => 1, locked = () => false) {
  const last = LAST_LINE[view], L = (b) => b.layout[view];
  const A = blocks.map((b) => [...L(b).area]), held = blocks.map((b) => !!locked(b));
  const live = blocks.map((b, i) => i).filter((i) => !L(blocks[i]).hidden); // a block hidden in this view keeps its area
  const before = (i, j) => A[i][0] - A[j][0] || A[i][1] - A[j][1] || i - j;
  const was = new Set(); // overlaps there from the start are left alone
  for (const i of live) for (const j of live) if (i < j && hit(A[i], A[j])) was.add(key(i, j));
  const fits = (i, a) => a[0] >= 1 && a[1] >= 1 && a[3] <= last && a[2] > a[0] && a[3] > a[1]
    && live.every((j) => j === i || !hit(a, A[j]) || was.has(key(i, j)));

  // 1. Same z, overlapping by one row or column: the later block steps away; a locked one leaves the step to the other.
  let apart = 0;
  const order = [...live].sort(before);
  for (const [n, i] of order.entries()) for (const j of order.slice(n + 1)) {
    if (L(blocks[i]).z !== L(blocks[j]).z || !hit(A[i], A[j])) continue;
    const [k, o] = !held[j] ? [j, i] : !held[i] ? [i, j] : [];
    if (k == null) continue;
    for (const [dr, dc] of steps(A[k], A[o])) {
      const a = [A[k][0] + dr, A[k][1] + dc, A[k][2] + dr, A[k][3] + dc];
      was.delete(key(i, j));
      if (fits(k, a)) { A[k] = a; apart++; break; }
      was.add(key(i, j));
    }
  }

  // 2. Empty rows between blocks close to one; not above a locked block, which cannot move up.
  const top = Math.min(...live.map((i) => A[i][0])), bottom = Math.max(...live.map((i) => A[i][2]));
  const lockTop = Math.max(0, ...live.filter((i) => held[i]).map((i) => A[i][0]));
  const cut = emptyRows(A, live, top, bottom, lockTop), up = cut.up;
  for (const i of live) if (!held[i]) A[i] = [up(A[i][0]), A[i][1], up(A[i][2]), A[i][3]];

  // 3. An edge one off the same edge of a block before it, or of a locked block, moves onto it, unless one already matches.
  let edges = 0;
  const done = [];
  for (const i of [...live].sort(before)) {
    const marks = [...done, ...live.filter((j) => held[j] && j !== i)];
    if (!held[i]) for (let e = 0; e < 4; e++) {
      const at = marks.map((j) => A[j][e]);
      const to = at.includes(A[i][e]) ? undefined : at.find((v) => Math.abs(v - A[i][e]) === 1);
      if (to === undefined) continue;
      const a = [...A[i]]; a[e] = to;
      const h = a[2] - a[0];
      if (h < A[i][2] - A[i][0] && h < minRows(blocks[i])) continue;
      if (fits(i, a)) { A[i] = a; edges++; }
    }
    done.push(i);
  }

  const said = [cut.length && `closed ${count(cut.length, 'row')}`, edges && `lined up ${count(edges, 'edge')}`, apart && `pushed apart ${count(apart, 'overlap')}`].filter(Boolean).join(', ');
  return { areas: A, rows: cut.length, edges, apart, note: said ? said[0].toUpperCase() + said.slice(1) : 'Section already tidy' };
}

// o: { frame the canvas iframe, off() no tidying now (a text edit, a drag, Preview), sid() the section to tidy or null,
// run(sid) tidies it as one undo step and returns the note, or null when nothing was done }.
export function bindTidy(o) {
  const onKey = (e) => {
    if (!isTidyKey(e) || e.target.closest?.('input, textarea, select, [contenteditable="true"]') || o.off()) return;
    const sid = o.sid();
    if (!sid) return;
    e.preventDefault(); e.stopPropagation();
    const said = o.run(sid);
    if (said) sayLocked(document, said);
  };
  document.addEventListener('keydown', onKey);
  o.frame.addEventListener('load', () => o.frame.contentDocument?.addEventListener('keydown', onKey));
  o.frame.contentDocument?.addEventListener('keydown', onKey);
}
