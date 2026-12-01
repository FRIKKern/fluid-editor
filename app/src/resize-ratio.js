// Shift held on a corner handle keeps a lone block's shape (ours, not read on the oracle): the columns come from the
// pointer as on any pull, and the rows are the nearest whose drawn height keeps the width-to-height ratio the block
// had at the press. A side handle, or a pull with Shift let go, is a free pull.

// A corner pull with Shift held keeps the shape.
export const keepsShape = (e, dir) => !!e.shiftKey && /^(se|sw|ne|nw)$/.test(dir);

// The block's ratio from its drawn box at the press.
export const ratioOf = (rect) => (rect.height > 0 ? rect.width / rect.height : 0);

// The area with its rows set from its columns: n rows draw n pitches less one gap. A north corner moves the start row,
// stopping at the grid's top; the others move the end row. Rows the content needs are added after, as on any pull.
export function shapeRows(m, ratio, [r0, c0, r1, c1], dir) {
  if (!ratio) return [r0, c0, r1, c1];
  const width = m.colEnd[c1 - 2] - m.colStart[c0 - 1];
  const rows = Math.max(1, Math.round((width / ratio + m.rg) / m.pitch));
  return dir.includes('n') ? [Math.max(1, r1 - rows), c0, r1, c1] : [r0, c0, r0 + rows, c1];
}
