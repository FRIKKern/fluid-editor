// How many times a Loop plays (ours, not read on the oracle). Its Timing tab's Repeat is Forever, as before, or 1 to 20
// rounds, a Ping Pong round being there and back; with a number, End at says where it holds after the last: Rest or End pose.
// The functions below run in the exported file too (animations.js MOTION_SCRIPT), so they import only loop-wait.js, which
// imports nothing and runs there too.
import { waitOf, waitRow } from './loop-wait.js';

// The rounds a row plays: a whole number 1 to 20, or Infinity for Forever (or no Repeat at all).
export function loopRounds(a) {
  const n = Math.round(Number(a.repeat));
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 20) : Infinity;
}
// Whole rounds played elapsedSec after the loop starts, its Delay included; the clock leaves out the time it was held.
// A round's Wait between rounds (loop-wait.js) follows it, so the last one ends where its play does, with no wait after.
export function loopRoundsDone(a, elapsedSec) {
  const d = parseFloat(a.duration), one = (Number.isFinite(d) ? Math.max(d, 0) : 0.4) * (a.type === 'Ping Pong' ? 2 : 1), w = waitOf(a);
  const t = elapsedSec - (parseFloat(a.delay) || 0);
  return t <= 0 ? 0 : Math.min(loopRounds(a), one > 0 ? Math.floor((t + w) / (one + w)) : Infinity);
}
export function loopFinished(a, elapsedSec) {
  const n = loopRounds(a);
  return n !== Infinity && loopRoundsDone(a, elapsedSec) >= n;
}

// The editor's side: the rows that join Type and Pause on hover, and what a typed Repeat means.
export const END_AT = ['Rest', 'End pose'];
// field and line are the panel's own (anim-panel.js), select its picker; End at shows only with a number.
export function loopCountRows(a, { field, line, select }) {
  const v = loopRounds(a) === Infinity ? 'Forever' : String(loopRounds(a));
  return line('Repeat', field('repeat', v, v !== 'Forever', '', 'Repeat')) + waitRow(a, { field, line }) + (v === 'Forever' ? '' : line('End at', select('endAt', a.endAt || 'Rest')));
}
// A typed Repeat: Forever (any case), or a number held to 1..20. Anything else, 0 too, is null: the old value comes back.
export function repeatTyped(raw) {
  const s = String(raw).trim();
  if (/^(forever|∞)$/i.test(s)) return 'Forever';
  const n = Number(s);
  return s && Number.isFinite(n) && n >= 1 ? String(Math.min(20, Math.round(n))) : null;
}
// ArrowUp and ArrowDown nudge it one (Shift five); down from 1 is Forever, up from Forever is 1.
export function repeatNudged(cur, dir, big = false) {
  const n = loopRounds({ repeat: cur });
  if (n === Infinity) return dir > 0 ? '1' : 'Forever';
  const v = n + dir * (big ? 5 : 1);
  return v < 1 ? 'Forever' : String(Math.min(20, v));
}
// The arrows on the Repeat field write through the field's own change (one undo step each) and keep the focus there.
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    const input = e.target.closest?.('.an-editor input[data-afield="repeat"]');
    const dir = input && { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    input.value = repeatNudged(input.value, dir, e.shiftKey);
    input.dispatchEvent(new Event('change', { bubbles: true }));
    document.querySelector('.an-editor input[data-afield="repeat"]')?.focus(); // the panel is drawn again
  });
}
