// A2: after an edit a section's blocks follow the phone rows, top to bottom, then left to right
// (parity/findings/CAP-ORDER.json). A pair that overlaps on desktop with the same z follows them too, though blocks
// with the same z paint in DOM order, so the other one shows on top after: a Cmd+D copy at B's z over B, moved ahead of
// it by the phone rows at the next desktop move, both runs (CAP-A2SAMEZ.json, ours as built kept the pair, 0 of 2).
// Read in a section made here (Add Blank), so only there; a saved page's sections can't be read (0005), and there a
// desktop overlap still holds the pair, as before: ours, not read. A pair that overlaps on the phone with the same z
// keeps its order, in every section: ours, not read.
const overlaps = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const holdsIn = (names) => (x, y) => names.some((name) => {
  const L = x.layout[name], R = y.layout[name];
  return !!L && !!R && L.z === R.z && overlaps(L.area, R.area);
});
const phoneRank = (b) => b.layout.mobile?.area ?? [Infinity, Infinity];

// Held pairs don't sort on their own: take the first block by phone rows among those with no
// block held ahead of them still to come. The order that results never swaps a held pair, and a
// chain of held blocks stays in order even when its two ends don't overlap.
// made: the section was made here (its phoneFollows is set, true or false), where a desktop overlap holds nothing;
// read while it still follows, inferred once it stops.
export function phoneOrder(blocks, made = false) {
  const held = holdsIn(made ? ['mobile'] : ['desktop', 'mobile']);
  const left = [...blocks], out = [];
  while (left.length) {
    const free = left.filter((b, k) => !left.slice(0, k).some((o) => held(o, b)));
    const next = free.reduce((best, b) => {
      const p = phoneRank(best), q = phoneRank(b);
      return q[0] < p[0] || (q[0] === p[0] && q[1] < p[1]) ? b : best;
    });
    out.push(next);
    left.splice(left.indexOf(next), 1);
  }
  return out;
}

// After the first phone edit, put a taller block ahead of shorter ones it overlaps.
// Work from the phone rows so a whole chain can change order (CAP-A2CORPUS1STEPS
// s5, s6). At the same start the taller block also leads (CAP-A2CORPUS2 p1).
// Keep the paint order of overlapping blocks at the same z.
export function resizedAhead(blocks, was) {
  const edited = blocks.filter((b) => { const o = was.find((x) => x.id === b.id); return o && o.layout.mobile.area.join() !== b.layout.mobile.area.join(); });
  if (edited.length !== 1) return null;
  const out = [];
  const height = (a) => a[2] - a[0];
  for (const b of phoneOrder(blocks, true)) {
    const { area, z } = b.layout.mobile;
    let at = out.length;
    for (let k = out.length - 1; k >= 0; k--) {
      const other = out[k].layout.mobile;
      if (!overlaps(area, other.area)) continue;
      if (z === other.z) break;
      if (height(area) > height(other.area)) at = k;
    }
    out.splice(at, 0, b);
  }
  return out;
}

// A new block on a phone (parity/findings/CAP-NEWORDER*.json). `blocks` are in phone order; returns
// the place the new block takes. Only blocks that start at its place compare by size: same size, it goes after that block and what sits inside it; inside bigger
// ones, right after the smallest; around smaller ones, before the first. Anything else goes after
// the blocks at or above its place. When it lands lower, by the frame's scroll (CAP-T14LAND.json): a block that holds
// the new one counts as bigger even if it starts above, which fits those reads and is inferred.
export function newBlockSlot(blocks, w, h, place = [1, 2]) {
  const key = (a) => a[0] * 100 + a[1];
  const size = (b) => { const a = b.layout.desktop.area; return [a[3] - a[1], a[2] - a[0]]; };
  const here = (b) => key(b.layout.desktop.area) === key(place);
  const fits = (b, W, H) => { const [x, y] = size(b); return x <= W && y <= H && (x < W || y < H); };
  const same = blocks.flatMap((b, k) => { const [x, y] = size(b); return here(b) && x === w && y === h ? [k] : []; });
  if (same.length) {
    let k = same.at(-1) + 1;
    while (k < blocks.length && here(blocks[k]) && fits(blocks[k], w, h)) k++;
    return k;
  }
  const holds = (a) => a[1] === place[1] && a[0] <= place[0] && a[2] >= place[0] + h && a[3] >= place[1] + w;
  const bigger = blocks.flatMap((b, k) => { const [x, y] = size(b); return holds(b.layout.desktop.area) ? [[x * y, k]] : []; });
  if (bigger.length) return bigger.reduce((best, c) => (c[0] < best[0] ? c : best))[1] + 1;
  const inside = blocks.findIndex((b) => here(b) && fits(b, w, h));
  if (inside >= 0) return inside;
  return blocks.reduce((last, b, k) => (key(b.layout.desktop.area) <= key(place) ? k + 1 : last), 0);
}

