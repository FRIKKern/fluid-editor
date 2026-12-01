// Position and Size (ours, not read on the oracle): the block menu's row opens a small box beside the block with Row,
// Column, Width and Height in the grid's own cells, as the arrow keys count them (desktop columns 1 to 26 with the two
// edge tracks, phone 1 to 10). Enter or Apply places the block in one undo step; a value past the canvas edge, below 1,
// or a Text height under its words is marked on its field with the reason and nothing changes. Escape closes the box with
// the focus back on the block. A locked block shows the fields off with the lock note. A group shows Row and Column only.
import { LAST_LINE } from './render.js';

export const POSITION_FIELDS = [['row', 'Row'], ['column', 'Column'], ['width', 'Width'], ['height', 'Height']];

// The fields an area [row start, column start, row end, column end] reads as.
export const fieldsOf = (a) => ({ row: a[0], column: a[1], width: a[3] - a[1], height: a[2] - a[0] });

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
export function openPositionBox({ rect, fields, group = false, locked = '', apply, back }) {
  closePositionBox(false);
  const el = document.createElement('div');
  el.className = 'save-name pos-box';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Position and Size');
  const shown = POSITION_FIELDS.filter(([k]) => !group || k === 'row' || k === 'column');
  el.innerHTML = `${locked ? `<p class="pos-note" role="note" style="margin:0">${locked}</p>` : ''}<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${shown.map(([k, label]) => `<label class="save-name-label">${label}<input type="number" class="save-name-input" data-pos="${k}" min="1" step="1" value="${fields[k]}" aria-describedby="pos-err-${k}"${locked ? ' disabled' : ''}><span class="pos-err" id="pos-err-${k}" style="color:#c00"></span></label>`).join('')}</div><div class="save-name-row"><button type="button" class="save-name-cancel" data-pos-act="cancel">Cancel</button><button type="button" class="save-name-save" data-pos-act="apply"${locked ? ' disabled' : ''}>Apply</button></div>`;
  document.body.append(el);
  const left = rect.right + 8 + el.offsetWidth <= innerWidth - 8 ? rect.right + 8 : rect.left - el.offsetWidth - 8;
  el.style.left = `${Math.max(8, left)}px`;
  el.style.top = `${Math.max(8, Math.min(rect.top, innerHeight - el.offsetHeight - 8))}px`;
  box = { el, back };
  const inputs = [...el.querySelectorAll('input[data-pos]')];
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
    const b = e.target.closest('[data-pos-act]');
    if (b?.dataset.posAct === 'apply') done();
    else if (b) closePositionBox(true);
  });
  document.addEventListener('pointerdown', outside, true);
  // After the menu's own click has given the focus back to the block.
  setTimeout(() => { if (box?.el === el) (inputs[0] && !locked ? inputs[0] : el.querySelector('[data-pos-act="cancel"]')).focus({ preventScroll: true }); }, 0);
}
