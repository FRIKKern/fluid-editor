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

// The gaps on one axis ('cols' or 'rows') to mark for target t among the other blocks' areas, in cells.
export function equalGaps(target, others, axis) {
  const own = sideGaps(target, others, axis), size = (g) => g.to - g.from, out = [];
  const add = (g) => { if (!out.some((x) => x.from === g.from && x.to === g.to && x.lo === g.lo)) out.push({ ...g, axis, size: size(g) }); };
  if (own.length === 2 && size(own[0]) === size(own[1])) own.forEach(add);
  // A gap between two other blocks, each with its nearest neighbour after it.
  const pairs = others.flatMap((o, k) => sideGaps(o, others.filter((_, j) => j !== k), axis).filter((g) => g.from === o[AX[axis][1]]));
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
