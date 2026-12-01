// Outline in the Markdown Code Editor view (ours, not read on the oracle): a button in the view's head opens a list of the
// text's headings in order, each indented by its level, the one above the caret marked. A press, or Enter on a row, puts
// the caret at the start of that heading's line, as Go to line does: a fold over it opened, the line in sight, the focus
// on the source, and no change to the text, so no undo step. Escape or a press outside shuts the list.
import { markdownLineKinds } from './markdown.js';
import { fullOf, realOf, lineOf } from './code-fold.js';
import { goTo } from './md-preview.js';

const ATX = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const SETEXT = /^ {0,3}(=+|-+) *$/;
// A line that starts a block of its own, so it is no paragraph line a Setext underline could make a heading of.
const STARTS = /^ {0,3}(?:#{1,6}(?:[ \t]|$)|>|[-+*](?:[ \t]|$)|\d{1,9}[.)](?:[ \t]|$)|([-*_])(?: *\1){2,} *$|<)/;

// The headings of a Markdown text, in order: { line (0-based), level, text }. Lines on or in a code fence are never
// headings; a Setext heading is found on its paragraph's first line.
export function headingsOf(text) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n'), kinds = markdownLineKinds(lines.map((l) => l.replace(/\t/g, '    ')));
  const out = [];
  let para = null; // the first line of the open paragraph
  lines.forEach((l, i) => {
    if (kinds[i]) { para = null; return; }
    const atx = l.match(ATX);
    if (atx) { para = null; if (atx[2]?.trim()) out.push({ line: i, level: atx[1].length, text: atx[2].trim() }); return; }
    const set = l.match(SETEXT);
    if (set && para != null) {
      const t = lines.slice(para, i).map((p) => p.trim()).join(' ');
      out.push({ line: para, level: set[1][0] === '=' ? 1 : 2, text: t });
      para = null;
      return;
    }
    if (!l.trim() || /^ {4}/.test(l) && para == null || STARTS.test(l)) { para = null; return; }
    if (para == null) para = i;
  });
  return out;
}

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
    ? heads.map((h, n) => `<button type="button" role="menuitem" class="md-outline-row${n === cur ? ' is-current' : ''}"${n === cur ? ' aria-current="true"' : ''} data-md-outline-line="${h.line}" data-level="${h.level}" style="padding-left:${12 + (h.level - 1) * 14}px">${esc(h.text)}</button>`).join('')
    : '<p class="md-outline-none">No headings</p>';
  if (was >= 0) list.children[Math.min(was, list.children.length - 1)]?.focus();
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
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); rows[(n + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length]?.focus(); }
    else if (e.key === 'Tab') show(box, false);
  }, true);
  // Typing, toolbar presses and folds reach the field as input events; a moved caret moves the mark.
  const again = () => { const box = openBox(); if (box) paint(box); };
  document.addEventListener('input', (e) => { if (e.target.matches?.(`#code-modal ${FIELD}`)) again(); });
  document.addEventListener('selectionchange', () => { if (document.activeElement?.matches?.(`#code-modal ${FIELD}`)) again(); });
}
