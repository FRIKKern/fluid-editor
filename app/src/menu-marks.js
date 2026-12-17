// Menu's Marks row under its text (ours, not read on the oracle): V, VG, GF, DF, N and Spicy buttons, their full names as
// tips. With the caret on an item's lines (its name, description or price) a press adds the mark in brackets at the end
// of the item's name line ('Margherita (V)', two as '(V, GF)'), or takes it off when the item has it. These are the marks
// the published Menu's filter chips read (menu-filter.js). On a heading or a blank line the row is off and its tip says why.
import { menuHeadingDescription } from './standin-tiles.js';
import { MARK_NAMES } from './menu-filter.js';

// [mark, the button's label]; the tip is the mark's name in MARK_NAMES.
export const MARK_BUTTONS = [['V', 'V'], ['VG', 'VG'], ['GF', 'GF'], ['DF', 'DF'], ['N', 'N'], ['S', 'Spicy']];
const OFF_TIP = "Off: put the caret on an item's name, description or price. A section or page heading takes no marks.";
const TA = 'textarea[data-sp-field="mnText"]';

// The caret's item's name line as { start, end }, read as menuParse reads the text: in a run of lines with no blank
// between, a line over '===' or '---' is a heading, and the first other line after it (or the run's start) names an item.
// Null on a heading, its underline or a blank line.
export function itemLineAt(text, caret) {
  const lines = String(text).split('\n'), starts = [];
  let at = 0;
  for (const l of lines) { starts.push(at); at += l.length + 1; }
  let row = 0;
  while (row + 1 < lines.length && starts[row + 1] <= caret) row++;
  if (!lines[row].trim() || menuHeadingDescription(lines, row)) return null;
  let i = row, name = -1;
  while (i > 0 && lines[i - 1].trim()) i--;
  for (; i <= row; i++) {
    const next = (lines[i + 1] ?? '').trim();
    if (/^=+$/.test(next) || /^-+$/.test(next)) { if (row <= i + 1) return null; name = -1; i++; continue; }
    if (name < 0) name = i;
  }
  return { start: starts[name], end: starts[name] + lines[name].length };
}

// A name line's words and the known marks in brackets at its end ('Soup (V) (GF)' and 'Soup (V, GF)' alike). A group
// with a word that is no mark, '(add)', stays in the words; so does a group that is all the line holds.
// Read from the end in one pass: a long run of spaces or many groups no longer makes each step read the whole line again.
const SPACE = /\s/;
const isLetter = (c) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122);

// The words of s between a and b as one bracket group's marks, upper case: one to three letters each, commas between
// (spaces around a comma allowed, none at either end); null when it is not one.
function groupMarks(s, a, b) {
  const ks = [];
  for (let i = a; ;) {
    let j = i;
    while (j < b && isLetter(s.charCodeAt(j))) j++;
    if (j === i || j - i > 3) return null;
    ks.push(s.slice(i, j).toUpperCase());
    if (j === b) return ks;
    while (j < b && SPACE.test(s[j])) j++;
    if (j >= b || s[j] !== ',') return null;
    j++;
    while (j < b && SPACE.test(s[j])) j++;
    i = j;
  }
}

function splitName(line) {
  let end = line.length;
  while (end > 0 && SPACE.test(line[end - 1])) end--;
  const groups = [];
  while (line[end - 1] === ')') {
    const open = line.lastIndexOf('(', end - 2);
    const ks = open < 0 ? null : groupMarks(line, open + 1, end - 1);
    if (!ks || !ks.every((k) => MARK_NAMES[k])) break;
    let start = open;
    while (start > 0 && SPACE.test(line[start - 1])) start--;
    if (!start) break;
    groups.push(ks);
    end = start;
  }
  return { base: line.slice(0, end), marks: [...new Set(groups.reverse().flat())] };
}

// The marks of the caret's item, or null when the caret is not on an item.
export function marksAt(text, caret) {
  const at = itemLineAt(text, caret);
  return at && splitName(String(text).slice(at.start, at.end)).marks;
}

// The text with the mark put on or taken off the caret's item, and where the caret goes (still on the item); null when
// the caret is not on an item.
export function toggleMark(text, caret, mark) {
  text = String(text);
  const at = itemLineAt(text, caret);
  if (!at) return null;
  const { base, marks } = splitName(text.slice(at.start, at.end));
  const on = marks.includes(mark) ? marks.filter((k) => k !== mark) : [...marks, mark];
  const name = on.length ? `${base} (${on.join(', ')})` : base, delta = name.length - (at.end - at.start);
  return { text: text.slice(0, at.start) + name + text.slice(at.end), caret: caret > at.end ? caret + delta : Math.min(caret, at.start + name.length), marks: on };
}

// The row; on is the caret's item's marks, or null for off.
const tip = (k, on) => (on ? MARK_NAMES[k] : OFF_TIP);
export function marksRowHtml(on) {
  return `<div class="bp-sp-mmarks${on ? '' : ' is-off'}" role="group" aria-label="Marks"${on ? '' : ` title="${OFF_TIP}"`}><span class="bp-sp-mmlabel">Marks</span>`
    + MARK_BUTTONS.map(([k, l]) => `<button type="button" class="bp-sp-mmark" data-mn-mark="${k}" aria-label="${MARK_NAMES[k]}" title="${tip(k, on)}" aria-pressed="${!!on && on.includes(k)}" aria-disabled="${!on}">${l}</button>`).join('') + '</div>';
}

function refresh(panel) {
  const ta = panel.querySelector(TA), row = panel.querySelector('.bp-sp-mmarks');
  if (!ta || !row) return;
  const on = marksAt(ta.value, ta.selectionEnd);
  row.classList.toggle('is-off', !on);
  if (on) row.removeAttribute('title'); else row.title = OFF_TIP;
  for (const b of row.querySelectorAll('[data-mn-mark]')) {
    const k = b.dataset.mnMark;
    b.title = tip(k, on);
    b.setAttribute('aria-pressed', String(!!on && on.includes(k)));
    b.setAttribute('aria-disabled', String(!on));
  }
}

// The row follows the caret. A press keeps the caret in the text; typing not yet taken is its own step first, then the
// mark is one step, as Add Item is (menu-patterns.js).
export function wireMenuMarks(panel, set) {
  for (const ev of ['keyup', 'mouseup', 'input', 'focusin']) panel.addEventListener(ev, (e) => { if (e.target.matches?.(TA)) refresh(panel); });
  panel.addEventListener('mousedown', (e) => { if (e.target.closest('[data-mn-mark]')) e.preventDefault(); });
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mn-mark]'), ta = b && panel.querySelector(TA);
    if (!ta) return;
    const typed = ta.value, r = toggleMark(typed, ta.selectionEnd, b.dataset.mnMark);
    if (!r) return;
    if (typed !== ta.defaultValue) set(typed);
    set(r.text);
    const now = panel.querySelector(TA);
    if (!now) return;
    if (now.value !== r.text) now.value = r.text;
    now.focus();
    now.setSelectionRange(r.caret, r.caret);
    refresh(panel);
  });
}
