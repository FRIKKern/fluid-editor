// Edit Section's Animations timeline (ours, not read on the oracle): under the group's rows, one bar per On Appear and Loop
// row of the section's blocks, in Layers order, from its Delay for its Duration on a seconds scale that fits the longest
// end (a mark every 0.5 s, every 1 s past 4 s). A switched-off row's bar is faded; a Loop bar runs on to the scale's end
// with a repeat mark; On Hover and On Press rows are listed under On interaction without a bar. A bar or name is a
// button with data-sanim, so a press opens that block's Animation tab as its row does (editor.js). Drawing only.
import { seconds, triggerName } from './animations.js';
import { escapeHtml as esc } from './render.js';
import { rowName } from './anim-name.js';

const TIMED = ['appear', 'loop'], TAPPED = ['hover', 'press'];
const r2 = (n) => Math.round(n * 100) / 100;

// rows: [{ id, label, animations }] as sectionAnimsHtml takes them. step: a section-wide stagger in seconds, the nth block
// with a timed row starting n steps later (capped at 1.2 s, as staggerDelays caps it). The published page plays Site
// Styles' stagger only on blocks without rows of their own, and Apply to section writes its stagger into each Delay, so
// the editor passes none. Pure.
export function timelineBars(rows, step = 0) {
  const bars = [], interaction = [];
  let n = 0;
  for (const { id, label, animations } of rows || []) {
    const timed = (animations || []).filter((a) => TIMED.includes(a.trigger));
    const lag = timed.length ? Math.min(n++ * (+step || 0), 1.2) : 0;
    for (const a of animations || []) {
      if (TAPPED.includes(a.trigger)) { interaction.push({ id, label, trigger: a.trigger, name: rowName(a), ...(a.off ? { off: true } : {}) }); continue; }
      if (!TIMED.includes(a.trigger)) continue;
      const start = r2(Math.max(0, parseFloat(a.delay) || 0) + lag);
      bars.push({ id, label, trigger: a.trigger, name: rowName(a), start, end: r2(start + seconds(a) / 1000), ...(a.off ? { off: true } : {}), ...(a.trigger === 'loop' ? { loop: true } : {}) });
    }
  }
  return { bars, interaction };
}

// The scale for a longest end of top seconds: its mark step and its last mark.
export function timelineScale(top) {
  const tick = top > 4 ? 1 : 0.5;
  return { tick, max: Math.max(tick, Math.ceil(r2(top / tick)) * tick) };
}

const say = (b) => `${b.label}, ${b.name || triggerName(b.trigger)}, ${b.start} s ${b.loop ? 'on, repeating' : `to ${b.end} s`}${b.off ? ', off' : ''}`;

// t: timelineBars' result. '' with no bars.
export function timelineHtml(t) {
  const bars = t?.bars || [], taps = t?.interaction || [];
  if (!bars.length) return '';
  const { tick, max } = timelineScale(Math.max(...bars.map((b) => b.end)));
  const pc = (s) => `${r2((s / max) * 100)}%`;
  const marks = Array.from({ length: Math.round(max / tick) + 1 }, (_, i) => r2(i * tick))
    .map((s) => `<span class="sa-tl-mark" style="left:${pc(s)}">${s}</span>`).join('');
  const lanes = bars.map((b) => {
    const w = b.loop ? max - b.start : Math.max(b.end - b.start, 0);
    return `<div class="sa-tl-lane"><button type="button" class="sa-tl-bar${b.off ? ' is-off' : ''}${b.loop ? ' is-loop' : ''}" data-sanim="${esc(b.id)}" style="left:${pc(b.start)};width:${pc(w)}" title="${esc(say(b))}" aria-label="${esc(say(b))}">${b.loop ? '<span class="sa-tl-rep" aria-hidden="true">↻</span>' : ''}</button></div>`;
  }).join('');
  const tapped = taps.length ? `<div class="sa-tl-sub">On interaction</div>${taps.map((x) => `<button type="button" class="sa-tl-tap${x.off ? ' is-off' : ''}" data-sanim="${esc(x.id)}">${esc(x.label)}, ${esc(x.name || triggerName(x.trigger))}${x.off ? ', off' : ''}</button>`).join('')}` : '';
  return `<div class="sa-tl" role="group" aria-label="Timeline"><div class="sp-head">Timeline</div><div class="sa-tl-scale" aria-hidden="true">${marks}</div>${lanes}${tapped}</div>`;
}
