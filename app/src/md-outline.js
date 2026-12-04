// Outline in the Markdown Code Editor view (ours, not read on the oracle): a button in the view's head opens a list of the
// text's headings in order, each indented by its level, the one above the caret marked. A press, or Enter on a row, puts
// the caret at the start of that heading's line, as Go to line does: a fold over it opened, the line in sight, the focus
// on the source, and no change to the text, so no undo step. Escape or a press outside shuts the list. A row dragged
// elsewhere in the list, or moved with Alt+ArrowUp or Alt+ArrowDown, carries its heading's whole part (md-outline-move.js).
// A Code block's view lists what its Mode reads (code-outline.js), with no moves. Cmd+Shift+O (Ctrl+Shift+O elsewhere)
// opens a box over the code that filters the list as it is typed: Enter jumps, Escape gives the focus back to the code.
import { fullOf, realOf, lineOf, foldsOf, showRange } from './code-fold.js';
import { goTo } from './md-preview.js';
import { write } from './code-keys.js';
import { headingsOf, sectionOf, moveSectionAt } from './md-outline-move.js';
import { outlineFor, filterOutline } from './code-outline.js';

export { headingsOf };

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const mdOutlineHtml = () => '<div class="md-outline-wrap"><button type="button" class="md-outline-btn" aria-haspopup="true" aria-expanded="false" data-md-outline>Outline</button><div class="md-outline" role="menu" aria-label="Outline" hidden></div></div>';

const FIELD = '.bp-code textarea';
const MAC = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || '');
const parts = (box) => ({ btn: box?.querySelector('[data-md-outline]'), list: box?.querySelector('.md-outline'), f: box?.querySelector(FIELD) });
const openBox = () => { const box = document.querySelector('#code-modal .code-modal-box'), { list } = parts(box); return list && !list.hidden ? box : null; };
// The list's items, { name, line (1-based), depth }: a Markdown text's headings, else what the code's Mode reads.
const isMd = (box) => box.classList.contains('is-md');
function itemsOf(box, full) {
  const mode = isMd(box) ? 'markdown' : parts(box).f?.closest('.bp-code')?.dataset.lang;
  return mode === 'markdown' ? headingsOf(full).map((h) => ({ name: h.text, line: h.line + 1, depth: h.level - 1 })) : outlineFor(mode, full);
}

// The rows again from the text; the heading at or above the caret's line is the current one.
function paint(box) {
  const { list, f } = parts(box);
  if (!list || !f) return;
  const full = fullOf(f), at = lineOf(full, realOf(f, f.selectionStart)), heads = itemsOf(box, full), md = isMd(box);
  const cur = heads.findLastIndex((h) => h.line - 1 <= at), was = list.contains(document.activeElement) ? [...list.children].indexOf(document.activeElement) : -1;
  list.innerHTML = heads.length
    ? heads.map((h, n) => `<button type="button" role="menuitem" class="md-outline-row${n === cur ? ' is-current' : ''}"${n === cur ? ' aria-current="true"' : ''} data-md-outline-line="${h.line - 1}"${md ? ` draggable="true" data-level="${h.depth + 1}"` : ''} style="padding-left:${12 + h.depth * 14}px">${esc(h.name)}</button>`).join('')
    : `<p class="md-outline-none">${md ? 'No headings' : 'Nothing to list'}</p>`;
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

// The Cmd+Shift+O box: a field over the code and the items whose names hold what is typed, the marked one first.
let find = null;
function closeFind(back) {
  if (!find) return;
  const { el, box } = find;
  find = null;
  el.remove();
  if (back) parts(box).f?.focus();
}
function paintFind(pick = 0) {
  const { el, box } = find, hits = filterOutline(itemsOf(box, fullOf(parts(box).f)), el.querySelector('input').value);
  el.querySelector('.code-outline-hits').innerHTML = hits.length
    ? hits.map((h, n) => `<button type="button" tabindex="-1" class="md-outline-row${n === pick ? ' is-current' : ''}" data-code-outline-line="${h.line - 1}" style="padding-left:${12 + h.depth * 14}px">${esc(h.name)}</button>`).join('')
    : '<p class="md-outline-none">No match</p>';
}
function jumpFind(row) {
  const { box } = find || {};
  if (!box || !row) return;
  closeFind(false);
  goTo(box, Number(row.dataset.codeOutlineLine));
}
function openFind(box) {
  const code = box.querySelector('.bp-code');
  if (!code) return;
  show(box, false);
  if (!find || !code.contains(find.el)) {
    closeFind(false);
    const el = document.createElement('div');
    el.className = 'code-outline-find';
    el.innerHTML = '<input type="text" aria-label="Go to in Outline" placeholder="Name in the Outline" spellcheck="false" autocomplete="off"><div class="code-outline-hits" role="listbox"></div>';
    code.append(el);
    find = { el, box };
    const input = el.querySelector('input');
    input.addEventListener('input', () => paintFind());
    input.addEventListener('blur', () => { if (find?.el === el) closeFind(false); });
    // A press on a row keeps the focus in the field until the jump moves it to the code.
    el.addEventListener('mousedown', (e) => { e.preventDefault(); jumpFind(e.target.closest('[data-code-outline-line]')); });
  }
  find.el.querySelector('input').focus();
  find.el.querySelector('input').select();
  paintFind();
}

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    const box = e.target.closest?.('#code-modal .code-modal-box');
    if (!box) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (find?.el.contains(e.target)) {
      const rows = [...find.el.querySelectorAll('[data-code-outline-line]')], n = rows.findIndex((r) => r.classList.contains('is-current'));
      if (e.key === 'Escape') { stop(); closeFind(true); }
      else if (e.key === 'Enter') { stop(); jumpFind(rows[n]); }
      else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && rows.length) { stop(); paintFind((n + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length); find.el.querySelector('.is-current')?.scrollIntoView({ block: 'nearest' }); }
      return;
    }
    const mod = MAC ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
    if (mod && e.shiftKey && !e.altKey && (e.code === 'KeyO' || e.key?.toLowerCase() === 'o') && parts(box).f) { stop(); openFind(box); }
  }, true);
  // The view stops presses before they reach the document, so they are heard on the way down.
  document.addEventListener('pointerdown', (e) => {
    const box = openBox();
    if (box && !e.target.closest?.('.md-outline-wrap')) show(box, false);
  }, true);
  document.addEventListener('click', (e) => {
    const box = e.target.closest?.('#code-modal .code-modal-box');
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
    else if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && n >= 0 && isMd(box)) { stop(); step(box, rows, n, e.key === 'ArrowUp'); }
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
