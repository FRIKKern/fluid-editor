// A Pie Chart's slices (ours, inferred: the oracle's canvas was not read). The disc is 100 round at 229.5 114.5 in the
// plot's 459 by 229 picture; the slices run clockwise from twelve o'clock in row order, each as wide as its value's part of
// the sum. Only finite values above 0 are slices (null for the rest). A lone slice is the
// whole disc, drawn as two half arcs, since an arc that ends where it starts draws nothing. Each slice's share is a whole
// per cent of the sum ('27' for 150 of 550), rounded by largest remainder so the shown shares add up to 100: three equal
// slices read 34, 33 and 33 (ties go to the earlier row). The grid, slice titles and value labels share this calculation.
export function pieParts(vs) {
  const valid = vs.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const total = valid.reduce((a, v) => a + v, 0);
  // Normalize extreme totals for angles.
  const scale = total > Number.MAX_VALUE / 100 || (total > 0 && total < 2 ** -1022)
    ? valid.reduce((peak, v) => (v > peak ? v : peak), 0) : 1;
  const weights = scale === 1 ? valid : valid.map((v) => v / scale);
  const sum = scale === 1 ? total : weights.reduce((a, v) => a + v, 0);
  // Count each value in units of the smallest subnormal so percentage remainders compare exactly.
  // The published legend and donut centre serialize this function with no imports.
  const dv = new DataView(new ArrayBuffer(8)), implicitBit = 1n << 52n;
  const exact = valid.map((v) => {
    if (!v) return 0n;
    dv.setFloat64(0, v);
    const bits = dv.getBigUint64(0), exp = (bits >> 52n) & 0x7ffn, frac = bits & (implicitBit - 1n);
    return exp === 0n ? frac : (implicitBit | frac) << (exp - 1n);
  });
  const exactTotal = exact.reduce((a, v) => a + v, 0n), shares = valid.map(() => 0);
  if (exactTotal === 0n) return { weights, sum, shares, lone: false };
  const remainders = exact.map((v, i) => {
    const scaled = 100n * v;
    shares[i] = Number(scaled / exactTotal);
    return scaled % exactTotal;
  });
  let left = 100 - shares.reduce((a, v) => a + v, 0);
  const slices = exact.map((_, i) => i).filter((i) => exact[i] > 0n);
  slices.sort((i, j) => remainders[j] > remainders[i] ? 1 : remainders[j] < remainders[i] ? -1 : i - j).forEach((i) => {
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
    if (!(v > 0) || !Number.isFinite(v)) return null;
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
