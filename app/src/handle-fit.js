// A double-click on a lone selected block's resize handle fits it, no drag (ours, not read on the oracle). An Image: the
// top, bottom and corner handles set its rows so it has its picture's shape at its width; the left and right handles set
// its columns for its height, inside the canvas. A Text: any handle sets the rows its words need, as typing grows it.
// Other kinds keep their size. One undo step, none when it already fits; the double-click opens no panel and no text.

// Rows whose drawn height (n pitches less one gap) is nearest the picture's height at widthPx; 0 with nothing to go by.
export function fitRows(widthPx, natW, natH, rowPitch, gap) {
  if (!(widthPx > 0 && natW > 0 && natH > 0 && rowPitch > 0)) return 0;
  return Math.max(1, Math.round((widthPx * natH / natW + gap) / rowPitch));
}

// The area fitted from handle dir. m: the grid (editor measure); nat: [w, h] of the picture, for an Image; need: the rows a
// Text's words take; last: the canvas's last column line. A top handle moves the start row, the others the end row; a left
// handle the start column, a right one the end column.
export function fitArea(kind, dir, [r0, c0, r1, c1], m, { nat, need, last }) {
  const rowsTo = (n) => (n < 1 ? [r0, c0, r1, c1] : dir.includes('n') ? [Math.max(1, r1 - n), c0, r1, c1] : [r0, c0, r0 + n, c1]);
  if (kind === 'text') return rowsTo(need || 0);
  if (kind !== 'image' || !nat?.[0] || !nat?.[1]) return [r0, c0, r1, c1];
  if (/^[ew]$/.test(dir)) {
    const want = ((r1 - r0) * m.pitch - m.rg) * nat[0] / nat[1], span = (a, b) => m.colEnd[b - 2] - m.colStart[a - 1];
    let best = dir === 'e' ? c1 : c0;
    if (dir === 'e') for (let k = c0 + 1; k <= last; k++) { if (Math.abs(span(c0, k) - want) < Math.abs(span(c0, best) - want)) best = k; }
    else for (let k = c1 - 1; k >= 1; k--) { if (Math.abs(span(k, c1) - want) < Math.abs(span(best, c1) - want)) best = k; }
    return dir === 'e' ? [r0, c0, r1, best] : [r0, best, r1, c1];
  }
  return rowsTo(fitRows(m.colEnd[c1 - 2] - m.colStart[c0 - 1], nat[0], nat[1], m.pitch, m.rg));
}

// Listens in the capture phase, before the editor's own double-click. lone(): the lone selected block as { sid, bid }, or
// null (a group, a stack's child, Preview). fit(sid, bid, dir) makes the step. A Text's corner and any handle on a phone let
// the block go on the first click (editor.js onUp), so the second lands on the block: the handle pressed just before counts.
export function bindHandleFit(doc, { lone, fit }) {
  let held = null;
  doc.addEventListener('pointerdown', (e) => {
    const h = e.button === 0 && e.target.closest?.('.fe-handle'), at = h && lone();
    if (at) held = { ...at, dir: h.dataset.dir, x: e.clientX, y: e.clientY, t: e.timeStamp };
  }, true);
  doc.addEventListener('dblclick', (e) => {
    const h = e.target.closest?.('.fe-handle'), at = h ? lone() : null;
    const near = held && e.timeStamp - held.t < 800 && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 10;
    const got = at ? { ...at, dir: h.dataset.dir } : near ? held : null;
    held = null;
    if (!got) return;
    e.preventDefault();
    e.stopPropagation();
    fit(got.sid, got.bid, got.dir);
  }, true);
}
