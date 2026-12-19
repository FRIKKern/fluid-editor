// Block animations (T15), from parity/findings/ANIMFLOW.json. The six triggers, their six
// presets with the oracle's own values, what Start blank gives, the curves fitted to the frames
// read there, and a small player. Our own code and drawings: nothing here comes from the oracle
// but measurements (O2).
import { splitText } from './anim-split.js';
import { splitLines, lineGroups } from './anim-split-lines.js';
import { pressFlip, pressHeld } from './anim-press-toggle.js';
import { holdLoops, motionButton } from './anim-loop-pause.js';
import { loopRounds, loopRoundsDone, loopFinished, END_AT } from './anim-loop-count.js';
import { waitOf, roundLength, inWait } from './loop-wait.js';
import { tiltAt, tiltMax } from './anim-tilt.js';
import { reducedPlan, fadeRow } from './anim-reduced.js';
import { loopSeenKit, loopSeen, LOOP_SEEN_SCRIPT } from './anim-loop-seen.js';
export const TRIGGERS = [['hover', 'On Hover'], ['press', 'On Press'], ['loop', 'Loop'], ['scroll', 'On Scroll'], ['appear', 'On Appear'], ['follow', 'Follow']];
export const triggerName = (t) => TRIGGERS.find((x) => x[0] === t)[1];
export const REST = ['100%', '0°', '100%', '100%', '0px', '0px', '0°', '0°'];
export const PRESETS = {
  hover: [
    { id: 'hover-1', name: 'Grow', end: ['100%', '0°', '110%', '110%', '0px', '0px', '0°', '0°'], ease: 'Spring', bounce: '0.3', duration: '0.5s', delay: '0s'},
    { id: 'hover-2', name: 'Lift', end: ['100%', '-5°', '110%', '110%', '0px', '0px', '0°', '0°'], ease: 'Spring', bounce: '0.3', duration: '0.35s', delay: '0s'},
    { id: 'hover-3', name: 'Look', end: ['100%', '0°', '85%', '85%', '0px', '0px', '10°', '-5°'], ease: 'Out', duration: '0.3s', delay: '0s'},
    { id: 'hover-4', name: 'Jump', end: ['100%', '-5°', '100%', '100%', '0px', '-10%', '0°', '0°'], ease: 'Spring', bounce: '0.5', duration: '0.5s', delay: '0s'},
    { id: 'hover-5', name: 'Squish', end: ['100%', '0°', '90%', '100%', '0px', '0px', '0°', '0°'], ease: 'Spring', bounce: '0.2', duration: '0.3s', delay: '0s'},
    { id: 'hover-6', name: 'Jitter', end: ['100%', '0°', '100%', '100%', '-4px', '0px', '0°', '0°'], ease: 'Spring', bounce: '1', duration: '0.2s', delay: '0s'},
  ],
  press: [
    { id: 'press-1', name: 'Grow', end: ['100%', '0°', '110%', '110%', '0px', '0px', '0°', '0°'], ease: 'Spring', bounce: '0.2', duration: '0.3s', delay: '0s'},
    { id: 'press-2', name: 'Lift', end: ['100%', '-5°', '110%', '110%', '0px', '0px', '0°', '0°'], ease: 'Spring', bounce: '0.2', duration: '0.5s', delay: '0s'},
    { id: 'press-3', name: 'Look', end: ['100%', '0°', '85%', '85%', '0px', '0px', '-10°', '5°'], ease: 'Spring', bounce: '0.2', duration: '0.35s', delay: '0s'},
    { id: 'press-4', name: 'Jump', end: ['100%', '-5°', '100%', '100%', '0px', '-15%', '0°', '0°'], ease: 'Spring', bounce: '0.3', duration: '0.5s', delay: '0s'},
    { id: 'press-5', name: 'Squish', end: ['100%', '0°', '90%', '100%', '0px', '0px', '0°', '0°'], ease: 'Spring', bounce: '0.2', duration: '0.3s', delay: '0s'},
    { id: 'press-6', name: 'Jitter', end: ['100%', '0°', '100%', '100%', '-3px', '0px', '0°', '0°'], ease: 'Spring', bounce: '1', duration: '0.3s', delay: '0s'},
  ],
  loop: [
    { id: 'loop-1', name: 'Spin', end: ['100%', '360°', '100%', '100%', '0px', '0px', '0°', '0°'], type: 'Continuous', ease: 'Linear', duration: '10s', delay: '0s'},
    { id: 'loop-2', name: 'Float', end: ['100%', '0°', '95%', '95%', '0px', '20%', '0°', '0°'], type: 'Ping Pong', ease: 'In Out', duration: '2s', delay: '0s'},
    { id: 'loop-3', name: 'Hop', end: ['100%', '0°', '100%', '100%', '0px', '-1%', '0°', '0°'], type: 'Continuous', ease: 'Custom', custom: '0.1, 40, 0.8, 30', duration: '1.5s', delay: '0s'},
    { id: 'loop-4', name: 'Look', end: ['100%', '0°', '85%', '85%', '10%', '0%', '5°', '5°'], type: 'Ping Pong', ease: 'In Out', duration: '1.5s', delay: '0s'},
    { id: 'loop-5', name: 'Roll', end: ['100%', '-90°', '100%', '100%', '-100%', '0px', '0°', '0°'], type: 'Ping Pong', ease: 'In Out', duration: '2s', delay: '0s'},
    { id: 'loop-6', name: 'Breathe', end: ['100%', '0°', '90%', '90%', '0%', '5%', '0°', '0°'], type: 'Ping Pong', ease: 'In Out', duration: '2s', delay: '0s'},
  ],
  scroll: [
    { id: 'scroll-1', name: 'Parallax', start: ['100%', '15°', '100%', '100%', '-25%', '25%', '0°', '0°'], end: ['100%', '0°', '100%', '100%', '0%', '0px', '0°', '0°'], when: 'Block', action: 'Passes', startPasses: '0%', endPasses: '100%', ease: 'In Out', iterations: '1'},
    { id: 'scroll-2', name: 'Twirl', start: ['0%', '90°', '80%', '80%', '0%', '0%', '0°', '0°'], end: ['100%', '0°', '100%', '100%', '0%', '0%', '0°', '0°'], when: 'Block', action: 'Passes', startPasses: '0%', endPasses: '50%', ease: 'Out', iterations: '1'},
    { id: 'scroll-3', name: 'Move', start: ['100%', '0°', '100%', '100%', '-200%', '0%', '0°', '0°'], end: ['100%', '0°', '100%', '100%', '0%', '0%', '0°', '0°'], when: 'Block', action: 'Passes', endEdge: 'Top', startPasses: '0%', endPasses: '100%', ease: 'Ease', iterations: '1'},
    { id: 'scroll-4', name: 'Roll', start: ['100%', '180°', '95%', '95%', '200%', '0px', '0°', '0°'], end: ['100%', '0°', '100%', '100%', '0%', '0%', '0°', '0°'], when: 'Block', action: 'Passes', startPasses: '0%', endPasses: '50%', ease: 'Out', iterations: '1'},
    { id: 'scroll-5', name: 'Drop', start: ['0%', '30°', '100%', '100%', '0%', '-200%', '0°', '0°'], end: ['100%', '0°', '100%', '100%', '0%', '0%', '0°', '0°'], when: 'Block', action: 'Passes', endEdge: 'Top', startPasses: '0%', endPasses: '100%', ease: 'In Out', iterations: '1'},
    { id: 'scroll-6', name: 'Zoom', start: ['100%', '0°', '400%', '400%', '0%', '200%', '0°', '0°'], end: ['100%', '0°', '100%', '100%', '0%', '0%', '0°', '0°'], when: 'Block', action: 'Passes', endEdge: 'Top', startPasses: '0%', endPasses: '100%', ease: 'Ease', iterations: '1'},
  ],
  appear: [
    { id: 'appear-1', name: 'Pop', start: ['100%', '0°', '0%', '0%', '0px', '0px', '0°', '0°'], ease: 'Spring', bounce: '0.1', duration: '0.7s', delay: '0s', when: 'Block', edge: 'Middle', screen: '0%'},
    { id: 'appear-2', name: 'Slide', start: ['100%', '-10°', '100%', '100%', '0px', '100%', '0°', '0°'], ease: 'Spring', bounce: '0.1', duration: '0.8s', delay: '0s', when: 'Block', edge: 'Middle', screen: '0%'},
    { id: 'appear-3', name: 'Drop', start: ['0%', '-15°', '80%', '80%', '0px', '-200%', '0°', '0°'], ease: 'Spring', bounce: '0.2', duration: '0.7s', delay: '0s', when: 'Block', edge: 'Middle', screen: '50%'},
    { id: 'appear-4', name: 'Reveal', start: ['0%', '0°', '20%', '20%', '0px', '100%', '15°', '-40°'], ease: 'Spring', bounce: '0.1', duration: '0.9s', delay: '0s', when: 'Block', edge: 'Top', screen: '0%'},
    { id: 'appear-5', name: 'Stamp', start: ['0%', '-15°', '125%', '125%', '0px', '0px', '0°', '0°'], ease: 'Spring', bounce: '0.3', duration: '0.6s', delay: '0s', when: 'Block', edge: 'Bottom', screen: '33%'},
    { id: 'appear-6', name: 'Zoom', start: ['100%', '0°', '200%', '200%', '0px', '200%', '0°', '0°'], ease: 'Spring', bounce: '0', duration: '0.9s', delay: '0s', when: 'Block', edge: 'Top', screen: '-100%'},
  ],
  follow: [
    { id: 'follow-1', name: 'Follow', end: ['100%', '0°', '100%', '100%', '150px', '150px', '0°', '0°'], motion: 'Attract', on: 'Block', smoothing: '0.75', radius: '200%', bounce: '0.3', snap: true},
    { id: 'follow-2', name: 'Repel', end: ['100%', '0°', '100%', '100%', '150px', '150px', '0°', '0°'], motion: 'Repel', on: 'Block', smoothing: '0.75', radius: '200%', bounce: '0.3', snap: true},
    { id: 'follow-3', name: 'Slide', end: ['100%', '360°', '110%', '110%', '100%', '100%', '0°', '0°'], motion: 'Attract', on: 'Block', smoothing: '0.75', radius: '500%', bounce: '0.3', snap: true},
    { id: 'follow-4', name: 'Squish', end: ['100%', '0°', '75%', '75%', '0px', '0px', '0°', '0°'], motion: 'Repel', on: 'Block', smoothing: '0.25', radius: '100%', bounce: '0.2', snap: true},
    { id: 'follow-5', name: 'Look', end: ['100%', '10°', '80%', '80%', '150px', '150px', '10°', '-5°'], motion: 'Attract', on: 'Block', smoothing: '0.75', radius: '100%', bounce: '0.15', snap: true},
    { id: 'follow-6', name: 'Inflate', end: ['100%', '20°', '125%', '125%', '150px', '150px', '0°', '0°'], motion: 'Attract', on: 'Block', smoothing: '0.75', radius: '100%', bounce: '0.15', snap: true},
  ],
};
export const BLANK = {
  hover: {ease: 'Out', duration: '0.4s', delay: '0s'},
  press: {ease: 'Out', duration: '0.4s', delay: '0s'},
  loop: {type: 'Continuous', ease: 'Out', duration: '0.4s', delay: '0s', wait: '0s'},
  scroll: {when: 'Block', action: 'Scrolls', startPasses: '0%', endPasses: '50%', ease: 'Out', iterations: '1'},
  appear: {ease: 'Out', duration: '0.4s', delay: '0s', when: 'Block', screen: '0%'},
  follow: {motion: 'Attract', on: 'Block', smoothing: '1', radius: '100%', bounce: '0.5', snap: true},
};
export const EASES = ['Spring', 'Ease', 'In Out', 'In Back', 'Out Back', 'In Out Back', 'In', 'Out', 'Linear', 'Custom'];
export const CROSSINGS = ['Cover', 'Contain', 'Entry', 'Exit', 'Entry Crossing', 'Exit Crossing'];
export const OPTIONS = { type: ['Ping Pong', 'Continuous'], ease: EASES, when: ['Block', 'Section'], on: ['Block', 'Section'], action: ['Enters', 'Leaves', 'Scrolls', 'Passes', 'Custom'], reduced: ['Nothing', 'Fade', 'Play anyway'], motion: ['Repel', 'Attract', 'Tilt'], startCross: CROSSINGS, endCross: CROSSINGS, split: ['None', 'Words', 'Letters', 'Lines'], endAt: END_AT };
// The tabs of the editor, by trigger. Hover and Press have no note under their End values.
export const TABS = { hover: ['End', 'Timing'], press: ['End', 'Timing'], loop: ['End', 'Timing'], scroll: ['Start', 'End', 'Timing'], appear: ['Start', 'Timing'], follow: ['Range', 'Timing'] };
export const poseKey = (tab) => (tab === 'Start' ? 'start' : tab === 'Timing' ? null : 'end');
export const hasPoseNote = (t) => t !== 'hover' && t !== 'press';

