// The Animation editor's stage ghosts (ours, not read): two faint outlines of the square, one at the row's Start pose (rest
// for a trigger without a Start) and one where it ends, joined by a dotted line from centre to centre, so the path shows
// before Preview. On Appear ends at rest, as the stage plays it. The scale is squared as playStage's, so the playing square
// lands on its ghost. Stagger and Loop counts do not change them. A Ghosts switch under the stage hides them, kept in this
// browser. Nothing is written to the block.
import { REST } from './animations.js';

const SQ = 36; // the stage square's side (.an-sq)
const KEY = 'fe-anim-ghosts';
const num = (v) => parseFloat(v) || 0;
const len = (v) => (String(v ?? '').trim().endsWith('%') ? `${num(v)}%` : `${num(v)}px`);
const ratio = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n / 100 : 1; };

// A pose's eight values (opacity, rotate, scale X, scale Y, move X, move Y, skew X, skew Y) as a CSS transform, in the
// order the square plays them: its translate first, then rotate, scale and skew.
export function poseTransform(p = REST) {
  return `translate(${len(p[4])}, ${len(p[5])}) rotate(${num(p[1])}deg) scale(${ratio(p[2])}, ${ratio(p[3])}) skewX(${num(p[6])}deg) skewY(${num(p[7])}deg)`;
}
// Where the row starts and ends on the stage, as poses.
export function ghostEnds(row, trigger = row?.trigger) {
  const from = row?.start || REST;
  return [from, trigger === 'appear' ? REST : row?.end || REST];
}
const squared = (p) => p.map((v, i) => (i === 2 || i === 3 ? `${num(v) ** 2 / 100}%` : v));
export function ghostsOf(row, trigger = row?.trigger) {
  const [from, to] = ghostEnds(row, trigger);
  return { from: poseTransform(squared(from)), to: poseTransform(squared(to)) };
}
// The dotted line between the two centres, in px from the stage's middle: a % move is of the square's side.
const at = (v, size) => (String(v ?? '').trim().endsWith('%') ? (num(v) * size) / 100 : num(v));
export function pathLine(from, to, size = SQ) {
  return { x1: at(from[4], size), y1: at(from[5], size), x2: at(to[4], size), y2: at(to[5], size) };
}
// The stage's name for screen readers: 'From 0 px to 120 px, turning 45 degrees'.
const say = (v) => (String(v ?? '').trim().endsWith('%') ? `${num(v)}%` : `${num(v)} px`);
export function ghostLabel(row) {
  const [f, e] = ghostEnds(row);
  let t = `From ${say(f[4])} to ${say(e[4])}`;
  if (num(f[5]) || num(e[5])) t += `, down from ${say(f[5])} to ${say(e[5])}`;
  const turn = num(e[1]) - num(f[1]);
  if (turn) t += `, turning ${Math.round(turn * 100) / 100} degrees`;
  if (num(f[2]) !== num(e[2]) || num(f[3]) !== num(e[3])) t += `, sized from ${num(f[2])}% to ${num(e[2])}%`;
  return t;
}

export function ghostsOn() { try { return globalThis.localStorage?.getItem(KEY) !== 'off'; } catch { return true; } }
function setGhostsOn(on) { try { if (on) globalThis.localStorage?.removeItem(KEY); else globalThis.localStorage?.setItem(KEY, 'off'); } catch {} }

const INK = 'rgba(14,14,14,.3)';
const box = (t) => `<span class="an-ghost" style="position:absolute;left:50%;top:50%;width:${SQ}px;height:${SQ}px;margin:-${SQ / 2}px 0 0 -${SQ / 2}px;box-sizing:border-box;border:1px solid ${INK};transform:${t}"></span>`;
// The ghost layer inside .an-stage (which has position: relative): under the square, never taking the mouse.
export function ghostsHtml(row) {
  if (!row) return '';
  const { from, to } = ghostsOf(row), [f, e] = ghostEnds(row), l = pathLine(f, e);
  const line = l.x1 === l.x2 && l.y1 === l.y2 ? ''
    : `<svg width="1" height="1" style="position:absolute;left:50%;top:50%;overflow:visible"><line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke="${INK}" stroke-width="1.2" stroke-dasharray="1 3" stroke-linecap="round"/></svg>`;
  return `<span class="an-ghosts" aria-hidden="true" style="position:absolute;inset:0;pointer-events:none"${ghostsOn() ? '' : ' hidden'}>${line}${box(from)}${box(to)}</span>`;
}
const knob = (on) => `<svg width="16" height="9" viewBox="0 0 16 9" aria-hidden="true"><rect x=".5" y=".5" width="15" height="8" rx="4" fill="${on ? '#0e0e0e' : 'none'}" stroke="#0e0e0e"/><circle cx="${on ? 11.5 : 4.5}" cy="4.5" r="2.5" fill="${on ? '#fff' : '#0e0e0e'}"/></svg>`;
export const ghostSwitchHtml = () => {
  const on = ghostsOn();
  return `<button type="button" role="switch" aria-checked="${on}" data-an-ghosts style="flex:none;display:flex;align-items:center;gap:4px;height:11px;padding:0;border:0;background:none;font:10px/11px 'Helvetica Neue', Helvetica, Arial, sans-serif;color:#6b6b6b;cursor:pointer">Ghosts${knob(on)}</button>`;
};
// The 11px under the stage of a row with no scrub bar (On Scroll, Follow): the switch alone, the tabs where they were.
export const ghostRowHtml = () => `<div class="an-ghost-row" style="display:flex;justify-content:flex-end;align-items:center;flex:none;width:276px;height:11px;margin:0 22px -11px">${ghostSwitchHtml()}</div>`;

if (typeof document !== 'undefined') {
  // Capture, so the switch and the stage are set before any panel redraw on the same click reads them.
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-an-ghosts]');
    if (!b) return;
    const on = b.getAttribute('aria-checked') !== 'true';
    setGhostsOn(on);
    b.setAttribute('aria-checked', String(on));
    b.innerHTML = `Ghosts${knob(on)}`;
    b.closest('.an-editor')?.querySelectorAll('.an-ghosts').forEach((g) => { g.hidden = !on; });
  }, true);
}
