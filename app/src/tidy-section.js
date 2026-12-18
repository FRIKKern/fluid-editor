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
// line moved up by the closed rows above it. Whole rows from a whole top (the grid's) are read from the blocks' spans,
// sorted and merged, so time and memory follow the blocks, not how many rows lie between them; any other row number
// walks the rows as before.
function emptyRows(A, live, top, bottom, lockTop) {
  if (!Number.isSafeInteger(top) || !(bottom <= Number.MAX_SAFE_INTEGER) || !live.every((i) => typeof A[i][0] === 'number' && typeof A[i][2] === 'number')) {
    const cut = [];
    for (let r = top, run = []; r < bottom; r++) {
      if (!live.some((i) => A[i][0] <= r && r < A[i][2])) { run.push(r); continue; }
      if (run.length > 1 && run[0] > lockTop) cut.push(...run.slice(1));
      run = [];
    }
    return { length: cut.length, up: (line) => line - cut.filter((r) => r < line).length };
  }
  // A whole row r is covered by [a, b) when ceil(a) <= r < ceil(b); rows run from top up to (not at) ceil(bottom).
  const end = Math.ceil(bottom), spans = [];
  for (const i of live) {
    const lo = Math.max(Math.ceil(A[i][0]), top), hi = Math.min(Math.ceil(A[i][2]), end);
    if (lo < hi) spans.push([lo, hi]);
  }
  spans.sort((p, q) => p[0] - q[0]);
  // Closed runs from[k] to to[k], and the rows the runs before run k close.
  const from = [], to = [], before = [];
  let at = top, length = 0; // at: the first row not read yet
  for (const [lo, hi] of spans) {
    if (lo - at > 1 && at > lockTop) { from.push(at + 1); to.push(lo); before.push(length); length += lo - (at + 1); }
    if (hi > at) at = hi;
  }
  return {
    length,
    up: (line) => {
      const last = Math.ceil(line); // a whole row r is above line when r < ceil(line)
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
