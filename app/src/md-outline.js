// Outline in the Markdown Code Editor view (ours, not read on the oracle): a button in the view's head opens a list of the
// text's headings in order, each indented by its level, the one above the caret marked. A press, or Enter on a row, puts
// the caret at the start of that heading's line, as Go to line does: a fold over it opened, the line in sight, the focus
// on the source, and no change to the text, so no undo step. Escape or a press outside shuts the list. A row dragged
// elsewhere in the list, or moved with Alt+ArrowUp or Alt+ArrowDown, carries its heading's whole part (md-outline-move.js).
import { fullOf, realOf, lineOf, foldsOf, showRange } from './code-fold.js';
import { goTo } from './md-preview.js';
import { write } from './code-keys.js';
import { headingsOf, sectionOf, moveSectionAt } from './md-outline-move.js';

export { headingsOf };

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const mdOutlineHtml = () => '<div class="md-outline-wrap"><button type="button" class="md-outline-btn" aria-haspopup="true" aria-expanded="false" data-md-outline>Outline</button><div class="md-outline" role="menu" aria-label="Outline" hidden></div></div>';

const FIELD = '.bp-code textarea[data-content="markdown"]';
const parts = (box) => ({ btn: box?.querySelector('[data-md-outline]'), list: box?.querySelector('.md-outline'), f: box?.querySelector(FIELD) });
const openBox = () => { const box = document.querySelector('#code-modal .code-modal-box.is-md'), { list } = parts(box); return list && !list.hidden ? box : null; };

// The rows again from the text; the heading at or above the caret's line is the current one.
function paint(box) {
  const { list, f } = parts(box);
  if (!list || !f) return;
  const full = fullOf(f), at = lineOf(full, realOf(f, f.selectionStart)), heads = headingsOf(full);
  const cur = heads.findLastIndex((h) => h.line <= at), was = list.contains(document.activeElement) ? [...list.children].indexOf(document.activeElement) : -1;
  list.innerHTML = heads.length
    ? heads.map((h, n) => `<button type="button" role="menuitem" class="md-outline-row${n === cur ? ' is-current' : ''}"${n === cur ? ' aria-current="true"' : ''} data-md-outline-line="${h.line}" draggable="true" data-level="${h.level}" style="padding-left:${12 + (h.level - 1) * 14}px">${esc(h.text)}</button>`).join('')
    : '<p class="md-outline-none">No headings</p>';
  if (was >= 0) list.children[Math.min(was, list.children.length - 1)]?.focus();
}
// The part the heading on `line` heads, put before the heading on `before`: one undo step, the caret on the moved
// heading and its row focused in the redrawn list.
function moveTo(box, line, before) {
  const { f } = parts(box), full = fullOf(f), r = moveSectionAt(full, line, before);
  if (!r) return;
  const at = r.line ? r.text.split('\n').slice(0, r.line).join('\n').length + 1 : 0;
  f.focus();
  if (foldsOf(f)) showRange(f, 0, full.length);
  write(f, { value: r.text, start: at, end: at });
  paint(box);
  parts(box).list.querySelector(`[data-md-outline-line="${r.line}"]`)?.focus();
}
// Alt+ArrowUp: before the nearest heading above of the same or a higher level (else the row above); Alt+ArrowDown:
// after the part that follows its own.
function step(box, rows, n, up) {
  const full = fullOf(parts(box).f), line = Number(rows[n].dataset.mdOutlineLine), heads = headingsOf(full), sec = sectionOf(full, line);
  if (!sec) return;
  if (up) {
    const h = heads.findIndex((x) => x.line === line), above = heads.slice(0, h).findLast((x) => x.level <= heads[h].level) ?? heads[h - 1];
    if (above) moveTo(box, line, above.line);
  } else {
    const next = sectionOf(full, sec.to + 1);
    if (next) moveTo(box, line, next.to + 1);
  }
}
function show(box, on, back = false) {
  const { btn, list, f } = parts(box);
  if (!list) return;
  list.hidden = !on;
  btn.setAttribute('aria-expanded', String(on));
  if (on) { paint(box); (list.querySelector('.is-current') || list.querySelector('button'))?.focus(); }
  else if (back) f?.focus();
}

