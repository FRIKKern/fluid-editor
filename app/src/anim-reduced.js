// With less motion (ours, not read on the oracle): what a row plays for a visitor who asks for less motion.
// 'still' keeps the block at rest (the page's own rule for most rows), 'fade' plays the row as a plain fade over its
// own Duration, 'full' plays it as it is. On Scroll follows the visitor's own scroll, so it plays unless told not to.
// Both functions import nothing and read nothing from outside: the export's script takes their text (MOTION_SCRIPT).
export function reducedPlan(a) {
  const v = String(a?.reduced || '').toLowerCase();
  if (v === 'fade') return 'fade';
  if (v === 'full' || v === 'play anyway') return 'full';
  if (v === 'still' || v === 'nothing') return 'still';
  return a?.trigger === 'scroll' ? 'full' : 'still';
}
// The fade: the row's poses with only their opacity, no movement, turn, scale or skew, on a plain curve.
// On Appear fades in from nothing.
export function fadeRow(a) {
  const pose = (p, o) => [o ?? (p ? p[0] : '100%'), '0°', '100%', '100%', '0px', '0px', '0°', '0°'];
  const row = { ...a, ease: 'Ease', end: pose(a.end) };
  if (a.start || a.trigger === 'appear') row.start = pose(a.start, a.trigger === 'appear' ? '0%' : undefined);
  return row;
}