// A new block on a phone stopped by overlap from a phone resize, with the overlap still there: it goes before the first
// smaller block it contains, and otherwise last, below every block, moving none (CAP-A2ROUND1 b1, b4; CAP-A2ROUND2 f1).
// The Line one row down inside the new Button counts too (CAP-A2STOPMOVE5 u3, both runs).
// A phone stopped by a hand move, overlap or not, or whose overlap was deleted, keeps the size rule (CAP-A2ROUND1 a2; CAP-A2ROUND2 f2, f4, m1, m2).
export function stoppedSlot(blocks, w, h, place = [1, 2]) {
  const [row, col] = place;
  const k = blocks.findIndex((b) => {
    const [top, left, bottom, right] = b.layout.desktop.area;
    return top >= row && left >= col && bottom <= row + h && right <= col + w && (bottom - top < h || right - left < w);
  });
  return k >= 0 ? k : blocks.length;
}

// How a section built here sets its phone order again (CAP-DESKMOVE*, CAP-NEWORDER*, CAP-CYCLE*,
// CAP-TURNTEST*). Inferred from those reads. A smaller block with at least 80% of its area inside a
// bigger one (read between 75 and 83%) belongs to the first of the smallest such blocks, and comes
// right after it with the others it holds. Blocks taken in that order, top first, then left first,
// each go after the last block they share columns with, and past blocks to their left that they
// share none with. If the old stack starts at phone row 1 with a block one row high, the order turns
// so that block lands last: it goes last, then first on the next edit, whichever block was edited.
const stackOf = (blocks) => [...blocks].sort((p, q) => p.layout.mobile.area[0] - q.layout.mobile.area[0] || p.layout.mobile.area[1] - q.layout.mobile.area[1]);
const startsOneRow = (b) => b.layout.mobile.area[0] === 1 && b.layout.mobile.area[2] === 2;
const shareColumns = (A, B) => A[3] > B[1] && B[3] > A[1];
const boxArea = (A) => (A[3] - A[1]) * (A[2] - A[0]);
const inside = (a, b, box) => {
  const A = box(a), B = box(b);
  const w = Math.min(A[3], B[3]) - Math.max(A[1], B[1]), h = Math.min(A[2], B[2]) - Math.max(A[0], B[0]);
  return w > 0 && h > 0 && boxArea(A) < boxArea(B) && w * h >= 0.8 * boxArea(A);
};
// areas: the desktop areas to order by, by block id (followDesktopEdit's from); the blocks' own otherwise.
function desktopOrder(stack, areas = null, moved = null) {
  const box = (b) => areas?.get(b.id) ?? b.layout.desktop.area;
  // On a stopped phone the moved block joins its row last. The column pass below
  // can take it past a disjoint neighbour, but not one it partially covers (u5).
  const column = (b) => b === moved ? Infinity : box(b)[1];
  const sorted = [...stack].sort((p, q) => box(p)[0] - box(q)[0] || column(p) - column(q));
  // The first of the smallest blocks this one sits inside.
  const host = (b) => sorted.filter((o) => inside(b, o, box)).reduce((best, o) => (!best || boxArea(box(o)) < boxArea(box(best)) ? o : best), null);
  const tops = [];
  const place = (b) => {
    tops.push(b);
    sorted.filter((x) => host(x) === b).forEach(place);
  };
  sorted.filter((b) => !host(b)).forEach(place);
  const out = [];
  for (const b of tops) {
    let at = out.reduce((far, o, k) => (shareColumns(box(o), box(b)) ? k + 1 : far), 0);
    while (at < out.length && box(out[at])[1] < box(b)[1] && !shareColumns(box(out[at]), box(b))) at++;
    out.splice(at, 0, b);
  }
  return out;
}

