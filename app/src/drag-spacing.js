// Ours, not read on the oracle: while a block or a group is held in a move or a resize, a gap from the target to a
// neighbour that equals the gap on its other side, or a gap between two other blocks, is marked with a short pink bar
// reading its size ('2 col', '3 row'). Both equal gaps are marked. Marks only: the grid stays the only snap, nothing stored.
// Areas are [r0, c0, r1, c1] in grid lines, end lines exclusive; a group is measured by its box.

// The axis's start and end index in an area, and the cross axis's.
const AX = { cols: [1, 3, 0, 2], rows: [0, 2, 1, 3] };

// Gaps of at least one cell from a to its nearest neighbours before and after it on the axis, among blocks that share
// some of its cross span. Each gap is { from, to, lo, hi }: from and to on the axis, lo and hi the shared cross span.
function sideGaps(a, others, axis) {
  const [s, e, cs, ce] = AX[axis];
  let before = null, after = null;
  for (const o of others) {
    const lo = Math.max(a[cs], o[cs]), hi = Math.min(a[ce], o[ce]);
    if (lo >= hi) continue;
    if (o[e] <= a[s] && (!before || o[e] > before.from)) before = { from: o[e], to: a[s], lo, hi };
    if (o[s] >= a[e] && (!after || o[s] < after.to)) after = { from: a[e], to: o[s], lo, hi };
  }
  return [before, after].filter((g) => g && g.to - g.from >= 1);
}

// The pairs list above read every other block for each block, in time the square of the section's blocks, on each move
// of a drag. For a plain list of plain areas (own finite numbers, start before end on both axes) only a block's gap after
// it can pass, so one sweep from the far end finds each block's nearest neighbour after it among those sharing some of its
// cross span: the smallest start, the earliest such block on a tie, as sideGaps kept it. The cross spans are numbered by
// their sorted ends, never by their size, and a tree over those numbers keeps the best block seen on each stretch. Each
// gap is built from the same values in the same order as before. Anything else (holes, getters, a changed Array, NaN, an
// odd axis) gives null and is read the old way.
const ARRAY_ITER = Array.prototype[Symbol.iterator];
const ARRAY_NEXT = Object.getPrototypeOf([][Symbol.iterator]()).next;
const { filter: ARRAY_FILTER, flatMap: ARRAY_FLAT_MAP } = Array.prototype;
const plainArea = (o) => {
  if (!Array.isArray(o) || Object.getPrototypeOf(o) !== Array.prototype) return false;
  for (let i = 0; i < 4; i++) {
    const d = Object.getOwnPropertyDescriptor(o, i);
    if (!d || !('value' in d) || typeof d.value !== 'number' || !Number.isFinite(d.value)) return false;
  }
  return o[0] < o[2] && o[1] < o[3];
};
function afterGaps(others, axis) {
  if (axis !== 'cols' && axis !== 'rows') return null;
  if (!Array.isArray(others) || Object.getPrototypeOf(others) !== Array.prototype || Object.hasOwn(others, 'constructor')) return null;
  if (Array.prototype.constructor !== Array || Array[Symbol.species] !== Array || ARRAY_ITER !== Array.prototype[Symbol.iterator]
    || Object.getPrototypeOf([][Symbol.iterator]()).next !== ARRAY_NEXT
    || Array.prototype.filter !== ARRAY_FILTER || Array.prototype.flatMap !== ARRAY_FLAT_MAP) return null;
  const n = others.length, list = new Array(n);
  for (let k = 0; k < n; k++) {
    const d = Object.getOwnPropertyDescriptor(others, k);
    if (!d || !('value' in d) || !plainArea(d.value)) return null;
    list[k] = d.value;
  }
  const [s, e, cs, ce] = AX[axis];
  // The cross ends, sorted and each once (0 and -0 as one); a span covers the stretches from its start's place to its end's.
  const ends = [];
  for (const o of list) ends.push(o[cs], o[ce]);
  ends.sort((a, b) => a - b);
  const place = new Map();
  for (const v of ends) if (!place.has(v)) place.set(v, place.size);
  const m = Math.max(1, place.size - 1);
  // best[node]: the best block put on the whole stretch of node; under[node]: the best put anywhere inside it. -1: none.
  let size = 1;
  while (size < m) size *= 2;
  const best = new Int32Array(2 * size).fill(-1), under = new Int32Array(2 * size).fill(-1);
  const better = (a, b) => (b < 0 || (a >= 0 && (list[a][s] < list[b][s] || (list[a][s] === list[b][s] && a < b))) ? a : b);
  const put = (j, lo, hi, node = 1, nl = 0, nr = size) => {
    if (hi <= nl || nr <= lo) return;
    if (lo <= nl && nr <= hi) { best[node] = better(j, best[node]); under[node] = better(j, under[node]); return; }
    const mid = (nl + nr) >> 1;
    put(j, lo, hi, 2 * node, nl, mid);
    put(j, lo, hi, 2 * node + 1, mid, nr);
    under[node] = better(under[node], better(under[2 * node], under[2 * node + 1]));
  };
  const get = (lo, hi, node = 1, nl = 0, nr = size) => {
    if (hi <= nl || nr <= lo) return -1;
    if (lo <= nl && nr <= hi) return under[node];
    const mid = (nl + nr) >> 1;
    return better(best[node], better(get(lo, hi, 2 * node, nl, mid), get(lo, hi, 2 * node + 1, mid, nr)));
  };
  // Blocks by start, last first, go in while their start is at or past the end of the block asked about, latest end first.
  const byStart = list.map((_, k) => k).sort((a, b) => list[b][s] - list[a][s]);
  const byEnd = list.map((_, k) => k).sort((a, b) => list[b][e] - list[a][e]);
  const near = new Int32Array(n).fill(-1);
  let at = 0;
  for (const k of byEnd) {
    for (; at < n && list[byStart[at]][s] >= list[k][e]; at++) { const j = byStart[at]; put(j, place.get(list[j][cs]), place.get(list[j][ce])); }
    near[k] = get(place.get(list[k][cs]), place.get(list[k][ce]));
  }
  const out = [];
  for (let k = 0; k < n; k++) {
    if (near[k] < 0) continue;
    const a = list[k], o = list[near[k]], lo = Math.max(a[cs], o[cs]), hi = Math.min(a[ce], o[ce]), g = { from: a[e], to: o[s], lo, hi };
    if (g.to - g.from >= 1) out.push(g);
  }
  return out;
}

