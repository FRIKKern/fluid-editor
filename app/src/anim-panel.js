// The Animation tab of the block Edit panel (T15, parity/findings/ANIMFLOW.json): the list of
// triggers, the picker with its trigger menu and six presets, and the editor with its tabs. Boxes
// as measured on a 320 by 500 panel. Icons are our own (O2).
import { TRIGGERS, triggerName, PRESETS, TABS, OPTIONS, poseKey, hasPoseNote, rowDetail, defaultOf, easeGlyph, REST, commas, scrubStage, restStage, timedSpan, scrubTimed, playTimedFrom } from './animations.js';
import { escapeHtml as esc } from './render.js';
import { reducedPlan } from './anim-reduced.js';
import { easeGraphHtml } from './anim-ease.js';
import { loopCountRows } from './anim-loop-count.js';
import { savedPresets } from './anim-presets.js';
import { rowName } from './anim-name.js';
import { scaleLinkHtml } from './scale-link.js'; import { speedChipHtml } from './anim-slowmo.js';
import { ghostsHtml, ghostLabel, ghostSwitchHtml, ghostRowHtml } from './anim-ghost.js';

const svg = (d, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONS = {
  hover: '<circle cx="11" cy="11" r="7" stroke-dasharray="1.5 2.6"/><path d="M12 12l7 3-3 1-1 3z" fill="currentColor"/>',
  press: '<circle cx="11" cy="11" r="7"/><circle cx="11" cy="11" r="3.2"/><path d="M13 13l7 3-3 1-1 3z" fill="currentColor"/>',
  loop: '<path d="M19 12a7 7 0 1 1-2.2-5.1"/><path d="M19 3v4h-4"/>',
  scroll: '<rect x="7.5" y="4" width="9" height="16" rx="4.5"/><path d="M12 8v3"/>',
  appear: '<rect x="5" y="8" width="8" height="8"/><circle cx="15.5" cy="8.5" r="3.5"/><path d="M4 20h16" stroke-dasharray="1.5 2.4"/>',
  follow: '<path d="M4 4l7 3-3 1-1 3z" fill="currentColor"/><path d="M12 12a6 6 0 1 1-1 7"/><path d="M11 15v4h4"/>',
};
const BACK = `<button type="button" class="an-back" data-anim="back" aria-label="Back">${svg('<path d="M15 5l-7 7 7 7"/>', 22)}</button>`;
const CHEVRON = '<svg class="an-chev" width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M1.5 1.5L6 6l4.5-4.5"/></svg>';
const PAUSE = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="6" cy="6" r="4.75"/><path d="M4.9 4.4v3.2M7.1 4.4v3.2"/></svg>';
const CLOCK = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="6" r="4.6"/><path d="M6 3.2V6l1.8 1.1"/></svg>';
const SLIDERS = svg('<path d="M4 7h9M18 7h2M4 12h2M11 12h9M4 17h9M18 17h2"/><circle cx="15.5" cy="7" r="2.3"/><circle cx="8.5" cy="12" r="2.3"/><circle cx="15.5" cy="17" r="2.3"/>');

// A row's eye switches it off and on (one undo step each): an off row keeps its values, shows faded
// with its eye crossed, and plays nowhere (animations.js playing).
const EYE = '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>';
const EYE_OFF = `${EYE}<path d="M4 4l16 16"/>`;
// The list: Triggers, its two buttons, and a row for each animation. On a phone a row has no
// actions menu and the list none; its button is wider (ANIMFLOW.json phone). Add is off there, and
// an empty list says nothing (CAP-L6ANIMPHONE.json). rows are by model index; order is how they show, own marks a row with phone values, by a
// dotted line under its icon. A delay shows left of the time.
export function animListHtml(rows, phone, { order = rows.map((_, i) => i), own = [] } = {}) {
  const head = `<div class="an-row"><span class="an-title">Triggers</span><span class="an-actions">${phone ? '' : `<button type="button" class="an-icon" data-anim="listacts" aria-label="Animation list actions">${svg('<circle cx="5" cy="12" r=".8" fill="currentColor"/><circle cx="12" cy="12" r=".8" fill="currentColor"/><circle cx="19" cy="12" r=".8" fill="currentColor"/>')}</button>`}<button type="button" class="an-icon" data-anim="add" aria-label="Add a new animation"${phone ? ' disabled' : ''}>${svg('<path d="M12 5v14M5 12h14"/>')}</button></span></div>`;
  if (!rows.length && phone) return `<div class="an-view an-list is-phone">${head}</div>`;
  if (!rows.length) return `<div class="an-view an-list">${head}<button type="button" class="an-empty" data-anim="add" aria-label="Press + to get startedUse a preset or customize"><strong>Press + to get started</strong><span>Use a preset or customize</span></button></div>`;
  return `<div class="an-view an-list${phone ? ' is-phone' : ''}">${head}${order.map((i) => {
    const a = rows[i];
    const detail = rowDetail(a), timed = a.trigger !== 'scroll' && a.trigger !== 'follow';
    return `<div class="an-item${a.off ? ' is-off' : ''}"><span class="an-ico${own[i] ? ' is-own' : ''}" aria-hidden="true">${svg(ICONS[a.trigger])}</span><button type="button" class="an-icon an-eye" data-anim="eye" data-i="${i}" aria-label="${a.off ? 'Turn animation on' : 'Turn animation off'}" aria-pressed="${!!a.off}">${svg(a.off ? EYE_OFF : EYE)}</button><button type="button" class="an-open" data-anim="open" data-i="${i}"><span class="an-name">${esc(rowName(a))}${a.name ? `<small class="an-trig">${triggerName(a.trigger)}</small>` : ''}${lessMark(a)}</span><span class="an-sub">${timed && parseFloat(a.delay) ? `${PAUSE}${esc(a.delay)}<i class="an-gap"></i>` : ''}${timed ? CLOCK : ''}${esc(detail)}</span></button><button type="button" class="an-icon an-rm" data-anim="remove" data-i="${i}" aria-label="Remove animation">${svg('<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>')}</button>${phone ? '' : `<button type="button" class="an-icon an-ra" data-anim="rowacts" data-i="${i}" aria-label="Animation actions">${svg('<circle cx="5" cy="12" r=".8" fill="currentColor"/><circle cx="12" cy="12" r=".8" fill="currentColor"/><circle cx="19" cy="12" r=".8" fill="currentColor"/>')}</button>`}<button type="button" class="an-icon an-pv" data-anim="play" data-i="${i}" aria-label="Preview animation"${a.trigger === 'follow' ? ' data-unbuilt disabled' : a.off ? ' disabled' : ''}><svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path d="M1 1l8 5-8 5z" fill="currentColor"/></svg></button></div>`;
  }).join('')}</div>`;
}

// With less motion (anim-reduced.js): its row ends every Timing tab, outside the rows read on the oracle; a list row whose choice is not its trigger's own
// rule shows a small mark after its name.
const LESS = { still: 'Nothing', fade: 'Fade', full: 'Play anyway' };
const lessMark = (a) => (reducedPlan(a) === reducedPlan({ trigger: a.trigger }) ? '' : `<i class="an-less" title="With less motion: ${LESS[reducedPlan(a)]}" aria-label="With less motion: ${LESS[reducedPlan(a)]}"></i>`);

// The copy and paste menu of the list (mode 'list') or of one row (mode 'row'). Only a row has
// Duplicate animation, which puts a copy of it right after it, and Apply to section (ours), which asks for a Stagger first.
export function animClipMenuHtml(mode, hasClip) {
  const one = mode === 'row' ? ' animation' : ' animations';
  return `<button type="button" role="option" data-an-clip="copy">Copy${one}</button><button type="button" role="option" data-an-clip="paste"${hasClip ? '' : ' disabled'}>Paste${one}</button>${mode === 'row' ? '<button type="button" role="option" data-an-clip="duplicate">Duplicate animation</button><button type="button" role="option" data-an-clip="section">Apply to section</button>' : ''}`;
}
// Apply to section's small box: the Stagger between blocks, 0 to 2 s, 0.1 s to start with.
export const STAGGER = { min: 0, max: 2, start: 0.1 };
export function animStaggerHtml(v = STAGGER.start) {
  return `<label class="an-stagger"><span>Stagger</span><input type="number" data-an-stagger min="${STAGGER.min}" max="${STAGGER.max}" step="0.05" value="${v}" aria-label="Stagger in seconds"><span>s</span></label><button type="button" data-an-clip="section-go">Apply</button>`;
}
export const staggerOf = (raw) => { const v = parseFloat(raw); return Number.isFinite(v) ? Math.min(STAGGER.max, Math.max(STAGGER.min, v)) : STAGGER.start; };

// The picker. The Custom tile comes only with a row that left its preset; the Edit button shows
// on the chosen tile.
export function animPickerHtml(trigger, row, menu) {
  const on = row && row.trigger === trigger ? row.preset : null;
  const gear = `<button type="button" class="an-gear" data-anim="gear" aria-label="Edit" title="Edit">${SLIDERS}</button>`;
  const tile = (id, name, wide) => `<label class="an-tile${wide ? ' is-wide' : ''}${on === id ? ' is-on' : ''}" data-anim-tile="${id}"><input type="radio" name="an-tile" value="${id}"${on === id ? ' checked' : ''}><span class="an-sq"></span><span class="an-tname">${name}</span>${on === id ? gear : ''}</label>`;
  return `<div class="an-view an-picker">${BACK}<div class="an-head">Trigger</div>
    <button type="button" class="an-combo" role="combobox" aria-haspopup="listbox" aria-expanded="${!!menu}" data-anim="menu"><span class="an-combo-ico" aria-hidden="true">${svg(ICONS[trigger], 18)}</span><span>${triggerName(trigger)}</span>${CHEVRON}</button>
    ${menu ? `<div class="an-menu" role="listbox">${TRIGGERS.map(([t, n]) => `<button type="button" role="option" class="an-mopt${t === trigger ? ' is-on' : ''}" data-anim="trigger" data-v="${t}" aria-selected="${t === trigger}">${svg(ICONS[t])}<span>${n}</span></button>`).join('')}</div>` : ''}
    <div class="an-tiles">${on === 'custom' ? tile('custom', 'Custom', true) : ''}${PRESETS[trigger].map((p) => tile(p.id, p.name)).join('')}</div>${savedHtml(trigger)}
    <div class="an-foot"><button type="button" class="an-footbtn" data-anim="blank">Start blank</button></div></div>`;
}

// The Saved group (ours, not read): the presets saved for this trigger (anim-presets.js), each a tile that plays on hover and
// makes a row on a press, as the six do, with a small Remove; Delete on the focused tile removes it too.
const DEL = svg('<path d="M7 7l10 10M17 7L7 17"/>', 14);
function savedHtml(trigger) {
  const saved = savedPresets.list(trigger);
  if (!saved.length) return '';
  return `<div class="an-shead">Saved</div><div class="an-tiles an-saved">${saved.map((p) => `<label class="an-tile is-saved" data-anim-tile="${esc(p.id)}" data-saved><input type="radio" name="an-tile" value="${esc(p.id)}" aria-label="${esc(p.name)}"><span class="an-sq"></span><span class="an-tname">${esc(p.name)}</span><button type="button" class="an-tdel" data-anim="unsave" data-v="${esc(p.id)}" aria-label="Remove ${esc(p.name)}" title="Remove">${DEL}</button></label>`).join('')}</div>`;
}

// Edge hit regions take a drag (top, bottom, left 11, right 44); a click on them does nothing.
export const HITS = '<button type="button" class="sc-hit sc-t" tabindex="-1" aria-hidden="true"></button><button type="button" class="sc-hit sc-b" tabindex="-1" aria-hidden="true"></button><button type="button" class="sc-hit sc-l" tabindex="-1" aria-hidden="true"></button><button type="button" class="sc-hit sc-r" tabindex="-1" aria-hidden="true"></button>';
export const resetBtn = (attrs, on) => `<button type="button" class="sc-reset${on ? ' is-on' : ''}" ${attrs} aria-label="Reset to default value" tabindex="-1"><svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7.5 7.5l7 7M14.5 7.5l-7 7"/></svg></button>`;
// A field's parts, as read (CAP-T6FIELDS.json): <> on hover and focus, and a bar that shows only in a drag.
export const ARROWS = '<span class="sc-arrows" aria-hidden="true"><svg width="22" height="28" viewBox="0 0 22 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 10L5 14l3.5 4M13.5 10L17 14l-3.5 4"/></svg></span>';
export const barAt = (v, [lo, hi]) => (Math.min(1, Math.max(0, (parseFloat(v) - lo) / (hi - lo))) - 1) * 100;
export const barHtml = (v, range) => `<span class="sc-bar" aria-hidden="true"><i style="transform:translateX(${barAt(v, range)}%)"></i></span>`;
// The bar's range for each of the eight values, in the order of REST. Scale, Offset and Skew fit their reads; typed values go past them.
export const POSE_RANGE = [[0, 100], [-360, 360], [0, 200], [0, 200], [-1000, 1000], [-1000, 1000], [-60, 60], [-60, 60]];

const field = (key, value, reset, extra = '', label = '') => {
  const pose = /:(\d)/.exec(key);
  return `<span class="an-box sc-box${extra}" data-field="${key}">${pose ? barHtml(value, POSE_RANGE[pose[1]]) : ''}<input type="text" data-afield="${key}" aria-label="${esc(label)}" value="${esc(commas(value))}" autocomplete="off" spellcheck="false">${HITS}${extra.includes('is-axis') ? `<b class="an-axis">${key.endsWith('X') ? 'X' : 'Y'}</b>` : ARROWS}${resetBtn(`data-anim="reset" data-key="${key}"`, reset)}</span>`;
};
const line = (label, control) => `<div class="an-f"><span class="an-l">${label}</span>${control}</div>`;
const select = (key, value, glyph = '') => `<button type="button" class="an-sel" data-anim="sel" data-key="${key}" aria-haspopup="listbox">${glyph}<span>${esc(value)}</span>${CHEVRON}</button>`;

const POSE_ROWS = [['Opacity', 0], ['Rotate', 1], ['Scale', 2, 3], ['Offset', 4, 5], ['Skew', 6, 7]];
function poseHtml(a, key, linked = false) {
  const p = a[key] || REST;
  const one = (l, i, axis) => field(`${key}:${i}${axis || ''}`, p[i], p[i] !== REST[i], axis ? ' is-axis' : '', axis ? `${l} ${axis}` : l);
  return POSE_ROWS.map(([l, i, j]) => `<div class="an-f an-p"><span class="an-l">${l}</span><span class="an-pv-row${j ? ' is-pair' : ''}">${j ? one(l, i, 'X') + (i === 2 ? scaleLinkHtml('pose', linked) : '') + one(l, j, 'Y') : one(l, i)}</span></div>`).join('')
    + (hasPoseNote(a.trigger) ? '<p class="an-note">Values are relative to design settings</p>' : '');
}
// A Tilt row's Range tab (anim-tilt.js): its Max angle, 2 to 30 degrees, 10 to start.
const tiltHtml = (a) => timingField({ ...a, max: a.max ?? defaultOf(a, 'max') }, 'Max angle', 'max');
function timingField(a, label, key) { return line(label, field(key, a[key], a[key] !== defaultOf(a, key), '', label)); }
function easeRows(a, withTimes = true) {
  let h = line('Ease', select('ease', a.ease, easeGlyph(a)));
  if (a.ease === 'Custom') h += `<div class="an-f an-cease"><span class="an-cbox"><i>(</i><input type="text" data-afield="custom" aria-label="Custom Ease" value="${esc(a.custom || '0, 0, 1, 1')}" autocomplete="off" spellcheck="false"><i>)</i></span></div>${easeGraphHtml(a.custom)}`;
  if (!withTimes) return h;
  if (a.ease === 'Spring') h += timingField(a, 'Bounce', 'bounce');
  return h + timingField(a, 'Duration', 'duration') + timingField(a, 'Delay', 'delay');
}
const EDGES = [['Top', 'M4 18h16M8 6h8v8H8z'], ['Middle', 'M4 12h16M8 6h8v12H8z'], ['Bottom', 'M4 6h16M8 10h8v8H8z']];
const edges = (key, cur) => `<span class="an-edges">${EDGES.map(([n, d]) => `<button type="button" class="an-edge${n === cur ? ' is-on' : ''}" data-anim="edge" data-key="${key}" data-v="${n}" aria-label="${n}" aria-pressed="${n === cur}">${svg(`<path d="${d}"/>`, 18)}</button>`).join('')}</span>`;
function scrollRows(a) {
  let h = line('When', select('when', a.when)) + line('Action', select('action', a.action));
  if (a.action === 'Passes') h += line('Start', edges('startEdge', a.startEdge)) + timingField(a, 'Passes', 'startPasses') + line('End', edges('endEdge', a.endEdge)) + timingField(a, 'Passes', 'endPasses');
  else if (a.action === 'Custom') h += timingField(a, 'Top Inset', 'topInset') + timingField(a, 'Bottom Inset', 'bottomInset') + line('Start', select('startCross', a.startCross)) + timingField(a, 'Passes', 'startPasses') + line('End', select('endCross', a.endCross)) + timingField(a, 'Passes', 'endPasses');
  else h += timingField(a, 'Start', 'startPasses') + timingField(a, 'End', 'endPasses');
  return h + easeRows(a, false) + timingField(a, 'Iterations', 'iterations');
}
// Split on a Text block's On Appear row (ours, not read): None, Words, Letters or Lines, and with a split its Stagger.
const splitRows = (a) => line('Split', select('split', animOptionValue(a, 'split'))) + (['Words', 'Letters', 'Lines'].includes(a.split) ? line('Stagger', field('stagger', a.stagger || '0.05s', (a.stagger || '0.05s') !== '0.05s', '', 'Stagger')) : '');
function timingHtml(a, text) {
  switch (a.trigger) {
    case 'loop': return line('Type', select('type', a.type)) + easeRows(a) + loopCountRows(a, { field, line, select: (key) => select(key, animOptionValue(a, key)) }) + line('Pause on hover', `<label class="sp-switch"><input type="checkbox" data-afield="hoverPause" aria-label="Pause on hover"${a.hoverPause ? ' checked' : ''}><span aria-hidden="true"></span></label>`);
    case 'scroll': return scrollRows(a);
    case 'appear': return easeRows(a) + line('When', select('when', a.when)) + line('Edge', edges('edge', a.edge)) + timingField(a, 'Passes Screen', 'screen') + (text ? splitRows(a) : '');
    case 'follow': return line('Motion', select('motion', a.motion)) + line('On', select('on', a.on)) + timingField(a, 'Smoothing', 'smoothing') + timingField(a, 'Radius', 'radius') + timingField(a, 'Bounce', 'bounce')
      + line('Snap Back', `<label class="sp-switch"><input type="checkbox" data-afield="snap" aria-label="Snap Back"${a.snap ? ' checked' : ''}><span aria-hidden="true"></span></label>`);
    case 'press': return easeRows(a) + line('Stay after press', `<label class="sp-switch"><input type="checkbox" data-afield="stay" aria-label="Stay after press"${a.stay ? ' checked' : ''}><span aria-hidden="true"></span></label>`); // anim-press-toggle.js
    default: return easeRows(a);
  }
}
// On Scroll's stage plays by scroll: the wheel over it, or a drag up its height, takes the progress from 0 to 1 (ours, not
// read). Escape puts the square at rest; Back draws a new one. Its foot button plays the row's Preview on the block.
let stageRow = null;
const WHEEL = 600; // pixels of wheel for the whole run
const stageSq = (e) => (stageRow ? e.target.closest?.('.an-editor .an-stage')?.querySelector('.an-sq') : null);
if (typeof document !== 'undefined') {
  document.addEventListener('wheel', (e) => {
    const sq = stageSq(e);
    if (!sq) return;
    e.preventDefault();
    scrubStage(sq, stageRow, (e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? WHEEL : 1)) / WHEEL);
  }, { passive: false });
  document.addEventListener('pointerdown', (e) => {
    const sq = e.button === 0 && stageSq(e);
    if (!sq) return;
    const st = sq.parentElement, h = st.clientHeight || 70;
    let y = e.clientY;
    const move = (m) => { if (sq.isConnected && stageRow) scrubStage(sq, stageRow, (y - m.clientY) / h); y = m.clientY; };
    const up = () => { st.removeEventListener('pointermove', move); st.removeEventListener('pointerup', up); st.removeEventListener('pointercancel', up); };
    try { st.setPointerCapture(e.pointerId); } catch {}
    st.addEventListener('pointermove', move); st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.target.closest?.('#shape-pop [data-an-opt]')) document.querySelectorAll('.an-editor .an-stage .an-sq').forEach(restStage);
  }, true);
}
// The other timed rows have a scrub bar under the stage (ours, not read), from the start of the Delay to the end of the
// Duration: a drag or the arrows (Shift for ten steps; Home, End) show the square at that time with its ease, and the time
// beside it. Space plays on from there; Escape puts the square at rest, the bar at 0. Nothing is written, as On Scroll's.
let timedRow = null;
const STEP = 0.01, BIG = 0.1;
const TIMED = ['hover', 'press', 'loop', 'appear'];
const scrubBar = (e) => (timedRow ? e.target.closest?.('.an-editor [data-an-scrub]') : null);
const scrubSq = (bar) => bar.closest('.an-editor').querySelector('.an-stage .an-sq');
const secs = (v) => `${Number((+v).toFixed(2))}s`;
function showAt(bar, sec) {
  bar.value = String(Math.min(+bar.max, Math.max(0, sec)));
  bar.setAttribute('aria-valuetext', secs(bar.value));
  const out = bar.parentElement.querySelector('[data-an-scrub-at]');
  if (out) out.textContent = secs(bar.value);
}
if (typeof document !== 'undefined') {
  document.addEventListener('input', (e) => {
    const bar = scrubBar(e);
    if (!bar) return;
    showAt(bar, +bar.value);
    scrubTimed(scrubSq(bar), timedRow, +bar.value);
  });
  document.addEventListener('keydown', (e) => {
    const bar = scrubBar(e);
    if (!bar) return;
    if (e.key === 'Escape') { restStage(scrubSq(bar)); showAt(bar, 0); return; }
    if (e.key === ' ') {
      e.preventDefault();
      const row = timedRow;
      playTimedFrom(scrubSq(bar), row, +bar.value, (at) => { if (bar.isConnected && timedRow === row) showAt(bar, at); });
      return;
    }
    const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!dir || !e.shiftKey) return; // the bar's own keys take the rest
    e.preventDefault();
    showAt(bar, Math.round((+bar.value + dir * BIG) * 100) / 100);
    scrubTimed(scrubSq(bar), timedRow, +bar.value);
  });
}
// The stage ghosts' switch (anim-ghost.js) sits at the end of the scrub bar, or alone where there is none.
const scrubHtml = (a) => (TIMED.includes(a.trigger) ? `<div class="an-scrub"><input type="range" data-an-scrub min="0" max="${timedSpan(a)}" step="${STEP}" value="0" aria-label="Scrub animation" aria-valuetext="0s"><output data-an-scrub-at aria-hidden="true">0s</output>${ghostSwitchHtml()}</div>` : ghostRowHtml());
// The foot has Save as preset beside Preview (ours, not read). It asks for a name in the foot: Enter or Save keeps the row
// under that trigger (anim-presets.js), Escape or Cancel leaves it. naming is the name being typed, or null.
export function animEditorHtml(a, tab, naming = null, linked = false, text = false) {
  const tabs = TABS[a.trigger];
  const key = poseKey(tab);
  stageRow = a.trigger === 'scroll' ? a : null;
  timedRow = TIMED.includes(a.trigger) ? a : null;
  const foot = naming != null ? `<input type="text" class="an-pname" data-anim-name aria-label="Preset name" value="${esc(naming)}" autocomplete="off" spellcheck="false"><button type="button" class="an-footbtn" data-anim="savename">Save</button><button type="button" class="an-footbtn" data-anim="cancelname">Cancel</button>`
    : `<button type="button" class="an-footbtn" data-anim="play">${a.trigger === 'scroll' ? 'Scroll to preview' : 'Preview'}</button>${speedChipHtml(a)}<button type="button" class="an-footbtn" data-anim="saveas">Save as preset</button>`;
  return `<div class="an-view an-editor">${BACK}<div class="an-head">${triggerName(a.trigger)}</div>
    <div class="an-stage" style="position:relative" role="img" aria-label="${esc(ghostLabel(a))}">${ghostsHtml(a)}<span class="an-sq"></span></div>${scrubHtml(a)}
    <div class="an-tabs an-t${tabs.length}" role="tablist">${tabs.map((t) => `<button type="button" role="tab" class="an-tab${t === tab ? ' is-on' : ''}" aria-selected="${t === tab}" data-anim="tab" data-v="${t}">${t}</button>`).join('')}</div>
    <div class="an-rows">${key && a.trigger === 'follow' && a.motion === 'Tilt' ? tiltHtml(a) : key ? poseHtml(a, key, linked) : timingHtml(a, text)}</div>${key ? '' : `<div class="an-less-rows">${line('With less motion', select('reduced', animOptionValue(a, 'reduced')))}</div>`}
    <div class="an-foot is-two${naming != null ? ' is-naming' : ''}">${foot}</div></div>`;
}
export function animOptionValue(a, key) {
  if (!a) return;
  if (key === 'reduced') return LESS[reducedPlan(a)];
  if (key === 'split' || key === 'endAt') return a[key] || defaultOf(a, key);
  return a[key];
}
export function animOptionsHtml(key, cur) { return OPTIONS[key].map((o) => `<button type="button" role="option" class="${o === cur ? 'is-cur' : ''}" aria-selected="${o === cur}" data-an-opt="${esc(o)}">${esc(o)}</button>`).join(''); }
