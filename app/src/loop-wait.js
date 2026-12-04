// Wait between rounds on a Loop (ours, not read on the oracle): its Timing tab's Wait between rounds, 0 to 10 s (0 to
// start), is a rest after each round, a Ping Pong round being there and back, so a block pulses, rests and goes again.
// The functions below run in the exported file too (animations.js MOTION_SCRIPT), so they import nothing.

// The wait in seconds, held to 0..10; no Wait, or anything not a number, is 0.
export function waitOf(a) {
  const w = parseFloat(a.wait);
  return Number.isFinite(w) ? Math.min(10, Math.max(0, w)) : 0;
}
// One round in seconds: its Duration (twice for Ping Pong), then its wait.
export function roundLength(a) {
  const d = parseFloat(a.duration);
  return (Number.isFinite(d) ? Math.max(d, 0) : 0.4) * (a.type === 'Ping Pong' ? 2 : 1) + waitOf(a);
}
// Whether the loop rests elapsedSec after it starts, its Delay included: in the wait after a round. A 0s Loop has no
// round to rest after, so it holds its End as before.
export function inWait(a, elapsedSec) {
  const w = waitOf(a), r = roundLength(a), t = elapsedSec - (parseFloat(a.delay) || 0);
  return w > 0 && r > w && t > 0 && t % r >= r - w;
}
// ArrowUp and ArrowDown on the field step it 0.1 s (Shift 1 s), held to 0..10.
export function waitNudged(cur, dir, big = false) {
  const v = Math.round((waitOf({ wait: cur }) + dir * (big ? 1 : 0.1)) * 10) / 10;
  return `${Math.min(10, Math.max(0, v))}s`;
}
// The editor's row under Repeat; field and line are the panel's own (anim-panel.js).
export function waitRow(a, { field, line }) {
  const v = a.wait ?? '0s';
  return line('Wait between rounds', field('wait', v, waitOf(a) > 0, '', 'Wait between rounds'));
}
// The arrows write through the field's own change (one undo step each) and keep the focus there.
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    const input = e.target.closest?.('.an-editor input[data-afield="wait"]');
    const dir = input && { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    input.value = waitNudged(input.value, dir, e.shiftKey);
    input.dispatchEvent(new Event('change', { bubbles: true }));
    document.querySelector('.an-editor input[data-afield="wait"]')?.focus(); // the panel is drawn again
  });
}
