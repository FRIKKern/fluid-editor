// Swap Places on a group of two (X8, ours: the oracle's Align Group has six aligns). Areas are [rowStart, colStart,
// rowEnd, colEnd]. Each block moves so its top left sits where the other's was, keeping its own width and height; one
// that would end past `lastLine` (the grid's right side) is pulled back left to fit, never before line 1. Returns the
// two new areas, a's first.
export function swapAreas(a, b, lastLine = Infinity) {
  const to = (r, at) => {
    const h = r[2] - r[0], w = r[3] - r[1];
    const c = Math.max(1, Math.min(at[1], lastLine - w));
    return [at[0], c, at[0] + h, c + w];
  };
  return [to(a, b), to(b, a)];
}
