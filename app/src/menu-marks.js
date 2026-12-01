// Menu's Marks row under its text (ours, not read on the oracle): V, VG, GF, DF, N and Spicy buttons that add or take off a
// mark in brackets at the end of the caret's item's name line, 'Margherita (V)' or '(V, GF)': the marks the published
// Menu's filter chips read (menu-filter.js). The caret on a page or section heading, or between items, turns the row off.
import { MARK_NAMES } from './menu-filter.js';

// [mark, the button's words]; the tip and the name are MARK_NAMES's.
export const MARK_BUTTONS = [['V', 'V'], ['VG', 'VG'], ['GF', 'GF'], ['DF', 'DF'], ['N', 'N'], ['S', 'Spicy']];
const OFF_TIP = "Marks go on items: put the caret on an item's name, description or price, not on a page or section heading";

// The caret's item's name line, { start, end }, read as menuParse reads the text; null on a heading or a blank line.
export function itemLineAt(text, caret) {
  const lines = String(text).split('\n'), starts = [];
  let at = 0, item = -1;
  for (const l of lines) { starts.push(at); at += l.length + 1; }
  const here = (j) => j < lines.length && caret >= starts[j] && caret <= starts[j] + lines[j].length;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim(), next = (lines[i + 1] || '').trim();
    if (!l) { item = -1; if (here(i)) return null; continue; }
    if (/^(=+|-+)$/.test(next)) { item = -1; if (here(i) || here(i + 1)) return null; i++; continue; }
    if (item < 0) item = i;
    if (here(i)) return { start: starts[item], end: starts[item] + lines[item].length };
  }
  return null;
}

// A name line's own words and the marks in the bracket groups that end it; a group holding anything but marks stays words.
const TAIL = /\s*\(([A-Za-z]{1,3}(?:, ?[A-Za-z]{1,3})*)\)\s*$/;
function nameAndMarks(line) {
  let name = line.replace(/\s+$/, ''), marks = [], m;
  while ((m = TAIL.exec(name))) {
    const ks = m[1].split(/, ?/).map((k) => k.toUpperCase());
    if (!ks.every((k) => k in MARK_NAMES) || !name.slice(0, m.index).trim()) break;
    name = name.slice(0, m.index);
    marks = [...ks, ...marks];
  }
  return { name, marks: marks.filter((k, i) => marks.indexOf(k) === i) };
}

// The caret's item's marks, or null when the caret is on no item.
export function marksAt(text, caret) {
  const r = itemLineAt(text, caret);
  return r ? nameAndMarks(String(text).slice(r.start, r.end)).marks : null;
}

// The text with the mark added to, or taken off, the caret's item's name, and the caret kept on the same spot of the item;
// null when the caret is on no item.
export function toggleMark(text, caret, mark) {
  text = String(text);
  const r = itemLineAt(text, caret);
  if (!r) return null;
  const { name, marks } = nameAndMarks(text.slice(r.start, r.end));
  const next = marks.includes(mark) ? marks.filter((k) => k !== mark) : [...marks, mark];
  const line = name + (next.length ? ` (${next.join(', ')})` : ''), d = line.length - (r.end - r.start);
  return { text: text.slice(0, r.start) + line + text.slice(r.end), caret: caret > r.end ? caret + d : Math.min(caret, r.start + line.length), marks: next };
}

// on: the caret's item's marks (pressed), or null for a row that is off.
const attrs = (k, on) => ({ title: on ? MARK_NAMES[k] : OFF_TIP, 'aria-pressed': String(!!on && on.includes(k)), 'aria-disabled': String(!on) });
export function marksRowHtml(on) {
  return `<div class="bp-sp-mmarks" role="group" aria-label="Marks"><span class="bp-sp-mmlabel">Marks</span>${MARK_BUTTONS.map(([k, l]) => `<button type="button" class="bp-sp-mmark" data-mn-mark="${k}" aria-label="${MARK_NAMES[k]}"${Object.entries(attrs(k, on)).map(([a, v]) => ` ${a}="${v.replace(/"/g, '&quot;')}"`).join('')}>${l}</button>`).join('')}</div>`;
}

// A press keeps the caret in the text, as Add Item does (menu-patterns.js): typing not yet taken is its own step, then the
// mark is one step, and the caret stays on the item. The row follows the caret.
export function wireMenuMarks(panel, set) {
  const box = () => panel.querySelector('textarea[data-sp-field="mnText"]');
  const paint = () => {
    const ta = box(), row = panel.querySelector('.bp-sp-mmarks');
    if (!ta || !row) return;
    const on = marksAt(ta.value, ta.selectionEnd);
    for (const b of row.querySelectorAll('[data-mn-mark]')) for (const [a, v] of Object.entries(attrs(b.dataset.mnMark, on))) b.setAttribute(a, v);
  };
  panel.addEventListener('mousedown', (e) => { if (e.target.closest('[data-mn-mark]')) e.preventDefault(); });
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mn-mark]'), ta = b && box();
    if (!ta) return;
    const typed = ta.value, r = toggleMark(typed, ta.selectionEnd, b.dataset.mnMark);
    if (!r) return;
    if (typed !== ta.defaultValue) set(typed);
    set(r.text);
    const now = box();
    if (!now) return;
    if (now.value !== r.text) now.value = r.text;
    now.focus();
    now.setSelectionRange(r.caret, r.caret);
    paint();
  });
  for (const ev of ['keyup', 'mouseup', 'input', 'focusin']) panel.addEventListener(ev, paint);
  const doc = panel.ownerDocument;
  doc.addEventListener('selectionchange', () => { if (box() && doc.activeElement === box()) paint(); });
}
