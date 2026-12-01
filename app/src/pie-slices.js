// A Pie Chart's slices (ours, inferred: the oracle's canvas was not read). The disc is 100 round at 229.5 114.5 in the
// plot's 459 by 229 picture; the slices run clockwise from twelve o'clock in row order, each as wide as its value's part of
// the sum. Only values above 0 are slices (null for the rest): a negative one would sweep backwards. A lone slice is the
// whole disc, drawn as two half arcs, since an arc that ends where it starts draws nothing. Each slice's share is its whole
// per cent of the sum ('27' for 150 of 550). render.js chartHtml draws with it, and the published page's legend
// (chart-legend.js) redraws with it when a slice is hidden or shown, so it is self-contained: the page runs it as source.
// A donut (hole, the inner radius as a part of the disc's, above 0) draws each slice as a band: the outer arc, a line in,
// the inner arc back. A lone slice is then the whole ring: the outer circle and the inner one drawn the other way round.
export function pieSlices(vs, hole = 0) {
  const sum = vs.reduce((a, v) => a + (v > 0 ? v : 0), 0), lone = vs.filter((v) => v > 0).length === 1, r = +(100 * hole).toFixed(3);
  const p = (t, k = 100) => `${229.5 + k * Math.cos(t)} ${114.5 + k * Math.sin(t)}`;
  let a = -Math.PI / 2;
  return vs.map((v) => {
    if (!(v > 0)) return null;
    const share = Math.round((100 * v) / sum);
    if (lone) return { d: `M229.5 14.5A100 100 0 1 1 229.5 214.5A100 100 0 1 1 229.5 14.5Z${r > 0 ? `M229.5 ${114.5 - r}A${r} ${r} 0 1 0 229.5 ${114.5 + r}A${r} ${r} 0 1 0 229.5 ${114.5 - r}Z` : ''}`, share };
    const a1 = a + (2 * Math.PI * v) / sum, big = a1 - a > Math.PI ? 1 : 0;
    const d = r > 0 ? `M${p(a)}A100 100 0 ${big} 1 ${p(a1)}L${p(a1, r)}A${r} ${r} 0 ${big} 0 ${p(a, r)}Z` : `M229.5 114.5L${p(a)}A100 100 0 ${big} 1 ${p(a1)}Z`;
    a = a1;
    return { d, share };
  });
}