// A new row from a preset, or from Start blank.
// A row on a phone (CAP-L6ANIMPHONE.json): a.phone holds the values the phone set, key by key, so the
// rest follow desktop. Rows themselves are shared: both layouts add and remove the same ones.
export function rowOn(a, bp) {
  if (!a.phone) return a;
  const { phone, ...row } = a;
  if (bp !== 'mobile') return row;
  for (const [k, v] of Object.entries(phone)) {
    if (!k.includes(':')) { row[k] = v; continue; }
    const [p, n] = k.split(':');
    row[p] = [...(row[p] || REST)];
    row[p][parseInt(n, 10)] = v;
  }
  return row;
}
// The rows that play: a row switched off in the Animation tab (off: true) keeps its values but plays nowhere.
export function playing(rows) { return (rows || []).filter((a) => !a.off); }
// Every value of a row picked on a phone, so all of them are the phone's own.
export function ownOf(row) {
  const own = {};
  for (const [k, v] of Object.entries(row)) {
    if (Array.isArray(v)) v.forEach((x, n) => { own[`${k}:${n}`] = x; });
    else own[k] = v;
  }
  return own;
}
// A row whose trigger the phone changed goes after the others on a phone (read with two and three rows).
export function animPhoneOrder(rows) {
  const moved = (a) => a.phone?.trigger && a.phone.trigger !== a.trigger;
  const all = rows.map((_, i) => i);
  return [...all.filter((i) => !moved(rows[i])), ...all.filter((i) => moved(rows[i]))];
}
export function newAnimation(trigger, id) {
  const p = id && PRESETS[trigger].find((x) => x.id === id);
  const a = { trigger, preset: p ? p.id : 'custom', ...BLANK[trigger], end: [...REST] };
  if (TABS[trigger].includes('Start')) a.start = [...REST];
  if (trigger === 'scroll') Object.assign(a, { startEdge: 'Top', endEdge: 'Bottom', startCross: 'Entry Crossing', endCross: 'Exit Crossing', topInset: '0%', bottomInset: '0%' });
  if (trigger === 'appear') a.edge = 'Top';
  if (p) { const { id: _i, name: _n, ...v } = p; delete a.custom; Object.assign(a, JSON.parse(JSON.stringify(v))); }
  return a;
}
// The list row's second line: the time, or for two triggers the choice that stands for it.
export const rowDetail = (a) => (a.trigger === 'scroll' ? a.action : a.trigger === 'follow' ? a.motion : a.duration);