if (typeof document !== 'undefined') {
  // The view stops presses before they reach the document, so they are heard on the way down.
  document.addEventListener('pointerdown', (e) => {
    const box = openBox();
    if (box && !e.target.closest?.('.md-outline-wrap')) show(box, false);
  }, true);
  document.addEventListener('click', (e) => {
    const box = e.target.closest?.('#code-modal .code-modal-box.is-md');
    if (!box) return;
    if (e.target.closest('[data-md-outline]')) { show(box, parts(box).list.hidden); return; }
    const row = e.target.closest('[data-md-outline-line]');
    if (row) { const line = Number(row.dataset.mdOutlineLine); show(box, false); goTo(box, line); }
  }, true);
  document.addEventListener('keydown', (e) => {
    const box = openBox();
    if (!box || !parts(box).list.contains(e.target)) return;
    const rows = [...parts(box).list.querySelectorAll('button')], n = rows.indexOf(e.target);
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.key === 'Escape') { stop(); show(box, false, true); }
    else if (e.key === 'Enter' && n >= 0) { stop(); show(box, false); goTo(box, Number(rows[n].dataset.mdOutlineLine)); }
    else if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && n >= 0) { stop(); step(box, rows, n, e.key === 'ArrowUp'); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); rows[(n + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length]?.focus(); }
    else if (e.key === 'Tab') show(box, false);
  }, true);
  // A dragged row: a line shows where its part lands, before the row under the pointer's upper half (past the last row's
  // middle: the end); none over its own part. A drop moves it; Escape, or a drop elsewhere, leaves the text as it was.
  let drag = null;
  const mark = (list, y) => {
    let m = list.querySelector('.md-outline-drop');
    if (y == null) { m?.remove(); return; }
    if (!m) { m = document.createElement('div'); m.className = 'md-outline-drop'; list.append(m); }
    m.style.top = `${y}px`;
  };
  const endDrag = () => { if (!drag) return; const { list } = parts(drag.box); mark(list, null); list.querySelector('.is-dragging')?.classList.remove('is-dragging'); drag = null; };
  document.addEventListener('dragstart', (e) => {
    const row = e.target.closest?.('#code-modal .md-outline [data-md-outline-line]');
    if (!row) return;
    const box = row.closest('.code-modal-box'), line = Number(row.dataset.mdOutlineLine);
    drag = { box, line, sec: sectionOf(fullOf(parts(box).f), line), before: null };
    row.classList.add('is-dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', row.textContent);
  }, true);
  document.addEventListener('dragover', (e) => {
    if (!drag) return;
    const { list } = parts(drag.box);
    if (!list.contains(e.target)) { mark(list, null); drag.before = null; return; }
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const rows = [...list.querySelectorAll('[data-md-outline-line]')];
    const k = rows.findIndex((r) => { const b = r.getBoundingClientRect(); return e.clientY < b.top + b.height / 2; });
    const before = k < 0 ? Infinity : Number(rows[k].dataset.mdOutlineLine), { sec } = drag;
    drag.before = !sec || (k < 0 ? sec.last : before >= sec.from && before <= sec.to + 1) ? null : before;
    mark(list, drag.before == null ? null : k < 0 ? rows.at(-1).offsetTop + rows.at(-1).offsetHeight : rows[k].offsetTop);
  }, true);
  document.addEventListener('drop', (e) => {
    if (!drag) return;
    e.preventDefault(); // never as text into the field
    const { box, line, before } = drag, inside = parts(box).list.contains(e.target);
    endDrag();
    if (inside && before != null) moveTo(box, line, before);
  }, true);
  document.addEventListener('dragend', endDrag, true);
  // Typing, toolbar presses and folds reach the field as input events; a moved caret moves the mark.
  const again = () => { const box = openBox(); if (box) paint(box); };
  document.addEventListener('input', (e) => { if (e.target.matches?.(`#code-modal ${FIELD}`)) again(); });
  document.addEventListener('selectionchange', () => { if (document.activeElement?.matches?.(`#code-modal ${FIELD}`)) again(); });
}
