// Alt (Option) held with a block or group selected: red measure lines from the selection to the block under the pointer,
// between their nearest edges, with the gap in columns or rows and pixels. Over empty space in the same section: to the
// section's edges, and to the canvas's middle line in pixels. The lines go when Alt is let go, a press starts a drag or
// the pointer leaves the section. A drag with Alt held is a plain move (T0024). The shown view's grid is the one measured.
// Ours, not read on the oracle.

// a, b: areas [rowStart, colStart, rowEnd, colEnd] on grid lines. The columns and rows empty between them: { n, from, to }
// with the lines on either side, or null where the two overlap on that axis.
export function gaps(a, b) {
  const span = (a0, a1, b0, b1) => (b0 >= a1 ? { n: b0 - a1, from: a1, to: b0 } : a0 >= b1 ? { n: a0 - b1, from: b1, to: a0 } : null);
  return { col: span(a[1], a[3], b[1], b[3]), row: span(a[0], a[2], b[0], b[2]) };
}

export const gapWords = (n, axis) => (axis === 'col' ? `${n} col` : `${n} ${n === 1 ? 'row' : 'rows'}`);

const union = (list) => list.reduce((u, a) => [Math.min(u[0], a[0]), Math.min(u[1], a[1]), Math.max(u[2], a[2]), Math.max(u[3], a[3])]);
const mid = (a0, a1, b0, b1) => (Math.max(a0, b0) < Math.min(a1, b1) ? (Math.max(a0, b0) + Math.min(a1, b1)) / 2 : (a0 + a1) / 2);

// ed: sel() the selection { sid, bid, more }, busy() true while a gesture, a text edit or Preview is on, area(sid, id)
// the block's area in the shown view, fe(sid) the section's grid element, also: the editor's own window, whose keys count too.
export function bindMeasureGaps(doc, ed) {
  const win = doc.defaultView;
  let at = null; // the last pointer move in the canvas
  const clear = () => { for (const el of doc.querySelectorAll('.fe-measure')) el.remove(); };

  function draw() {
    clear();
    const s = ed.sel();
    if (!at || !s || ed.busy()) return;
    const secEl = at.target.closest?.(`section[data-section-id]`);
    if (!secEl || secEl.dataset.sectionId !== s.sid) return;
    const fe = ed.fe(s.sid);
    if (!fe) return;
    const ids = [s.bid, ...(s.more || [])];
    const own = ids.map((id) => [ed.area(s.sid, id), fe.querySelector(`:scope > .fe-block[data-block-id="${id}"]`)]);
    if (own.some(([a, el]) => !a || !el)) return; // a stack's child: its place is the stack's
    const a = union(own.map(([x]) => x));
    const rq = own.map(([, el]) => el.getBoundingClientRect());
    const A = { l: Math.min(...rq.map((q) => q.left)), t: Math.min(...rq.map((q) => q.top)), r: Math.max(...rq.map((q) => q.right)), b: Math.max(...rq.map((q) => q.bottom)) };
    const box = fe.getBoundingClientRect(), ox = box.left + fe.clientLeft, oy = box.top + fe.clientTop;
    const mark = (x1, y1, x2, y2, text, gap) => {
      const line = doc.createElement('div');
      line.className = `fe-measure ${y1 === y2 ? 'is-h' : 'is-v'}`;
      line.style.cssText = `left:${Math.min(x1, x2) - ox}px;top:${Math.min(y1, y2) - oy}px;width:${Math.abs(x2 - x1)}px;height:${Math.abs(y2 - y1)}px`;
      const label = doc.createElement('span');
      label.className = 'fe-measure-label';
      if (gap) label.dataset.gap = gap;
      label.textContent = text;
      line.append(label);
      fe.append(line);
    };
    const measure = (b, B) => {
      const g = gaps(a, b);
      if (g.col?.n > 0) {
        const [x1, x2] = A.r <= B.l ? [A.r, B.l] : [B.r, A.l], w = gapWords(g.col.n, 'col');
        mark(x1, mid(A.t, A.b, B.t, B.b), x2, mid(A.t, A.b, B.t, B.b), `${w} · ${Math.round(x2 - x1)} px`, w);
      }
      if (g.row?.n > 0) {
        const [y1, y2] = A.b <= B.t ? [A.b, B.t] : [B.b, A.t], w = gapWords(g.row.n, 'row');
        mark(mid(A.l, A.r, B.l, B.r), y1, mid(A.l, A.r, B.l, B.r), y2, `${w} · ${Math.round(y2 - y1)} px`, w);
      }
    };
    const other = at.target.closest?.('.fluid-engine.is-editing > .fe-block');
    if (other) {
      const id = other.dataset.blockId, b = ed.area(s.sid, id);
      if (other.parentElement !== fe || ids.includes(id) || !b) return;
      const q = other.getBoundingClientRect();
      return measure(b, { l: q.left, t: q.top, r: q.right, b: q.bottom });
    }
    // Empty space: the section's grid edges, as zero-wide areas on its first and last lines.
    const cs = win.getComputedStyle(fe), cols = cs.gridTemplateColumns.split(' ').length, rows = cs.gridTemplateRows.split(' ').length;
    const L = box.left + fe.clientLeft + parseFloat(cs.paddingLeft), R = box.right - fe.clientLeft - parseFloat(cs.paddingRight);
    const T = box.top + fe.clientTop + parseFloat(cs.paddingTop), Bt = box.bottom - fe.clientTop - parseFloat(cs.paddingBottom);
    measure([a[0], 1, a[2], 1], { l: L, t: A.t, r: L, b: A.b });
    measure([a[0], cols + 1, a[2], cols + 1], { l: R, t: A.t, r: R, b: A.b });
    measure([1, a[1], 1, a[3]], { l: A.l, t: T, r: A.r, b: T });
    measure([rows + 1, a[1], rows + 1, a[3]], { l: A.l, t: Bt, r: A.r, b: Bt });
    // The canvas's middle line, and the selection's nearest side to it when the selection is all on one side.
    const cx = box.left + box.width / 2;
    const line = doc.createElement('div');
    line.className = 'fe-measure is-middle';
    line.style.cssText = `left:${cx - ox}px;top:0;height:100%`;
    fe.append(line);
    const y = (A.t + A.b) / 2;
    if (A.r <= cx - 1) mark(A.r, y, cx, y, `${Math.round(cx - A.r)} px`);
    else if (A.l >= cx + 1) mark(cx, y, A.l, y, `${Math.round(A.l - cx)} px`);
  }

  doc.addEventListener('pointermove', (e) => { at = { target: e.target }; if (e.altKey) draw(); else clear(); });
  doc.documentElement.addEventListener('pointerleave', () => { at = null; clear(); });
  doc.addEventListener('pointerdown', clear, true);
  for (const w of [win, ed.also].filter(Boolean)) {
    w.addEventListener('keydown', (e) => { if (e.key === 'Alt') draw(); }, true);
    w.addEventListener('keyup', (e) => { if (e.key === 'Alt') clear(); }, true);
    w.addEventListener('blur', clear);
  }
}
