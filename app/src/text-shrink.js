// Grid ends are exclusive. A fall can move a neighbour onto the Text's last row,
// but never above the row following its top (CAP-R2SHAREDSHRINK s3, s5).
const shares = (a, b) => a[1] < b[3] && b[1] < a[3];

// A block in the newly covered columns reaching into the remaining Text keeps
// the widened Text at its old height (CAP-R2SHAREDSHRINK s6, both runs).
export function holdsTextOpen(before, after, fall, areas) {
  return areas.some((q) => !shares(before, q) && shares(after, q) && q[0] < after[2] - fall && q[2] > after[0]);
}

// CAP-R2SHAREDSHRINK2-PREDICTED: use the columns from before the edit, even
// when the fall waits for deselection. Compute all rises on the original grid.
export function liftWithText(text, fall, areas) {
  const end = text[2] - fall, floor = text[0] + 1;
  const moving = areas.filter((q) => q[0] > end).sort((a, b) => a[0] - b[0]);
  const fixed = areas.filter((q) => q[0] === floor);
  // A fixed block only costs space if another block would stack on it at the
  // floor (CAP-TEXTPUSH6 v2). An image there alone costs none (TEXTPUSH7 w14).
  let available = fall;
  for (const q of moving) {
    if (q[0] - fall > floor) continue;
    for (const p of fixed) {
      if (shares(p, q) && p[2] <= q[0]) available = Math.min(available, Math.max(0, fall - (p[2] - floor)));
    }
  }

  const rises = new Map();
  function place(q, limit) {
    let rise = Math.min(limit, q[0] - floor);
    for (const p of fixed) if (p[2] <= q[0] && shares(p, q)) rise = Math.min(rise, q[0] - p[2]);
    for (const [p, up] of rises) {
      if (p[2] > q[0] || !shares(p, q)) continue;
      // Only the gap within the released rows can close. Keep any gap below
      // the old end, and never turn a pre-existing overlap into a stack.
      const gap = Math.max(0, Math.min(q[0], text[2]) - p[2]);
      rise = Math.min(rise, up + gap);
    }
    rises.set(q, rise);
    return rise;
  }

  // In the Text's columns each stack closes independently. Blocks to the
  // side follow the smallest rise in those columns (TEXTPUSH7 w1 and w3).
  let side = available;
  for (const q of moving) if (shares(text, q)) side = Math.min(side, place(q, available));
  for (const q of moving) if (!shares(text, q)) place(q, side);
  for (const [q, rise] of rises) { q[0] -= rise; q[2] -= rise; }
}
