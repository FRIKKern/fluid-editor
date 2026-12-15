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
  const stationary = areas.filter((q) => q[0] <= end).sort((a, b) => a[0] - b[0]);
  const atFloor = stationary.filter((q) => q[0] === floor);
  // A block at the floor only costs space if another would stack on it
  // (CAP-TEXTPUSH6 v2). An image there alone costs none (TEXTPUSH7 w14).
  let available = fall;
  for (const q of moving) {
    if (q[0] - fall > floor) continue;
    for (const p of atFloor) {
      if (shares(p, q) && p[2] <= q[0]) available = Math.min(available, Math.max(0, fall - (p[2] - floor)));
    }
  }

  // Side blocks follow the smallest rise in the Text's columns (TEXTPUSH7
  // w1 and w3). Stacking adds a nonnegative gap to a predecessor's rise,
  // so it cannot lower the minimum of these independent limits.
  let side = available;
  for (const q of moving) {
    if (!shares(text, q)) continue;
    side = Math.min(side, q[0] - floor);
    for (const p of atFloor) if (p[2] <= q[0] && shares(p, q)) side = Math.min(side, q[0] - p[2]);
  }

  // Place both stacks in row order: a spanning block can rest on either.
  const rises = new Map();
  for (const q of moving) {
    let rise = Math.min(shares(text, q) ? available : side, q[0] - floor);
    for (const [p, up] of rises) {
      if (p[2] > q[0] || !shares(p, q)) continue;
      // Only the gap within the released rows can close. Keep any gap below
      // the old end, and never turn a pre-existing overlap into a stack.
      const gap = Math.max(0, Math.min(q[0], text[2]) - p[2]);
      rise = Math.min(rise, up + gap);
    }
    // A block may clear a stationary neighbour entirely (TEXTPUSH7 w5),
    // but cannot land on it. Check lower neighbours after each adjustment.
    for (const p of stationary) {
      if (p[2] <= q[0] && shares(p, q) && q[2] - rise > p[0]) rise = Math.min(rise, q[0] - p[2]);
    }
    rises.set(q, rise);
  }
  for (const [q, rise] of rises) { q[0] -= rise; q[2] -= rise; }
}
