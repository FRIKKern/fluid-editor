// Distribute Horizontally and Distribute Vertically on a group (X8, ours: the oracle's Align Group has six aligns).
// Areas are [rowStart, colStart, rowEnd, colEnd]. The first and the last block, by their start edge, stay; the others
// move along the axis in that order so the empty lines between neighbours are as even as the grid allows, a remainder
// going to the first gaps. Sizes never change. Returns new areas in the order given, or { why } and no areas when
// the blocks overlap on that axis or are wider together than their box.
export function distributeAreas(areas, axis) {
  const [a, b] = axis === 'v' ? [0, 2] : [1, 3];
  if (areas.length < 3) return { why: 'needs three or more blocks' };
  const order = areas.map((_, k) => k).sort((x, y) => areas[x][a] - areas[y][a] || areas[x][b] - areas[y][b]);
  const lo = Math.min(...areas.map((r) => r[a])), hi = Math.max(...areas.map((r) => r[b]));
  const sizes = areas.map((r) => r[b] - r[a]);
  const free = hi - lo - sizes.reduce((s, n) => s + n, 0);
  const word = axis === 'v' ? 'taller' : 'wider';
  if (free < 0) return { why: `the blocks are ${word} together than their box` };
  for (let k = 1; k < order.length; k++) if (areas[order[k]][a] < areas[order[k - 1]][b]) return { why: 'the blocks overlap' };
  const gaps = order.length - 1, base = Math.floor(free / gaps), extra = free % gaps;
  const out = areas.map((r) => [...r]);
  let at = lo;
  order.forEach((k, n) => {
    out[k][a] = at; out[k][b] = at + sizes[k];
    at += sizes[k] + base + (n < extra ? 1 : 0);
  });
  return { areas: out };
}