// What Reset to default value goes back to: the Start blank value, for presets too.
export function defaultOf(a, key) {
  const d = { startEdge: 'Top', endEdge: 'Bottom', topInset: '0%', bottomInset: '0%', bounce: '0.3', split: 'None', stagger: '0.05s', max: '10°', repeat: 'Forever', endAt: 'Rest', ...BLANK[a.trigger] };
  return key === 'endPasses' && a.action === 'Passes' ? '100%' : d[key];
}

// Apply to section (ours, not read on the oracle): the row for each of the other blocks, in reading order by each block's
// desktop place (top to bottom, then left to right), each copy's Delay the row's own plus one more step (s) than the last.
// A trigger with no Delay (On Scroll, Follow) gets plain copies.
export function staggerRows(blocks, row, step) {
  const at = (b) => b.layout?.desktop?.area || [0, 0];
  const base = parseFloat(row.delay) || 0;
  return [...blocks].sort((p, q) => at(p)[0] - at(q)[0] || at(p)[1] - at(q)[1]).map((block, n) => {
    const copy = JSON.parse(JSON.stringify(row));
    if (row.delay != null) copy.delay = `${Math.round((base + step * (n + 1)) * 1000) / 1000}s`;
    return { block, row: copy };
  });
}

// A field shows thousands commas: 2000px shows 2,000px (CAP-T15CHEAP.json). The model keeps the bare number.
export const commas = (v) => String(v).replace(/^(-?)(\d{4,})/, (_, s, d) => s + Number(d).toLocaleString('en-US'));
// Text fields keep a unit. A bare number takes the field's unit; Offset takes px or %.
// The number is digits, or digits, a point and digits: one way to split it, so a long run of digits before a letter
// reads in linear time (\d*\.?\d+ tried every split of it).
export function typed(raw, cur) {
  // A number typed after the shown value's unit joins it: 0° then 5 is 5° (CAP-L6RESET.json).
  const m = String(raw).replace(/,/g, '').trim().replace(/^(-?[\d.]*)(?:%|px|°|s)(?=[\d.])/, '$1').match(/^(-?(?:\d*\.\d+|\d+))\s*(%|px|°|s)?$/);
  if (!m) return null;
  const unit = String(cur).replace(/,/g, '').replace(/^-?[\d.]+/, '');
  const u = m[2] && (m[2] === unit || (m[2] === '%' && unit === 'px') || (m[2] === 'px' && unit === '%')) ? m[2] : unit;
  return `${Number(m[1])}${u}`;
}
// A drag on a field's edge: 0.4 for each pixel on the transforms, 0.04 on a time.
export function scrubbed(cur, dx, key) {
  cur = String(cur).replace(/,/g, '');
  const n = parseFloat(cur), unit = cur.replace(/^-?[\d.]+/, '');
  const step = unit === 's' ? 0.04 : key === 'bounce' || key === 'smoothing' ? 0.01 : key === 'iterations' ? 0.1 : 0.4;
  let v = n + dx * step;
  if (key === 'iterations') v = Math.max(1, Math.round(v));
  if (unit === 's' || key === 'bounce' || key === 'smoothing') v = Math.max(0, v);
  if (key === 'bounce' || key === 'smoothing') v = Math.min(1, v);
  return `${Number(v.toFixed(unit === 's' || key === 'bounce' || key === 'smoothing' ? 2 : 1))}${unit}`;
}