// CAP-A2STOPMOVE5: one desktop move on a phone stopped by a resize overlap.
// Lift the block out, then put it after both its desktop predecessor and all overlapping
// phone rows. Desktop row ties take the moved block last before containment and column placement.
export function stoppedMove(s, same) {
  const edits = same.filter(([b, o]) => b.layout.desktop.area.join() !== o.layout.desktop.area.join());
  if (edits.length !== 1) return false;
  const [[moved, old]] = edits, a = moved.layout.desktop.area, was = old.layout.desktop.area;
  if (a[2] - a[0] !== was[2] - was[0] || a[3] - a[1] !== was[3] - was[1]) return false;

  const rest = stackOf(s.blocks.filter((b) => b !== moved));
  // The overlapping blocks themselves stay put (CAP-DESKMOVE5 t3, CAP-A2EDITS2 o1/o2, CAP-A2ROUND1 b2).
  if (rest.some((b) => overlaps(b.layout.mobile.area, moved.layout.mobile.area))) return false;
  const [top, left, bottom, right] = moved.layout.mobile.area, h = bottom - top;
  const shift = (b, dy) => {
    const p = b.layout.mobile.area;
    b.layout.mobile.area = [p[0] + dy, p[1], p[2] + dy, p[3]];
  };
  for (const b of rest) if (b.layout.mobile.area[0] >= bottom) shift(b, -h);
  const order = desktopOrder([...rest, moved], null, moved), prev = order[order.indexOf(moved) - 1];
  const last = rest.findLastIndex((b) => {
    const p = b.layout.mobile.area;
    return b === prev || rest.some((o) => o !== b && o.layout.mobile.area[0] < p[2] && p[0] < o.layout.mobile.area[2]);
  });
  const row = Math.max(1, ...rest.slice(0, last + 1).map((b) => b.layout.mobile.area[2]));
  moved.layout.mobile.area = [row, left, row + h, right];
  for (const b of rest.slice(last + 1)) shift(b, h);
  s.rows.mobile = Math.max(s.rows.mobile, ...s.blocks.map((b) => b.layout.mobile.area[2] - 1));
  return true;
}

const turned = (order, first) => {
  if (!first || !startsOneRow(first)) return order;
  const k = order.indexOf(first);
  return [...order.slice(k + 1), ...order.slice(0, k + 1)];
};
// Each block keeps its height and the gap above it. A new block has no gap.
function layStack(s, old, order) {
  const gap = new Map();
  let end = 1, row = 1, changed = false;
  for (const b of old) { gap.set(b, b.layout.mobile.area[0] - end); end = b.layout.mobile.area[2]; }
  for (const b of order) {
    const a = b.layout.mobile.area, at = row + (gap.get(b) ?? 0), h = a[2] - a[0];
    if (a[0] !== at) changed = true;
    b.layout.mobile.area = [at, a[1], at + h, a[3]];
    row = at + h;
  }
  s.rows.mobile = Math.max(s.rows.mobile, row - 1);
  return changed;
}

// Any desktop move or resize, of one block or a group. Returns true if a block moved on the phone.
// from: blocks whose desktop areas set the order in place of the ones now (a Scrolling block's step, editor.js setScrolling).
export function followDesktopEdit(s, from = null) {
  const old = stackOf(s.blocks);
  return layStack(s, old, turned(desktopOrder(old, from && new Map(from.map((b) => [b.id, b.layout.desktop.area]))), old[0]));
}

// A new block in such a section; it isn't in s.blocks yet. It comes last in the old stack, so it
// goes behind blocks at its own place with no holder, then the same rule runs.
export function followNewBlock(s, block) {
  const old = stackOf(s.blocks);
  return layStack(s, old, turned(desktopOrder([...old, block]), old[0]));
}