// The gaps on one axis ('cols' or 'rows') to mark for target t among the other blocks' areas, in cells.
export function equalGaps(target, others, axis) {
  const own = sideGaps(target, others, axis), size = (g) => g.to - g.from, out = [];
  const add = (g) => { if (!out.some((x) => x.from === g.from && x.to === g.to && x.lo === g.lo)) out.push({ ...g, axis, size: size(g) }); };
  if (own.length === 2 && size(own[0]) === size(own[1])) own.forEach(add);
  // A gap between two other blocks, each with its nearest neighbour after it.
  const pairs = afterGaps(others, axis) ?? others.flatMap((o, k) => sideGaps(o, others.filter((_, j) => j !== k), axis).filter((g) => g.from === o[AX[axis][1]]));
  for (const g of own) {
    const match = pairs.find((p) => size(p) === size(g));
    if (match) { add(g); add(match); }
  }
  return out;
}

// Draws the marks for target t in the grid fe, replacing any before.
export function showSpacing(fe, t, others) {
  clearSpacing(fe);
  if (!fe) return;
  const doc = fe.ownerDocument;
  for (const g of [...equalGaps(t, others, 'cols'), ...equalGaps(t, others, 'rows')]) {
    const el = doc.createElement('div'), cols = g.axis === 'cols';
    el.className = 'fe-spacing-mark';
    el.dataset.axis = g.axis;
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'pointer-events:none;z-index:200001;display:flex;align-items:center;justify-content:center;position:relative;'
      + `flex-direction:${cols ? 'column' : 'row'};gap:2px;`;
    el.style.gridArea = cols ? `${g.lo} / ${g.from} / ${g.hi} / ${g.to}` : `${g.from} / ${g.lo} / ${g.to} / ${g.hi}`;
    const bar = doc.createElement('i');
    bar.style.cssText = `display:block;background:#ff3d8b;border-radius:1px;${cols ? 'width:100%;height:2px;' : 'height:100%;width:2px;'}`;
    const label = doc.createElement('span');
    label.className = 'fe-spacing-label';
    label.textContent = `${g.size} ${cols ? 'col' : 'row'}`;
    label.style.cssText = 'white-space:nowrap;padding:0 4px;border-radius:3px;background:#ff3d8b;color:#fff;'
      + 'font:500 10px/14px -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;';
    el.append(bar, label);
    fe.append(el);
  }
}

// The let-go, Escape or a cancelled pointer: no mark is left.
export function clearSpacing(fe) {
  for (const el of fe?.querySelectorAll(':scope > .fe-spacing-mark') || []) el.remove();
}
