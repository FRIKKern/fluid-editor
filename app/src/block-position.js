// Position and Size (ours, not read on the oracle): the block menu's row opens a small box beside the block with Row,
// Column, Width and Height in the grid's own cells, as the arrow keys count them (desktop columns 1 to 26 with the two
// edge tracks, phone 1 to 10). Enter or Apply places the block in one undo step; a value past the canvas edge, below 1,
// or a Text height under its words is marked on its field with the reason and nothing changes. Escape closes the box with
// the focus back on the block. A locked block shows the fields off with the lock note. A group shows Row and Column only.
// A single block also gets one-press presets on the content columns: widths Full, Half, Third and Quarter (Alt keeps the
// block's middle) and places Left, Centre and Right. They only fill the fields; Enter or Apply places the block.
// A single block's Keep shape chain between Width and Height (position-shape.js) works out the other one as either is typed.
import { COLS, LAST_LINE } from './render.js';
import { keepShape, shapeRatio, cellOf } from './position-shape.js';

export const POSITION_FIELDS = [['row', 'Row'], ['column', 'Column'], ['width', 'Width'], ['height', 'Height']];

// The fields an area [row start, column start, row end, column end] reads as.
export const fieldsOf = (a) => ({ row: Number(a[0]), column: Number(a[1]), width: a[3] - a[1], height: a[2] - a[0] });

// The typed fields as an area in that view, or the reason for each field that cannot be. minHeight: the rows a Text's words
// need. group: only Row and Column were typed; a Width past the edge is then Column's to say.
export function areaFrom(fields, view, { minHeight = 1, group = false } = {}) {
  const last = LAST_LINE[view], errors = {}, v = {};
  for (const [k, label] of POSITION_FIELDS) {
    const t = String(fields[k] ?? '').trim();
    if (!/^\d+$/.test(t) || +t < 1) errors[k] = `${label} is a whole number from 1`;
    v[k] = +t;
  }
  if (!errors.column && v.column > last - 1) errors.column = `Column goes up to ${last - 1}`;
  if (!errors.column && !errors.width && v.column + v.width > last) {
    if (group) errors.column = `The group passes the canvas edge: Column goes up to ${last - v.width}`;
    else errors.width = `Past the canvas edge: at most ${last - v.column} from Column ${v.column}`;
  }
  if (!group && !errors.height && v.height < minHeight) errors.height = `The text needs ${minHeight} rows for its words`;
  if (Object.keys(errors).length) return { errors };
  return { area: [v.row, v.column, v.row + v.height, v.column + v.width] };
}

export const WIDTH_PRESETS = [['full', 'Full', 1], ['half', 'Half', 2], ['third', 'Third', 3], ['quarter', 'Quarter', 4]];
export const PLACE_PRESETS = [['left', 'Left'], ['centre', 'Centre'], ['right', 'Right']];

// A width preset's width in that view's content columns, or 0 when it is off there (Third and Quarter on the phone).
export function presetWidth(name, view) {
  const p = WIDTH_PRESETS.find(([k]) => k === name), cols = COLS[view];
  return p && !(view === 'mobile' && p[2] > 2) ? cols / p[2] : 0;
}

// The fields after a preset: Width and Column as they sit on the content columns (lines 2 to COLS + 2). A width keeps the
// Column (or, with keepMiddle, the block's middle) as far as the content columns allow; a place keeps the Width.
// Fields that do not read as numbers start from the Full width at the left. null when the preset is off in that view.
export function presetFields(name, fields, view, { keepMiddle = false } = {}) {
  const cols = COLS[view], first = 2, num = (v, d) => (/^\d+$/.test(String(v ?? '').trim()) && +v >= 1 ? +v : d);
  let column = num(fields.column, first), width = Math.min(num(fields.width, cols), cols);
  const fit = (c) => Math.max(first, Math.min(c, first + cols - width));
  if (WIDTH_PRESETS.some(([k]) => k === name)) {
    const w = presetWidth(name, view);
    if (!w) return null;
    const middle = column + width / 2;
    width = w;
    column = fit(keepMiddle ? Math.round(middle - w / 2) : column);
  } else if (name === 'left') column = first;
  else if (name === 'centre') column = first + Math.floor((cols - width) / 2);
  else if (name === 'right') column = first + cols - width;
  else return null;
  return { ...fields, column, width };
}

let box = null;
export const positionBoxOpen = () => !!box;
export function closePositionBox(back = false) {
  if (!box) return;
  const { el, back: again } = box;
  box = null;
  el.remove();
  document.removeEventListener('pointerdown', outside, true);
  if (!back) return;
  const b = again?.();
  if (!b) return;
  if (!b.hasAttribute('tabindex')) b.tabIndex = -1;
  b.focus({ preventScroll: true });
}
function outside(e) { if (box && !box.el.contains(e.target)) closePositionBox(false); }

