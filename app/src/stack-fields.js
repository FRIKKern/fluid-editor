// S3: what a value typed in a Stack's Design panel writes (parity/findings/S3.json round3 gap, padding). Each gives the
// value to store, or null when the typed text is not a value, so the field keeps the last one, as Gap keeps it for abc.
//   Gap      the number its text starts with, in px, kept above zero, a unit ignored (2em is 2px, -5px is 0px, as read;
//            so 1.2.3 is 1.2px and 5abc 5px); words keep the last; Fill spreads the children.
//   Padding  a bare number is px (30 is 30px); a length keeps its unit (2em stays 2em).
//   Size     a child's W or H: Fill, Hug, a bare number in px, or px or % (S3.json children size: 200, 50%).
// Ours, inferred, Padding and Size only: a number is written the way CSS reads one, so a lone dot or a second dot (., 1.2.3)
// is words and keeps the last value instead of storing .px; so does a unit that is not a CSS length (5abc), as a style
// would refuse it, and a number too large for a finite length (400 digits would write Infinitypx). The dot and the digits
// after it are one optional group: as \d+\.?\d*, digits with no dot could split between \d+ and \d* every way, so a long
// run of digits that is no value (40,000 then x) took seconds.
const NUMBER = String.raw`(\d+(?:\.\d*)?|\.\d+)`;
// Every length unit of CSS Values and Units Level 4, and %: absolute, font-relative, viewport (plain, s, l and d) and container.
const VIEWPORT = ['', 's', 'l', 'd'].flatMap((p) => ['vw', 'vh', 'vi', 'vb', 'vmin', 'vmax'].map((u) => p + u));
const LENGTH_UNITS = ['px', 'cm', 'mm', 'q', 'in', 'pt', 'pc', 'em', 'rem', 'ex', 'rex', 'cap', 'rcap', 'ch', 'rch', 'ic', 'ric', 'lh', 'rlh',
  ...VIEWPORT, 'cqw', 'cqh', 'cqi', 'cqb', 'cqmin', 'cqmax', '%'];
const PAD = new RegExp(`^${NUMBER}(${LENGTH_UNITS.join('|')})?$`, 'i');
const SIZE = new RegExp(`^${NUMBER}(px|%)?$`, 'i');
// 5. and 05 are 5, .5 is 0.5: the number as CSS writes it, with its unit (px when bare); null past a finite number.
const length = (m) => (m && Number.isFinite(Number(m[1])) ? `${Number(m[1])}${(m[2] || 'px').toLowerCase()}` : null);

export function stackGapValue(raw) {
  const t = String(raw ?? '').trim();
  if (/^fill$/i.test(t)) return 'fill';
  const n = parseFloat(t);
  return Number.isFinite(n) ? Math.max(0, n) : null;
}

export function stackPadValue(raw) {
  return length(String(raw ?? '').trim().match(PAD));
}

export function kidSizeValue(raw) {
  const t = String(raw ?? '').trim();
  if (/^fill$/i.test(t)) return 'Fill';
  if (/^hug$/i.test(t)) return 'Hug';
  return length(t.match(SIZE));
}
