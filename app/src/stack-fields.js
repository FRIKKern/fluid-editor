// S3: what a value typed in a Stack's Design panel writes (parity/findings/S3.json round3 gap, padding). Each gives the
// value to store, or null when the typed text is not a value, so the field keeps the last one, as Gap keeps it for abc.
//   Gap      any number in px, kept above zero, a unit ignored (2em is 2px, -5px is 0px); Fill spreads the children.
//   Padding  a bare number is px (30 is 30px); a length keeps its unit (2em stays 2em).
//   Size     a child's W or H: Fill, Hug, a bare number in px, or px or % (S3.json children size: 200, 50%).
// Ours, inferred: a number is written the way CSS reads one, so a lone dot or a second dot (., 1.2.3) is words and keeps
// the last value instead of storing .px; a unit that is not a CSS length (5abc) keeps it too, as a style would refuse it.
const NUMBER = String.raw`(\d+\.?\d*|\.\d+)`;
const LENGTH_UNITS = ['px', 'em', 'rem', 'ex', 'ch', 'vw', 'vh', 'vmin', 'vmax', 'cm', 'mm', 'in', 'pt', 'pc', 'q', '%'];
const PAD = new RegExp(`^${NUMBER}(${LENGTH_UNITS.join('|')})?$`, 'i');
const SIZE = new RegExp(`^${NUMBER}(px|%)?$`, 'i');
// 5. and 05 are 5, .5 is 0.5: the number as CSS writes it.
const num = (s) => String(Number(s));

export function stackGapValue(raw) {
  const t = String(raw ?? '').trim();
  if (/^fill$/i.test(t)) return 'fill';
  const n = parseFloat(t);
  return Number.isFinite(n) ? Math.max(0, n) : null;
}

export function stackPadValue(raw) {
  const m = String(raw ?? '').trim().match(PAD);
  return m ? `${num(m[1])}${(m[2] || 'px').toLowerCase()}` : null;
}

export function kidSizeValue(raw) {
  const t = String(raw ?? '').trim();
  if (/^fill$/i.test(t)) return 'Fill';
  if (/^hug$/i.test(t)) return 'Hug';
  const m = t.match(SIZE);
  return m ? `${num(m[1])}${(m[2] || 'px').toLowerCase()}` : null;
}