// ---- Curves. Bezier points are fitted to the frames read on the oracle at 0.5s (ANIMFLOW.json
// curves); the spring is a damped one with damping 1 - Bounce, as the frames show at .1, .3, .5.
const BEZIER = { Ease: [0.425, 0.319, 0.178, 0.981], 'In Out': [0.816, 0.037, 0.184, 0.966], 'In Back': [0.762, -0.313, 0.772, 0.241], 'Out Back': [0.3, 1.1, 0.353, 1.212], 'In Out Back': [0.656, -0.594, 0.287, 1.597], In: [0.869, 0.037, 0.856, 1.006], Out: [0.144, 0.397, 0.297, 1.031] };
function bezier([x1, y1, x2, y2], t) {
  let lo = 0, hi = 1, u = t;
  for (let i = 0; i < 24; i++) {
    u = (lo + hi) / 2;
    const x = 3 * (1 - u) ** 2 * u * x1 + 3 * (1 - u) * u * u * x2 + u ** 3;
    if (x < t) lo = u; else hi = u;
  }
  return 3 * (1 - u) ** 2 * u * y1 + 3 * (1 - u) * u * u * y2 + u ** 3;
}
function spring(bounce, seconds, t) {
  bounce = Number.isFinite(bounce) ? Math.min(1, Math.max(0, bounce)) : 0.3; // a typed Bounce, held to 0..1 as the drag is
  const z = Math.max(0.05, 1 - bounce);
  const w = bounce >= 0.95 ? 6.4 / seconds : 7.4 / (z * seconds);
  const s = t * seconds;
  if (z >= 1) return 1 - Math.exp(-w * s) * (1 + w * s); // Bounce 0: critically damped, no ring
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * s) * (Math.cos(wd * s) + (z * w / wd) * Math.sin(wd * s));
}
// Progress at t, from 0 to 1 of the run; it can pass 1 and come back.
export function curve(a, t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const e = a.ease;
  if (e === 'Linear') return t;
  if (e === 'Spring') return spring(parseFloat(a.bounce ?? 0.3), parseFloat(a.duration) || 0.5, t);
  if (e === 'Custom') { const c = String(a.custom || '0, 0, 1, 1').split(',').map(Number); return c.length === 4 && c.every(Number.isFinite) ? bezier(c, t) : t; }
  return bezier(BEZIER[e] || BEZIER.Out, t);
}
// On Scroll eases the scroll's progress with its own curves, read on the oracle (CAP-T15FRESH.json; Ease and the Back
// eases CAP-T15EASE-*.json, where these four fit every read to .0001).
const SCROLL_BEZIER = { In: [0.214, 0, 0.739, 0], Out: [0.22, 0.597, 0.359, 1], 'In Out': [0.78, 0, 0.22, 1], Ease: [0.4, 0.2, 0.2, 1], 'In Back': [0.36, 0, 0.66, -0.56], 'Out Back': [0.34, 1.56, 0.64, 1], 'In Out Back': [0.68, -0.6, 0.32, 1.6] };
function scrollCurve(a, t) {
  return SCROLL_BEZIER[a.ease] ? bezier(SCROLL_BEZIER[a.ease], t) : curve(a, t);
}
// Custom starts from the ease it leaves, its own four numbers; a Spring or Linear has none and keeps what it had, or 0, 0, 1, 1.
export function customStart(a) {
  const c = (a.trigger === 'scroll' && SCROLL_BEZIER[a.ease]) || BEZIER[a.ease];
  return c ? c.join(', ') : a.custom ?? '0, 0, 1, 1';
}
// A small drawing of an ease for its select: the curve itself.
export function easeGlyph(a) {
  if (a.ease === 'Custom') return '';
  let d = '';
  for (let i = 0; i <= 16; i++) { const t = i / 16; d += `${i ? 'L' : 'M'}${(1 + t * 14).toFixed(1)} ${(13 - Math.max(-0.4, Math.min(1.4, curve({ ...a, duration: '0.5s', bounce: a.bounce ?? 0.3 }, t))) * 9).toFixed(1)}`; }
  return `<svg class="an-eg" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
}

// ---- Poses. Eight strings from a row become numbers, and go between two poses by progress.
function numbers(p) {
  const off = (s) => (String(s).endsWith('%') ? [parseFloat(s), 0] : [0, parseFloat(s)]);
  const [xp, xpx] = off(p[4]), [yp, ypx] = off(p[5]);
  return { o: parseFloat(p[0]) / 100, r: parseFloat(p[1]), sx: parseFloat(p[2]) / 100, sy: parseFloat(p[3]) / 100, xp, xpx, yp, ypx, kx: parseFloat(p[6]), ky: parseFloat(p[7]), tx: 0, ty: 0 };
}
const REST_N = numbers(REST);
const len = (pct, px) => (pct && px ? `calc(${pct}% + ${px}px)` : pct ? `${pct}%` : `${px}px`);
// tx and ty, Tilt's turns about X and Y (anim-tilt.js), show only when there are some, with a little perspective.
const css = (n, base) => ({
  transform: `${base.transform === 'none' ? '' : `${base.transform} `}${n.tx || n.ty ? `perspective(800px) rotateX(${n.tx}deg) rotateY(${n.ty}deg) ` : ''}rotate(${n.r}deg) scale(${n.sx}, ${n.sy}) skewX(${n.kx}deg) skewY(${n.ky}deg)`,
  translate: `${len(n.xp, n.xpx)} ${len(n.yp, n.ypx)}`,
  opacity: String(Math.max(0, Math.min(1, n.o)) * base.opacity),
});
const live = new WeakMap(); // element: { pose, base, raf, timer }
const splits = new WeakMap(); // block: its text split in parts (anim-split.js) while they play
function stateOf(el) {
  let s = live.get(el);
  if (!s) {
    const v = el.ownerDocument.defaultView.getComputedStyle(el);
    s = { pose: REST_N, base: { transform: v.transform, opacity: Number(v.opacity) } };
    live.set(el, s);
  }
  return s;
}
function write(el, s) { const c = css(s.pose, s.base); el.style.transform = c.transform; el.style.translate = c.translate; el.style.opacity = c.opacity; }
function stop(s) { if (s.raf) s.win.cancelAnimationFrame(s.raf); clearTimeout(s.timer); s.raf = s.timer = 0; }
function clear(el) {
  const s = live.get(el);
  if (s) stop(s);
  live.delete(el);
  const sp = splits.get(el);
  if (sp) { splits.delete(el); sp.parts.forEach(clear); sp.undo(); }
  el.style.removeProperty('transform'); el.style.removeProperty('translate'); el.style.removeProperty('opacity');
  el.removeAttribute('data-m-id');
  el.removeAttribute('data-appear-wait');
}
// Go from where the element is to a pose over the row's Duration and Delay.
function morph(el, to, a, ms, then) {
  const s = stateOf(el), from = s.pose, win = el.ownerDocument.defaultView;
  stop(s);
  s.win = win;
  const delay = (parseFloat(a.delay) || 0) * 1000, t0 = win.performance.now() + delay;
  const frame = (now) => {
    // A 0s row still waits out its Delay, then jumps to the end.
    const t = ms > 0 ? (now - t0) / ms : now >= t0 ? 1 : 0, p = curve(a, t), n = {};
    for (const k of Object.keys(from)) n[k] = from[k] + (to[k] - from[k]) * p;
    s.pose = t >= 1 ? to : n;
    write(el, s);
    if (t >= 1) { s.raf = 0; then?.(); return; }
    s.raf = win.requestAnimationFrame(frame);
  };
  s.raf = win.requestAnimationFrame(frame);
}
export const seconds = (a) => { const d = parseFloat(a.duration); return (Number.isFinite(d) ? Math.max(d, 0) : 0.4) * 1000; };
// Split Words or Letters on an On Appear row of a Text block (ours, not read): each part takes the row's Start pose and
// ease in turn, the Stagger (0.01 to 0.5 s) apart, as Apply to section staggers blocks; the block's own box stays still.
// Lines (anim-split-lines.js): the words of one line share a step (sp.at), so the line plays as one.
export const splitStep = (a) => { const v = parseFloat(a.stagger); return Number.isFinite(v) ? Math.min(0.5, Math.max(0.01, v)) : 0.05; };
function splitOf(el, a) {
  const box = a.trigger === 'appear' && ['Words', 'Letters', 'Lines'].includes(a.split) && el.querySelector('.sqs-block-html .sqs-html-content');
  if (!box) return null;
  const sp = splitText(box, a.split);
  if (!sp.parts.length) { sp.undo(); return null; }
  splits.set(el, sp);
  return sp;
}
function poseParts(sp, a) { for (const p of sp.parts) { const s = stateOf(p); s.pose = numbers(a.start || REST); write(p, s); } }
function playSplit(sp, a, then) {
  const step = splitStep(a) / (a.slowmo || 1), base = Math.max(0, parseFloat(a.delay) || 0);
  let left = sp.parts.length;
  sp.play?.();
  poseParts(sp, a);
  sp.parts.forEach((p, i) => morph(p, REST_N, { ...a, delay: `${base + step * (sp.at?.[i] ?? i)}s` }, seconds(a), () => { if (!--left) then(); }));
}
const HOLD = 500; // how long a preview stays at its end (0.3s and 0.5s runs read the same)
const SCROLL_PREVIEW = 1000; // a row's Preview on On Scroll, with no scroll needed

// Preview: to the end, a hold, and back; On Appear from its Start to rest; a Loop one way, Ping
// Pong back too; On Scroll from Start to End; Follow along a path of our own. With the End tab
// open it stays at the End (CAP-T15FOLLOW.json).
export function playPreview(el, a, done, stay) {
  clear(el);
  el.setAttribute('data-m-id', 'm-preview-sequence');
  const s = stateOf(el), end = () => { clear(el); done?.(); };
  if (a.trigger === 'appear' && splitOf(el, a)) { playSplit(splits.get(el), a, end); return; }
  if (a.trigger === 'appear') { s.pose = numbers(a.start); write(el, s); morph(el, REST_N, a, seconds(a), end); return; }
  if (a.trigger === 'scroll') { s.pose = numbers(a.start); write(el, s); morph(el, numbers(a.end), a, SCROLL_PREVIEW, end); return; }
  if (a.trigger === 'loop' && loopRounds(a) !== Infinity) { previewRounds(el, a, loopRounds(a), end); return; } // Repeat (anim-loop-count.js)
  if (a.trigger === 'loop' && waitOf(a) > 0) { previewRounds(el, a, 2, end); return; } // two rounds, to show the wait (loop-wait.js)
  if (a.trigger === 'loop') { morph(el, numbers(a.end), a, seconds(a), a.type === 'Ping Pong' ? () => morph(el, REST_N, a, seconds(a), end) : end); return; }
  if (a.trigger === 'follow') { followPreview(el, a, end); return; }
  if (stay && (a.trigger === 'hover' || a.trigger === 'press')) { morph(el, numbers(a.end), a, seconds(a), end); return; }
  morph(el, numbers(a.end), a, seconds(a), () => { s.timer = setTimeout(() => morph(el, REST_N, a, seconds(a), end), HOLD); });
}
// A Loop with a Repeat count previews that many rounds: the Delay once, a Continuous round from rest each time, its
// Wait between rounds at rest before the next (loop-wait.js).
function previewRounds(el, a, n, end) {
  const s = stateOf(el), ms = seconds(a), b = { ...a, delay: '0s' }, again = () => previewRounds(el, b, n - 1, end);
  const next = () => { if (n <= 1) { end(); return; } s.pose = { ...REST_N }; write(el, s); if (waitOf(a) > 0) s.timer = setTimeout(again, waitOf(a) * 1000); else again(); };
  morph(el, numbers(a.end), a, ms, a.type === 'Ping Pong' ? () => morph(el, REST_N, b, ms, next) : next);
}
// The End, Start or Range tab holds the block in that pose; a Tilt row's Range, turned right by its Max angle.
export function holdPose(el, p, a) {
  clear(el);
  const s = stateOf(el);
  s.pose = a?.trigger === 'follow' && a.motion === 'Tilt' ? tiltPose(a, { x: 0, y: 0, w: 2, h: 2 }, 1, 0) : numbers(p);
  write(el, s);
}
export const releasePose = clear;

// A preset's tile plays its own preset on the square; Grow and Lift reach 1.21 there, not 1.10.
export function playTile(square, a) {
  if (a.trigger === 'follow') return;
  const t = JSON.parse(JSON.stringify(a));
  if (t.end) { t.end[2] = `${parseFloat(t.end[2]) ** 2 / 100}%`; t.end[3] = `${parseFloat(t.end[3]) ** 2 / 100}%`; }
  playPreview(square, t);
}

// The editor's stage square when the mouse comes onto it (CAP-T15STAGE3.json, CAP-T15STAGE6-*.json): every pose's scale is
// squared. Hover and Press go out in 1.5 times the Duration, hold and come back; a Continuous Loop runs out twice in the
// Duration and stays at the End until the mouse leaves, a Ping Pong one out and back once (CAP-T15STAGE7-*.json); On Appear
// and On Scroll go from their Start as their Preview does. followStage draws Follow on the stage from the table below.
// Follow on the stage: a table, not a model. The two agreed reads (CAP-T15STAGE6-FOLLOW.json, CAP-T15STAGE7-FOLLOW6.json), at
// Scale 150% by 150% with every other setting blank (Attract, Block, Smoothing 1, Radius 100%, Bounce 0.5), aligned where each
// starts to move and averaged (within 0.02 where both run): the share of the way from rest to the Range pose, its scale squared
// as on the other triggers, every 100 ms; then at rest. It starts 751 ms after the mouse comes on: the median of 4 reads that
// vary, not a read fact (1230, 692, 672 and 811 ms; the last two in CAP-T15STAGE8-FOLLOW7.json, -FOLLOW8.json). Each read peaks
// about 1484 ms after its start. Inferred: the same table for every other setting and for the other Range fields.
const FOLLOW_P = [0, 0.033, 0.083, 0.13, 0.164, 0.189, 0.214, 0.247, 0.295, 0.36, 0.449, 0.527, 0.592, 0.636, 0.661, 0.67, 0.526, 0.304, 0.105, -0.026, -0.085, -0.089, -0.065, -0.035, -0.009, 0.007, 0.012, 0.012, 0.008, 0.004, 0.001, 0];
function followStage(el, a) {
  const s = stateOf(el), to = a.motion === 'Tilt' ? tiltPose(a, { x: 0, y: 0, w: 2, h: 2 }, 1, 0) : numbers(a.end || REST), win = el.ownerDocument.defaultView;
  stop(s);
  s.win = win;
  const t0 = win.performance.now() + 751, last = FOLLOW_P.length - 1;
  const frame = (now) => {
    const u = (now - t0) / 100, i = Math.floor(u), p = u <= 0 || i >= last ? 0 : FOLLOW_P[i] + (FOLLOW_P[i + 1] - FOLLOW_P[i]) * (u - i), n = {};
    for (const k of Object.keys(REST_N)) n[k] = REST_N[k] + (to[k] - REST_N[k]) * p;
    s.pose = n;
    write(el, s);
    s.raf = i >= last ? 0 : win.requestAnimationFrame(frame);
  };
  s.raf = win.requestAnimationFrame(frame);
}
const squared = (a) => {
  const t = JSON.parse(JSON.stringify(a));
  for (const k of ['start', 'end']) if (t[k]) { t[k][2] = `${parseFloat(t[k][2]) ** 2 / 100}%`; t[k][3] = `${parseFloat(t[k][3]) ** 2 / 100}%`; }
  return t;
};
export function playStage(square, a) {
  if (stageAt.has(square)) return; // a stage being scrolled follows the scroll, not the mouse
  const t = squared(a);
  if (t.trigger === 'follow') { followStage(square, t); return; }
  if (t.trigger === 'hover' || t.trigger === 'press') { playPreview(square, { ...t, duration: `${seconds(t) * 1.5 / 1000}s` }); return; }
  if (t.trigger === 'loop' && t.type !== 'Ping Pong') {
    clear(square);
    const s = stateOf(square), run = (n) => morph(square, numbers(t.end), t, seconds(t), () => { if (n > 1) { s.pose = { ...REST_N }; write(square, s); run(n - 1); } });
    run(2);
    return;
  }
  playPreview(square, t);
}

// The page in preview mode: Hover and Press. A press goes from where the block is to Press's End
// and back to Hover's on release; leaving goes back to rest with the row that took it there.
// live() says when the page answers: the editor only in Preview, the published page always.
// calm (the published page, the export, Preview): a visitor who asks for less motion gets each row's With less motion
// (anim-reduced.js): Nothing keeps only a Stay after press row, at once; Fade plays the fade; Play anyway the row.
export function bindTriggers(doc, rowsOf, live = () => doc.body.classList.contains('is-preview'), calm = null) {
  const states = new WeakMap();
  const less = (a) => { const plan = reducedPlan(a); return plan === 'full' ? a : plan === 'fade' ? fadeRow(a) : a.trigger === 'press' && a.stay ? a : null; };
  const rowsAt = (el) => (calm?.matches ? playing(rowsOf(el.dataset.blockId)).map(less).filter(Boolean) : playing(rowsOf(el.dataset.blockId)));
  const pressOf = (el) => rowsAt(el).find((a) => a.trigger === 'press');
  const go = (el) => {
    const st = states.get(el), rows = rowsAt(el), still = !!calm?.matches;
    const hover = rows.find((a) => a.trigger === 'hover'), press = pressOf(el);
    const quick = (r) => still && reducedPlan(r) === 'still';
    const run = (r) => (quick(r) ? { ...r, delay: '0s' } : r), ms = (r) => (quick(r) ? 0 : seconds(r));
    const a = (pressHeld(st, press) && press) || (st.over && hover);
    if (a) { st.last = a; morph(el, numbers(a.end), run(a), ms(a)); return; }
    if (st.last) { const last = st.last; st.last = null; morph(el, REST_N, run(last), ms(last), () => clear(el)); }
  };
  const on = (type, set) => doc.addEventListener(type, (e) => {
    if (!live()) return;
    const el = e.target.closest?.('.fe-block');
    if (!el || !rowsAt(el).length) return;
    if (/^(pointerover|pointerout|focusin|focusout)$/.test(type) && e.relatedTarget && el.contains(e.relatedTarget)) return;
    if (!states.has(el)) states.set(el, { over: false, down: false, held: false, last: null });
    if (set(states.get(el), e, el) === false) return;
    go(el);
  });
  on('pointerover', (s) => { s.over = true; });
  on('pointerout', (s) => { s.over = false; s.down = false; });
  // A keyboard user Tabbing into or out of the block counts as the pointer coming or going.
  on('focusin', (s) => { s.over = true; });
  on('focusout', (s) => { s.over = false; s.down = false; });
  on('pointerdown', (s, e, el) => { s.down = true; s.over = true; pressFlip(s, el, pressOf(el)); });
  // A finger has no hover: lifting it (or the browser taking it back) leaves, as pointerout does for a mouse,
  // which a touch browser only sends once something else is tapped.
  on('pointerup', (s, e) => { s.down = false; if (e.pointerType === 'touch') s.over = false; });
  on('pointercancel', (s, e) => { if (e.pointerType !== 'touch') return false; s.down = false; s.over = false; });
  // Enter or Space held on a focused block presses it as the mouse does; a held key's repeats don't
  // restart it, and the key still does its own job (no preventDefault).
  const pressKey = (e) => e.key === 'Enter' || e.key === ' ';
  on('keydown', (s, e, el) => { if (!pressKey(e) || e.repeat) return false; s.down = true; s.over = true; pressFlip(s, el, pressOf(el)); });
  on('keyup', (s, e) => { if (!pressKey(e)) return false; s.down = false; });
}

// ---- The page in preview mode: Loop, On Appear and On Scroll (parity/findings/CAP-T15TRIGGERS.json).
// A row watches a box where it sits before any transform: its block's, or its section's. Screen
// percents count up from the bottom of the frame.
const SHARE = { Top: 0, Middle: 0.5, Bottom: 1 };
const pct = (s) => (parseFloat(s) || 0) / 100;
function watched(el, a) {
  const box = a.when === 'Section' ? el.closest('section') || el : el;
  let top = 0;
  for (let e = box; e; e = e.offsetParent) top += e.offsetTop;
  return { top, h: box.offsetHeight, w: box.offsetWidth, self: box === el };
}
// Where On Appear plays: from the first scroll where its edge (Start's Offset Y moves it; scale
// and rotate do not) has passed its line, while the box, moved by all of Start, is in the frame.
// So a line below the frame waits for the box to come in, a box of no height shows only at its
// middle, and a Bottom that passes after that middle has gone never plays (CAP-T15FRESH2.json).
const rad = (v) => (v * Math.PI) / 180;
function startMatrix(n) {
  const mul = ([a, b, c, d], [e, f, g, h]) => [a * e + c * f, b * e + d * f, a * g + c * h, b * g + d * h];
  return [[Math.cos(rad(n.r)), Math.sin(rad(n.r)), -Math.sin(rad(n.r)), Math.cos(rad(n.r))], [n.sx, 0, 0, n.sy], [1, 0, Math.tan(rad(n.kx)), 1], [1, Math.tan(rad(n.ky)), 0, 1]].reduce(mul);
}
export function appearSpan({ top, h, w = 0, self }, a, view) {
  const n = numbers(a.start), dy = self ? n.ypx + (n.yp * h) / 100 : 0;
  const line = top + dy + h * (SHARE[a.edge] ?? 0) - view * (1 - pct(a.screen));
  const [, b, , d] = self ? startMatrix(n) : [1, 0, 0, 1];
  const mid = top + dy + h / 2, half = (Math.abs(b) * w) / 2 + (Math.abs(d) * h) / 2;
  const from = Math.max(line, mid - half - view), to = mid + half;
  return from <= to ? [from, to] : null;
}
export const appearAt = (box, a, view) => appearSpan(box, a, view)?.[0] ?? Infinity;
// The scroll where On Scroll starts and ends.
export function scrollSpan({ top, h }, a, view) {
  if (a.action === 'Passes') {
    const at = (edge, passes) => top + h * (SHARE[edge] ?? 0) - view * (1 - pct(passes));
    return [at(a.startEdge, a.startPasses), at(a.endEdge, a.endPasses)];
  }
  const custom = a.action === 'Custom', hi = custom ? view * pct(a.topInset) : 0, lo = view - (custom ? view * pct(a.bottomInset) : 0);
  const fits = h <= lo - hi, inFull = fits ? top + h - lo : top - hi, outFull = fits ? top - hi : top + h - lo;
  const spans = {
    Cover: [top - lo, top + h - hi],
    Contain: [inFull, outFull],
    Entry: [top - lo, inFull],
    Exit: [outFull, top + h - hi],
    'Entry Crossing': [top - lo, top + h - lo],
    'Exit Crossing': [top - hi, top + h - hi],
  };
  const within = (name, p) => { const [x, y] = spans[name] || spans.Cover; return x + (y - x) * pct(p); };
  if (custom) return [within(a.startCross, a.startPasses), within(a.endCross, a.endPasses)];
  // Enters and Leaves are the crossing ranges: a block taller than the view and a section show it.
  const name = { Enters: 'Entry Crossing', Leaves: 'Exit Crossing' }[a.action] || 'Cover';
  return [within(name, a.startPasses), within(name, a.endPasses)];
}
export function scrollProgress(a, y, [from, to]) {
  const p = to > from ? (y - from) / (to - from) : y >= to ? 1 : 0;
  if (p <= 0) return 0;
  const n = parseFloat(a.iterations) || 1;
  // At the end it holds where the last run stopped, as CSS does: 1.5 runs end half way.
  if (p >= 1) return n % 1 ? scrollCurve(a, n % 1) : 1;
  return scrollCurve(a, (p * n) % 1);
}
// On Scroll in the editor (ours, not read: the oracle's needs the page): the wheel or a drag over the stage moves a progress
// from 0 at the top to 1 at the end, and the square takes the row's pose there, eased and repeated as on the page, its
// scale squared as playStage's. restStage puts it back at rest and the progress at 0.
const stageAt = new WeakMap(); // stage square: progress
export function scrubStage(square, a, by) {
  const p = Math.min(1, Math.max(0, (stageAt.get(square) ?? 0) + by)), t = squared(a), s = stateOf(square);
  stop(s);
  stageAt.set(square, p);
  square.setAttribute('data-m-id', 'm-scroll-preview');
  s.pose = between(numbers(t.start || REST), numbers(t.end || REST), scrollProgress(t, p, [0, 1]));
  write(square, s);
  return p;
}
export function restStage(square) { stageAt.delete(square); clear(square); }
const between = (from, to, p) => Object.fromEntries(Object.keys(from).map((k) => [k, from[k] + (to[k] - from[k]) * p]));
// The editor's scrub bar on On Hover, On Press, Loop and On Appear (ours, not read): the square at a time of the row, from
// the start of its Delay to the end of its Duration, on its ease, its scale squared as playStage's. On Appear goes from its
// Start to rest, the others from rest to their End. Nothing is stored. timedSpan is that run in seconds.
export const timedSpan = (a) => Math.round((Math.max(0, parseFloat(a.delay) || 0) + seconds(a) / 1000) * 100) / 100;
function timedPose(t, sec) {
  const d = Math.max(0, parseFloat(t.delay) || 0), ms = seconds(t), u = sec < d ? 0 : ms > 0 ? ((sec - d) * 1000) / ms : 1, p = curve(t, u);
  const [from, to] = t.trigger === 'appear' ? [numbers(t.start || REST), REST_N] : [REST_N, numbers(t.end || REST)];
  return p === 0 ? { ...from } : p === 1 ? { ...to } : between(from, to, p);
}
export function scrubTimed(square, a, sec) {
  const s = stateOf(square);
  stop(s);
  stageAt.set(square, sec); // the mouse coming onto the stage leaves it where the bar put it
  square.setAttribute('data-m-id', 'm-scrub-preview');
  s.pose = timedPose(squared(a), sec);
  write(square, s);
}
// Space on the bar plays the row on from there (from the start when it is at the end); tick hears each time.
export function playTimedFrom(square, a, sec, tick) {
  const span = timedSpan(a), win = square.ownerDocument.defaultView, from = sec >= span ? 0 : sec, t0 = win.performance.now() - from * 1000;
  const frame = (now) => {
    const at = Math.min(span, (now - t0) / 1000);
    scrubTimed(square, a, at);
    tick?.(at);
    const s = stateOf(square);
    s.win = win;
    if (at < span) s.raf = win.requestAnimationFrame(frame);
  };
  frame(win.performance.now());
}
// Continuous starts over; Ping Pong runs to its End and back, each way one Duration; a Wait between rounds rests after each.
// pause and resume hold it where it is: the time it was held is left out of its clock.
function runLoop(el, a) {
  const s = stateOf(el), win = el.ownerDocument.defaultView, end = numbers(a.end), ms = seconds(a), both = a.type === 'Ping Pong';
  const wait = parseFloat(a.delay) || 0;
  let t0 = win.performance.now() + wait * 1000, held = 0;
  s.win = win;
  const frame = (now) => {
    // Its Repeat played out (anim-loop-count.js), it holds at Rest or its End pose.
    if (loopFinished(a, (now - t0) / 1000 + wait)) { s.pose = a.endAt === 'End pose' ? { ...end } : { ...REST_N }; write(el, s); s.raf = 0; return; }
    // A 0s Loop holds its End.
    const e = (now - t0) / 1000, u = waitOf(a) > 0 ? (e % roundLength(a)) * 1000 : now - t0, t = (u / Math.max(ms, 1)) % (both ? 2 : 1);
    if (now >= t0) { s.pose = inWait(a, e + wait) ? { ...REST_N } : ms <= 0 ? { ...end } : t < 1 ? between(REST_N, end, curve(a, t)) : between(end, REST_N, curve(a, t - 1)); write(el, s); }
    s.raf = win.requestAnimationFrame(frame);
  };
  s.raf = win.requestAnimationFrame(frame);
  return {
    pause() { if (held) return; held = win.performance.now(); stop(s); },
    resume() { if (!held) return; t0 += win.performance.now() - held; held = 0; s.raf = win.requestAnimationFrame(frame); },
  };
}
// ---- Follow (CAP-T15FOLLOW.json). The mouse's place from the box's centre sets a pose. Attract
// grows with the distance, Repel fades with it and pushes away; past the radius there is no pose.
export function followPose(a, dx, dy, R, away = [1, 0]) {
  const d = Math.hypot(dx, dy);
  if (d >= R) return null;
  const end = numbers(a.end), repel = a.motion === 'Repel', v = repel ? 1 - d / R : d / R;
  const ux = d ? dx / d : away[0], uy = d ? dy / d : away[1];
  const ax = repel ? v * ux : dx / R, ay = repel ? v * uy : dy / R, push = repel ? -1 : 1;
  return {
    o: 1 + (end.o - 1) * v, r: end.r * (ax - ay), sx: 1 + (end.sx - 1) * v, sy: 1 + (end.sy - 1) * v,
    kx: end.kx * ax, ky: end.ky * ay,
    xp: end.xp * ax * push, xpx: end.xpx * ax * push, yp: end.yp * ay * push, ypx: end.ypx * ay * push, tx: 0, ty: 0,
  };
}
// Tilt (anim-tilt.js): the pointer at (x, y) on the page over the box b turns the block about X and Y, the rest at rest;
// off the box, null.
function tiltPose(a, b, x, y) {
  const t = tiltAt({ left: b.x - b.w / 2, top: b.y - b.h / 2, width: b.w, height: b.h }, x, y, tiltMax(a));
  return t ? { ...REST_N, tx: t.rx, ty: t.ry } : null;
}
// How a block chases that pose: a spring that ticks at 24 Hz, drawn on a straight line between its ticks
// (CAP-T15CHASE.json, 30 of 32 unseen traces). Each tick: v = b * v + k * (to - x), x = x + v, with
// wdt = 1.0066 - 0.7589 * Smoothing, k = wdt^2 and b = 1 - 2 * (1 - Bounce) * wdt. Inferred, not read: at a
// Smoothing so low and a Bounce so low that this tick would grow without end (k + 2 - 2b at 4 or more: under
// Smoothing .24 at Bounce 0), wdt is held where k + 2 - 2b is 3.6 (under Smoothing .33 at Bounce 0, under .25
// at .1), so the block still comes to rest. No setting read is held.
const FOLLOW_TICK = 1000 / 24, FOLLOW_WDT = [1.0066, 0.7589];
export function followSpring(a) {
  const s = Math.min(1, Math.max(0, parseFloat(a.smoothing) || 0)), z = 1 - Math.min(1, Math.max(0, parseFloat(a.bounce) || 0));
  const w = Math.min(FOLLOW_WDT[0] - FOLLOW_WDT[1] * s, Math.sqrt(4 * z * z + 3.6) - 2 * z);
  return { k: w * w, b: 1 - 2 * z * w };
}
export function chaser(el, a) {
  const s = stateOf(el), win = el.ownerDocument.defaultView, { k, b } = followSpring(a);
  let to = REST_N, vel = {}, from = null, next = null, t0 = 0, n = 0;
  s.win = win;
  // One tick: the drawn line goes from the tick just reached to the one after it.
  const step = () => {
    from = next; next = {};
    for (const key of Object.keys(to)) { vel[key] = b * (vel[key] || 0) + k * (to[key] - from[key]); next[key] = from[key] + vel[key]; }
  };
  const tick = (now) => {
    if (!next) { next = { ...s.pose }; t0 = now; n = 0; step(); } // tick 0 is the first frame after the aim
    for (let i = 0; i < 24 && now - t0 >= (n + 1) * FOLLOW_TICK; i++) { n++; step(); }
    if (now - t0 >= (n + 1) * FOLLOW_TICK) t0 = now - n * FOLLOW_TICK; // a stall of over a second: go on from here
    const f = Math.min(1, (now - t0 - n * FOLLOW_TICK) / FOLLOW_TICK), p = {};
    let moving = false;
    for (const key of Object.keys(to)) {
      p[key] = from[key] + (next[key] - from[key]) * f;
      if (Math.abs(to[key] - from[key]) > 0.001 || Math.abs(to[key] - next[key]) > 0.001 || Math.abs(vel[key]) > 0.001) moving = true;
    }
    s.pose = moving ? p : to;
    write(el, s);
    s.raf = moving ? win.requestAnimationFrame(tick) : 0;
    if (!moving) { vel = {}; next = null; }
  };
  const start = () => { if (!s.raf) { next = null; s.raf = win.requestAnimationFrame(tick); } };
  return {
    aim(p) { to = p; start(); },
    pause() { stop(s); },
    resume: start,
  };
}
function followBox(el, a) {
  const box = a.on === 'Section' ? el.closest('section') || el : el;
  let top = 0, left = 0;
  for (let e = box; e; e = e.offsetParent) { top += e.offsetTop; left += e.offsetLeft; }
  const w = box.offsetWidth, h = box.offsetHeight;
  return { x: left + w / 2, y: top + h / 2, w, h, R: (pct(a.radius) * Math.hypot(w, h)) / 2 };
}
// Preview has no mouse: an imagined one goes round and out from the centre, and the block ends at rest.
const PATH_MS = 1650, PATH_TURN = 1330, PATH_OUT = 0.27;
function followPreview(el, a, end) {
  const { R, w, h } = followBox(el, a), c = chaser(el, a), win = el.ownerDocument.defaultView, s = stateOf(el), t0 = win.performance.now();
  const step = (now) => {
    const t = now - t0;
    if (t >= PATH_MS) { end(); return; }
    const out = (PATH_OUT * R * t) / 1000, turn = (2 * Math.PI * t) / PATH_TURN;
    const dx = out * Math.cos(turn), dy = out * Math.sin(turn);
    c.aim((a.motion === 'Tilt' ? tiltPose(a, { x: 0, y: 0, w, h }, dx, dy) : followPose(a, dx, dy, R)) || REST_N);
    s.timer = setTimeout(() => step(win.performance.now()), 16);
  };
  step(t0);
}
let motion = null;
const LOOP_KIT = loopSeenKit(); // the built-ins a Loop's observer leans on, read once (anim-loop-seen.js)
export function stopPageMotion() {
  if (!motion) return;
  motion.off();
  motion.els.forEach(clear);
  motion = null;
}
// The published page passes calm: a visitor who asked for less motion gets each row's With less motion (anim-reduced.js):
// Nothing keeps the block at rest, Fade plays a plain fade, Play anyway the row. Preview passes less when the browser asks
// for less motion or Shift was held on its button.
// On the published page (calm) Loop and Follow also rest while the tab is hidden and go on from where they were,
// and a Loop rests while its block is off screen: it goes on only when the tab shows and the block is in view.
export function startPageMotion(doc, rowsOf, { calm = false, less = false } = {}) {
  stopPageMotion();
  const win = doc.defaultView, els = new Set(), appear = [], scroll = [], follow = [], loops = [];
  const still = less || (calm && !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  for (const el of doc.querySelectorAll('.fe-block')) {
    const rows = playing(rowsOf(el.dataset.blockId));
    const row = (t) => rows.find((a) => a.trigger === t);
    let a = row('scroll') || row('appear') || row('loop') || row('follow');
    const plan = a && still ? reducedPlan(a) : 'full';
    if (!a || plan === 'still' || (plan === 'fade' && a.trigger === 'follow')) continue; // Follow has no fade: it rests
    if (plan === 'fade') a = fadeRow(a);
    els.add(el);
    if (a.trigger === 'follow') { follow.push({ el, a, c: chaser(el, a), away: [1, 0] }); continue; }
    if (a.trigger === 'loop') { loops.push({ el, a, r: runLoop(el, a), off: false }); continue; }
    const sp = splitOf(el, a); // Split: the parts wait in the Start pose, not the block
    (a.trigger === 'appear' ? appear : scroll).push({ el, a, sp, from: numbers(a.start), to: a.trigger === 'scroll' ? numbers(a.end) : REST_N });
    if (sp) poseParts(sp, a); else { const s = stateOf(el); s.pose = numbers(a.start); write(el, s); }
    // Marked while it waits: a printed page shows it at rest (site.css @media print).
    if (a.trigger === 'appear') el.setAttribute('data-appear-wait', '');
  }
  const check = () => {
    const y = win.scrollY, view = win.innerHeight;
    for (const r of scroll) { const s = stateOf(r.el); s.pose = between(r.from, r.to, scrollProgress(r.a, y, scrollSpan(watched(r.el, r.a), r.a, view))); write(r.el, s); }
    for (const r of appear) {
      const span = appearSpan(watched(r.el, r.a), r.a, view);
      if (r.done || !span || y < span[0] || y > span[1]) continue;
      r.done = true;
      if (r.sp) playSplit(r.sp, r.a, () => clear(r.el));
      else morph(r.el, REST_N, r.a, seconds(r.a), () => clear(r.el));
    }
  };
  const moved = (e) => {
    if (calm && doc.hidden) return;
    for (const r of follow) {
      const b = followBox(r.el, r.a), dx = e.clientX + win.scrollX - b.x, dy = e.clientY + win.scrollY - b.y, d = Math.hypot(dx, dy);
      if (r.a.motion === 'Tilt') { r.c.aim(tiltPose(r.a, b, b.x + dx, b.y + dy) || REST_N); continue; } // off the box it goes back
      if (d) r.away = [dx / d, dy / d];
      const p = followPose(r.a, dx, dy, b.R, r.away);
      if (p) r.c.aim(p);
      else if (r.a.snap) r.c.aim(REST_N);
    }
  };
  win.addEventListener('scroll', check, { passive: true });
  win.addEventListener('resize', check);
  // A finger tilts only while it is down: lifted or taken by a scroll, the block goes back.
  const lifted = (e) => { if (e.pointerType !== 'mouse') for (const r of follow) if (r.a.motion === 'Tilt') r.c.aim(REST_N); };
  if (follow.length) { doc.addEventListener('pointermove', moved); doc.addEventListener('pointerup', lifted); doc.addEventListener('pointercancel', lifted); }
  // A Loop with Pause on hover holds under the pointer or the focus; the published page's Pause motion holds them all (anim-loop-pause.js).
  const page = calm && (!still || loops.length) ? motionButton(doc, loops, () => shown()) : { paused: false, remove() {} };
  const shown = () => {
    for (const l of loops) if (doc.hidden || l.off || l.held || page.paused) l.r.pause(); else l.r.resume();
    for (const f of follow) if (doc.hidden) f.c.pause(); else f.c.resume();
  };
  const unhold = holdLoops(loops, shown);
  if (page.paused) shown();
  let seen = null;
  if (calm) {
    doc.addEventListener('visibilitychange', shown);
    if (doc.hidden) shown();
    if (loops.length && win.IntersectionObserver) {
      const loopOf = loopSeen(loops, LOOP_KIT); // loops.find((x) => x.el === e.target), from a table (anim-loop-seen.js)
      seen = new win.IntersectionObserver((entries) => {
        for (const e of entries) { const l = loopOf(e); if (l) l.off = !e.isIntersecting; }
        shown();
      });
      for (const l of loops) seen.observe(l.el);
    }
  }
  check();
  motion = { els, off: () => { win.removeEventListener('scroll', check); win.removeEventListener('resize', check); doc.removeEventListener('pointermove', moved); doc.removeEventListener('pointerup', lifted); doc.removeEventListener('pointercancel', lifted); doc.removeEventListener('visibilitychange', shown); seen?.disconnect(); unhold(); page.remove(); } };
}
// The same motion for an exported .html file: the player above as one script, from its own source.
// It defines rowOn, bindTriggers and startPageMotion where it runs.
export const MOTION_SCRIPT = [
  `const REST = ${JSON.stringify(REST)}, BEZIER = ${JSON.stringify(BEZIER)}, SCROLL_BEZIER = ${JSON.stringify(SCROLL_BEZIER)};`,
  `const SHARE = ${JSON.stringify(SHARE)}, FOLLOW_TICK = ${FOLLOW_TICK}, FOLLOW_WDT = ${JSON.stringify(FOLLOW_WDT)};`,
  `const len = ${len}, css = ${css}, pct = ${pct}, rad = ${rad}, between = ${between}, seconds = ${seconds}, splitStep = ${splitStep};`,
  ...[rowOn, playing, bezier, spring, curve, scrollCurve, numbers, stateOf, write, stop, clear, morph, watched, startMatrix, appearSpan,
    scrollSpan, scrollProgress, reducedPlan, fadeRow, lineGroups, splitLines, splitText, splitOf, poseParts, playSplit, runLoop, loopRounds, loopRoundsDone, loopFinished, waitOf, roundLength, inWait, holdLoops, motionButton, followPose, tiltAt, tiltMax, tiltPose, followSpring, chaser, followBox, stopPageMotion, startPageMotion, pressFlip, pressHeld, bindTriggers].map(String),
  'const REST_N = numbers(REST), live = new WeakMap(), splits = new WeakMap();',
  'let motion = null;',
  LOOP_SEEN_SCRIPT, // loopSeenKit, loopSeen and LOOP_KIT, as text (anim-loop-seen.js)
].join('\n');
