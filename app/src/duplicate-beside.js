// Cmd+Shift+D (Ctrl+Shift+D off a Mac): the selection's copy goes right of it at the same rows, one empty column apart,
// at the next place along the row no block overlaps; with no room there, below it, one empty row apart, at the first
// free place from the left. Pressed again on the copy it fills the row, a card at a time. Ours, not read on the oracle.

export const isBesideKey = (e) => (e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.key.toLowerCase() === 'd';

// The desktop area holding all of areas.
export const boxOf = (areas) => [0, 1, 2, 3].map((i) => (i < 2 ? Math.min : Math.max)(...areas.map((a) => a[i])));

const clear = (areas, r, c, h, w) => !areas.some(([r0, c0, r1, c1]) => r < r1 && r0 < r + h && c < c1 && c0 < c + w);

// The area, the size of area, the copy takes among blocks; lastLine is the grid's last column line (render.js LAST_LINE).
export function besideArea(area, blocks, lastLine) {
  const [r0, c0, r1, c1] = area, h = r1 - r0, w = c1 - c0, end = lastLine - 1;
  const areas = blocks.map((b) => b.layout.desktop.area);
  for (let c = c1 + 1; c + w <= end; c++) if (clear(areas, r0, c, h, w)) return [r0, c, r1, c + w];
  const bottom = Math.max(r1, ...areas.map((a) => a[2]));
  for (let r = r1 + 1; r <= bottom; r++) {
    for (let c = 2; c + w <= end; c++) if (clear(areas, r, c, h, w)) return [r, c, r + h, c + w];
  }
  const r = Math.max(r1 + 1, bottom); // below every block: nothing is there, in the same columns if it is wider than the grid
  return w <= end - 2 ? [r, 2, r + h, 2 + w] : [r, c0, r + h, c1];
}