// rect: the block's place on the screen; fields: what it reads now; apply(fields): the reasons by field, or null once placed;
// back(): the block, for the focus after Escape or Cancel.
// view: 'desktop' or 'mobile', for the presets' columns. focus: the field that takes the focus (the size chip's Width), else the first.
// keep: Keep shape starts on; minHeight: the rows a Text's words need, which a kept shape never goes under.
export function openPositionBox({ rect, fields, group = false, locked = '', apply, back, view = 'desktop', focus, keep = false, minHeight = 1 }) {
  closePositionBox(false);
  const el = document.createElement('div');
  el.className = 'save-name pos-box';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Position and Size');
  const shown = POSITION_FIELDS.filter(([k]) => !group || k === 'row' || k === 'column');
  const presetRow = (label, list) => `<div role="group" aria-label="${label}" style="display:flex;gap:4px;flex-wrap:wrap">${list.map(([k, name]) => `<button type="button" class="save-name-cancel" data-pos-preset="${k}"${locked || (label === 'Width presets' && !presetWidth(k, view)) ? ' disabled' : ''}>${name}</button>`).join('')}</div>`;
  const presets = group ? '' : `<div class="pos-presets" style="display:grid;gap:4px;margin-bottom:8px">${presetRow('Width presets', WIDTH_PRESETS)}${presetRow('Place presets', PLACE_PRESETS)}</div>`;
  const size = rect && rect.bottom > rect.top ? { width: rect.right - rect.left, height: rect.bottom - rect.top } : null, cell = cellOf(fields, size);
  let ratio = keep ? shapeRatio(fields, size) : 0;
  const chain = `<button type="button" class="save-name-cancel pos-keep" data-pos-keep aria-label="Keep shape" title="Keep shape" aria-pressed="${!!keep}" style="align-self:center;padding:2px 6px"${locked ? ' disabled' : ''}>&#128279;</button>`;
  const cellHtml = (k) => (group ? '' : k === 'width' ? chain : k === 'row' ? '<span></span>' : '');
  el.innerHTML = `${locked ? `<p class="pos-note" role="note" style="margin:0">${locked}</p>` : ''}${presets}<div style="display:grid;grid-template-columns:${group ? '1fr 1fr' : '1fr auto 1fr'};gap:8px">${shown.map(([k, label]) => `<label class="save-name-label">${label}<input type="number" class="save-name-input" data-pos="${k}" min="1" step="1" value="${fields[k]}" aria-describedby="pos-err-${k}"${locked ? ' disabled' : ''}><span class="pos-err" id="pos-err-${k}" style="color:#c00"></span></label>${cellHtml(k)}`).join('')}</div><div class="save-name-row"><button type="button" class="save-name-cancel" data-pos-act="cancel">Cancel</button><button type="button" class="save-name-save" data-pos-act="apply"${locked ? ' disabled' : ''}>Apply</button></div>`;
  document.body.append(el);
  const left = rect.right + 8 + el.offsetWidth <= innerWidth - 8 ? rect.right + 8 : rect.left - el.offsetWidth - 8;
  el.style.left = `${Math.max(8, left)}px`;
  el.style.top = `${Math.max(8, Math.min(rect.top, innerHeight - el.offsetHeight - 8))}px`;
  box = { el, back };
  const inputs = [...el.querySelectorAll('input[data-pos]')];
  const typedNow = () => Object.fromEntries(inputs.map((i) => [i.dataset.pos, i.value]));
  const kept = (next, changed) => (ratio && next && keepShape(next, changed, ratio, { minHeight, view, cell })) || next;
  const fill = (next, ks) => { for (const i of inputs) if (ks.includes(i.dataset.pos) && next[i.dataset.pos] != null) {
    i.value = String(next[i.dataset.pos]);
    i.removeAttribute('aria-invalid');
    el.querySelector(`#pos-err-${i.dataset.pos}`).textContent = '';
  } };
  el.addEventListener('input', (e) => {
    const k = e.target.dataset?.pos, other = k === 'width' ? 'height' : 'width';
    if (ratio && (k === 'width' || k === 'height')) fill(kept(typedNow(), k), [other]);
  });
  const done = () => {
    if (locked) return;
    const typed = { ...fields };
    for (const i of inputs) typed[i.dataset.pos] = i.value;
    const errors = apply(typed);
    for (const i of inputs) {
      const why = errors?.[i.dataset.pos] || '';
      el.querySelector(`#pos-err-${i.dataset.pos}`).textContent = why;
      if (why) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid');
    }
    if (errors) { inputs.find((i) => errors[i.dataset.pos])?.focus(); return; }
    closePositionBox(true);
  };
  // Keys typed here stay here: Backspace must not remove the block, nor an arrow move it.
  el.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); closePositionBox(true); }
    else if (e.key === 'Enter' && e.target.matches('input[data-pos]')) { e.preventDefault(); done(); }
  });
  el.addEventListener('click', (e) => {
    const p = e.target.closest('[data-pos-preset]');
    if (p) {
      if (locked || p.disabled) return;
      const next = kept(presetFields(p.dataset.posPreset, typedNow(), view, { keepMiddle: e.altKey }), 'width');
      if (next) fill(next, ratio ? ['column', 'width', 'height'] : ['column', 'width']);
      return;
    }
    const k = e.target.closest('[data-pos-keep]');
    if (k) {
      if (locked) return;
      ratio = ratio ? 0 : shapeRatio(typedNow(), { width: +typedNow().width * cell.w, height: +typedNow().height * cell.h });
      k.setAttribute('aria-pressed', String(!!ratio));
      return;
    }
    const b = e.target.closest('[data-pos-act]');
    if (b?.dataset.posAct === 'apply') done();
    else if (b) closePositionBox(true);
  });
  document.addEventListener('pointerdown', outside, true);
  // After the menu's own click has given the focus back to the block.
  setTimeout(() => { if (box?.el === el) (inputs[0] && !locked ? inputs.find((i) => i.dataset.pos === focus) || inputs[0] : el.querySelector('[data-pos-act="cancel"]')).focus({ preventScroll: true }); }, 0);
}
