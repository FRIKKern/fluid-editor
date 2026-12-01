// Ghosts on the Animation editor's stage (ours, not read): two faint outlines of the square, one at the row's first pose and
// one at its last, joined by a dotted line from centre to centre, so the path shows before Preview plays. On Appear goes
// from its Start to rest, On Scroll from its Start to its End, the others from rest to their End. Scale is squared, as the
// stage square plays it (animations.js). A Ghosts switch under the stage hides them, kept in this browser. Nothing is written
// to the block.
import { REST } from './animations.js';

const SIZE = 36; // the stage square, editor-shell.css
const KEY = 'fe.animGhosts';
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const num = (s) => parseFloat(s) || 0;
const deg = (s) => `${num(s)}deg`;
const unit = (s) => (String(s).trim().endsWith('%') ? `${num(s)}%` : `${num(s)}px`);

// A pose's eight values (opacity, rotate, scale x, scale y, move x, move y, skew x, skew y) as one CSS transform.
export const poseTransform = (p = REST) => `translate(${unit(p[4])}, ${unit(p[5])}) rotate(${deg(p[1])}) scale(${num(p[2]) / 100}, ${num(p[3]) / 100}) skewX(${deg(p[6])}) skewY(${deg(p[7])})`;
const squared = (p) => p.map((v, i) => (i === 2 || i === 3 ? `${num(v) ** 2 / 100}%` : v));
const posesOf = (a) => (a.trigger === 'appear' ? [a.start || REST, REST] : a.trigger === 'scroll' ? [a.start || REST, a.end || REST] : [REST, a.end || REST]);
export function ghostsOf(a) {
  const [from, to] = posesOf(a).map(squared);
  return { from: poseTransform(from), to: poseTransform(to), fromPose: from, toPose: to };
}
// The dotted line between the two ghosts' centres, as the style of a line box starting at the stage's centre.
const px = (s, size) => (String(s).trim().endsWith('%') ? (num(s) * size) / 100 : num(s));
export function pathLine(from, to, size = SIZE) {
  const x1 = px(from[4], size), y1 = px(from[5], size), dx = px(to[4], size) - x1, dy = px(to[5], size) - y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return '';
  const r = (v) => Math.round(v * 100) / 100;
  return `left:calc(50% + ${r(x1)}px);top:calc(50% + ${r(y1)}px);width:${r(len)}px;transform:rotate(${r((Math.atan2(dy, dx) * 180) / Math.PI)}deg)`;
}
// The stage's name for screen readers: where it moves from and to, and how far it turns.
const said = (s) => (String(s).trim().endsWith('%') ? `${num(s)}%` : `${num(s)} px`);
export function ghostLabel(a) {
  const [from, to] = posesOf(a);
  let s = `From ${said(from[4])} to ${said(to[4])}`;
  if (num(from[5]) !== num(to[5]) || String(from[5]).endsWith('%') !== String(to[5]).endsWith('%')) s += `, and from ${said(from[5])} to ${said(to[5])} down`;
  const turn = Math.round((num(to[1]) - num(from[1])) * 100) / 100;
  if (turn) s += `, turning ${turn} degree${Math.abs(turn) === 1 ? '' : 's'}`;
  return s;
}
export function ghostsShown() { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } }
// The stage with its ghosts and square, the scrub bar given, then the Ghosts switch in no height of its own.
export function ghostStageHtml(a, scrub = '') {
  const g = ghostsOf(a), line = pathLine(g.fromPose, g.toPose), on = ghostsShown();
  return `<div class="an-stage${on ? '' : ' no-ghosts'}" role="img" aria-label="${attr(ghostLabel(a))}">`
    + `<span class="an-ghost is-from" aria-hidden="true" style="transform:${g.from}"></span><span class="an-ghost is-to" aria-hidden="true" style="transform:${g.to}"></span>`
    + `${line ? `<span class="an-ghost-path" aria-hidden="true" style="${line}"></span>` : ''}<span class="an-sq"></span></div>${scrub}`
    + `<div class="an-ghosts"><label><input type="checkbox" data-an-ghosts${on ? ' checked' : ''}> Ghosts</label></div>`;
}
if (typeof document !== 'undefined') {
  document.addEventListener('change', (e) => {
    const box = e.target.closest?.('[data-an-ghosts]');
    if (!box) return;
    try { localStorage.setItem(KEY, box.checked ? '1' : '0'); } catch {}
    box.closest('.an-editor')?.querySelector('.an-stage')?.classList.toggle('no-ghosts', !box.checked);
  });
}