// A block taken away: each block below it moves up by the rows the gone block held above that block's top which no
// other block covers, so no higher than where the gone one started, and the gaps above the rest stay. With no
// overlap that is its height. A tall block over it keeps those rows (CAP-A2ROUND2 f2 and f3).
// Rows are counted once per gone block, not once per block below it: a block below starts under every row it
// counts, so it never covers one of them itself, and the rows no block covers are the same for each.
export function closeUp(s, gone) {
  for (const g of [...gone].sort((p, q) => q[0] - p[0])) {
    const was = s.blocks.map((b) => b.layout.mobile.area), free = freeRows(was, g);
    s.blocks.forEach((b, k) => {
      const a = was[k];
      if (a[0] <= g[0]) return;
      const up = free(Math.min(g[2], a[0]));
      b.layout.mobile.area = [a[0] - up, a[1], a[2] - up, a[3]];
    });
  }
}

// free(end): how many rows from g's top up to end no area in `was` covers. Whole rows (the grid's) are counted from the
// covered runs, merged in order, so time and memory follow the blocks, not how far down the rows go; any other row
// number walks the rows as before.
function freeRows(was, g) {
  const whole = (v) => Number.isSafeInteger(v);
  if (!whole(g[0]) || !whole(g[2]) || !was.every((o) => whole(o[0]) && whole(o[2]))) {
    return (end) => {
      let up = 0;
      for (let row = g[0]; row < end; row++) if (!was.some((o) => o[0] <= row && row < o[2])) up++;
      return up;
    };
  }
  let low = g[0];
  for (const o of was) if (o[0] > low) low = o[0];
  const top = Math.min(g[2], low), cut = [];
  for (const o of was) {
    const lo = Math.max(o[0], g[0]), hi = Math.min(o[2], top);
    if (lo < hi) cut.push([lo, hi]);
  }
  cut.sort((p, q) => p[0] - q[0]);
  // Covered runs from[i] to to[i], and the rows the runs before run i cover.
  const from = [], to = [], before = [];
  let covered = 0;
  for (const [lo, hi] of cut) {
    const k = to.length - 1;
    if (k >= 0 && lo <= to[k]) { if (hi > to[k]) { covered += hi - to[k]; to[k] = hi; } } else { from.push(lo); to.push(hi); before.push(covered); covered += hi - lo; }
  }
  return (end) => {
    end = Math.min(end, top);
    if (!(end > g[0])) return 0;
    let a = 0, b = from.length;
    while (a < b) { const m = (a + b) >> 1; if (from[m] < end) a = m + 1; else b = m; }
    return end - g[0] - (a === 0 ? 0 : before[a - 1] + (Math.min(to[a - 1], end) - from[a - 1]));
  };
}

// Blocks that overlap on the phone: from then on it no longer follows the desktop (CAP-A2EDITS2 o, CAP-A2ROUND1 b).
export function phoneOverlaps(s) {
  const all = s.blocks;
  return all.some((b, k) => all.slice(k + 1).some((o) => overlaps(b.layout.mobile.area, o.layout.mobile.area)));
}

// Restack from Desktop (ours, not read on the oracle): a phone moved by hand lays out again from the desktop. Every block
// shown on the phone goes full width (columns 2 to 10, render.js COLS.mobile 8) in the order followDesktopEdit takes, each
// keeping its phone height, one under the other with no gaps; the phone rows become what that stack needs and the section
// follows desktop edits again. Blocks hidden on the phone keep their place.
export function restackFromDesktop(s) {
  const old = stackOf(s.blocks.filter((b) => !b.layout.mobile.hidden));
  let row = 1;
  for (const b of turned(desktopOrder(old), old[0])) {
    const a = b.layout.mobile.area, h = a[2] - a[0];
    b.layout.mobile.area = [row, 2, row + h, 10];
    row += h;
  }
  s.rows.mobile = Math.max(1, row - 1);
  s.phoneFollows = true;
  delete s.phoneEdited;
  delete s.phoneStop;
}
