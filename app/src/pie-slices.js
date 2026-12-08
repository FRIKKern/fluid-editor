// A Pie Chart's slices (ours, inferred: the oracle's canvas was not read). The disc is 100 round at 229.5 114.5 in the
// plot's 459 by 229 picture; the slices run clockwise from twelve o'clock in row order, each as wide as its value's part of
// the sum. Only values above 0 are slices (null for the rest): a negative one would sweep backwards. A lone slice is the
// whole disc, drawn as two half arcs, since an arc that ends where it starts draws nothing. Each slice's share is a whole
// per cent of the sum ('27' for 150 of 550), rounded by largest remainder so the shown shares add up to 100: three equal
// slices read 34, 33 and 33 (ties go to the earlier row). The grid, slice titles and value labels share this calculation.
export function pieParts(vs) {
  const total = vs.reduce((a, v) => a + (v > 0 ? v : 0), 0);
  // Normalize extreme totals for angles. Subnormal values can still use the original weights for percentage rounding.
  const large = total > Number.MAX_VALUE / 100;
  const scale = large || (total > 0 && total < 2 ** -1022) ? vs.reduce((peak, v) => Math.max(peak, v), 0) : 1;
  const weights = scale === 1 ? vs : vs.map((v) => (v > 0 ? v / scale : 0));
  const sum = scale === 1 ? total : weights.reduce((a, v) => a + v, 0);
  const shareWeights = large ? weights : vs, shareTotal = large ? sum : total;
  const raw = shareWeights.map((v) => (v > 0 ? (100 * v) / shareTotal : 0)), shares = raw.map((x) => Math.floor(x));
  let left = 100 - shares.reduce((t, x) => t + x, 0);
  const slices = vs.map((v, i) => i).filter((i) => vs[i] > 0);
  slices.sort((i, j) => raw[j] - shares[j] - (raw[i] - shares[i])).forEach((i) => {
    if (left > 0) { shares[i]++; left--; }
  });
  return { weights, sum, shares, lone: slices.length === 1 };
}

// A donut (hole, the inner radius as a part of the disc's, above 0) draws each slice as a band: the outer arc, a line in,
// the inner arc back. A slice that fills the disc draws the outer circle and the inner one the other way round.
export function pieSlices(vs, hole = 0) {
  const { weights, sum, shares, lone } = pieParts(vs), r = +(100 * hole).toFixed(3);
  const point = (t, k = 100) => [229.5 + k * Math.cos(t), 114.5 + k * Math.sin(t)];
  const coincides = (p, q) => Math.fround(p[0]) === Math.fround(q[0]) && Math.fround(p[1]) === Math.fround(q[1]);
  let a = -Math.PI / 2;
  return vs.map((v, i) => {
    if (!(v > 0)) return null;
    const share = shares[i];
    const start = a, fraction = weights[i] / sum;
    a += 2 * Math.PI * fraction;
    const from = point(start), to = point(a), big = a - start > Math.PI ? 1 : 0;
    const innerFrom = r > 0 ? point(start, r) : null, innerTo = r > 0 ? point(a, r) : null;
    // Either SVG arc can disappear when its endpoints round to the same rendered coordinates.
    const full = lone || fraction === 1 || (big && (coincides(from, to) || (r > 0 && coincides(innerFrom, innerTo))));
    if (full) return { d: `M229.5 14.5A100 100 0 1 1 229.5 214.5A100 100 0 1 1 229.5 14.5Z${r > 0 ? `M229.5 ${114.5 - r}A${r} ${r} 0 1 0 229.5 ${114.5 + r}A${r} ${r} 0 1 0 229.5 ${114.5 - r}Z` : ''}`, share };
    const outer = `A100 100 0 ${big} 1 ${to.join(' ')}`;
    const d = r > 0 ? `M${from.join(' ')}${outer}L${innerTo.join(' ')}A${r} ${r} 0 ${big} 0 ${innerFrom.join(' ')}Z` : `M229.5 114.5L${from.join(' ')}${outer}Z`;
    return { d, share };
  });
}
