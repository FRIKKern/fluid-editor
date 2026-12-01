// A Line Chart's Line row (ours, not on the oracle): the path each series is drawn along, through its points [x, y] in
// the picture's units. Straight keeps the line as it was drawn before the row: at a point between two others it runs along
// the chord from the one before to the one after, its handles a fifth of that chord long, and it leaves the ends straight
// (render.js chartHtml, fitted on CAP-T12LINECHART.json line3). Curved is a monotone cubic (Fritsch and Carlson): between two
// points it only climbs or only falls, so it never passes above or below either point's value. Stepped holds each value
// flat until the next label, then rises or falls to the next value.
export const LINE_KINDS = ['Straight', 'Curved', 'Stepped'];
const r3 = (v) => +v.toFixed(3);
function curved(P) {
  const h = P.slice(1).map((p, n) => p[0] - P[n][0]), s = P.slice(1).map((p, n) => (h[n] ? (p[1] - P[n][1]) / h[n] : 0));
  // A point's slope: the one segment's at an end; between two, 0 where the line turns or runs flat, else their weighted
  // harmonic mean, which stays under three times the smaller slope, so no segment overshoots.
  const m = P.map((_, n) => {
    if (n === 0) return s[0];
    if (n === P.length - 1) return s[n - 1];
    const a = s[n - 1], b = s[n];
    return a * b <= 0 ? 0 : (3 * (h[n - 1] + h[n])) / ((2 * h[n] + h[n - 1]) / a + (h[n] + 2 * h[n - 1]) / b);
  });
  return P.map((p, n) => {
    if (!n) return `M${p.join(' ')}`;
    const [x0, y0] = P[n - 1], d = h[n - 1] / 3;
    return `C${r3(x0 + d)} ${r3(y0 + m[n - 1] * d)} ${r3(p[0] - d)} ${r3(p[1] - m[n] * d)} ${p.join(' ')}`;
  }).join('');
}
function straight(P) {
  const at = (n) => P[Math.max(0, Math.min(P.length - 1, n))];
  const hand = (n, s) => (n === 0 || n === P.length - 1 ? P[n] : [P[n][0] + s * 0.2 * (at(n + 1)[0] - at(n - 1)[0]), P[n][1] + s * 0.2 * (at(n + 1)[1] - at(n - 1)[1])]);
  return P.map((p, n) => (n ? `C${hand(n - 1, 1).join(' ')} ${hand(n, -1).join(' ')} ${p.join(' ')}` : `M${p.join(' ')}`)).join('');
}
// linePath([[0, 10], [1, 20], [2, 15]], 'stepped') is 'M0 10H1V20H2V15'. Any other kind, or none, is Straight.
export function linePath(P, kind) {
  const k = String(kind || '').toLowerCase();
  if (k === 'stepped') return P.map((p, n) => (n ? `H${p[0]}V${p[1]}` : `M${p.join(' ')}`)).join('');
  return k === 'curved' ? curved(P) : straight(P);
}
// Fill: the line's own path, closed down to the bottom of the plot and back to the first point. A lone point has no area.
export const areaPath = (P, kind, bottom) => (P.length > 1 ? `${linePath(P, kind)}V${bottom}H${P[0][0]}Z` : '');
