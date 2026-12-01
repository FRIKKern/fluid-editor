// Menu's Add Menu Page, Add Section and Add Item buttons under its text (ours, not read on the oracle): each writes the
// Formatting Help's pattern at the end of the caret's line, with the blank lines it needs before and after, and gives
// the new name's range so it can be selected. A count line under them says what the tile reads (menuParse).
import { menuParse } from './standin-tiles.js';
import { plainPaste } from './paste.js';
import { looksLikeMenu, menuFromText } from './menu-paste.js';

// [label, the name to select, the lines after it, blank lines before it]. Pages and sections sit two blank lines below
// what comes before, items one, as in the default text.
export const MENU_PATTERNS = {
  page: ['Add Menu Page', 'New Menu', '\n========', '\n\n\n'],
  section: ['Add Section', 'New Section', '\n--------', '\n\n\n'],
  item: ['Add Item', 'NEW ITEM', '\nDescription\n$0', '\n\n'],
};

// The text with the pattern written after the caret's line. Lines that follow it with no blank line between (the rest
// of an item, a name's underline) stay with it: the pattern goes after them, so it never splits an item or a heading.
export function menuInsert(text, caret, kind) {
  const [, name, rest, gap] = MENU_PATTERNS[kind];
  text = String(text);
  const lineEnd = (at) => { const i = text.indexOf('\n', at); return i < 0 ? text.length : i; };
  let end = lineEnd(caret);
  const start0 = text.lastIndexOf('\n', caret - 1) + 1;
  if (text.slice(start0, end).trim()) while (end < text.length && text.slice(end + 1, lineEnd(end + 1)).trim()) end = lineEnd(end + 1);
  const head = text.slice(0, end).replace(/\s+$/, ''), tail = text.slice(end).replace(/^\s+/, '');
  const before = head ? head + gap : '', start = before.length;
  return { text: before + name + rest + (tail ? '\n\n' + tail : ''), start, end: start + name.length };
}

const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
export function menuCount(text) {
  const menus = menuParse(text), sections = menus.flatMap((m) => m.sections);
  return `${many(menus.length, 'page')}, ${many(sections.filter((s) => s.title).length, 'section')}, ${many(sections.reduce((n, s) => n + s.items.length, 0), 'item')}`;
}

// A press keeps the caret in the text (no blur, so no change step of its own). Typing not yet taken is its own step
// first, as leaving the box would make it; then the pattern is one step, and the redrawn text selects the new name.
export function wireMenuPatterns(panel, set) {
  panel.addEventListener('mousedown', (e) => { if (e.target.closest('[data-mn-add]')) e.preventDefault(); });
  panel.addEventListener('click', (e) => {
    const t = e.target.closest('[data-mn-add]'), ta = t && panel.querySelector('textarea[data-sp-field="mnText"]');
    if (!ta) return;
    const typed = ta.value, r = menuInsert(typed, ta.selectionEnd, t.dataset.mnAdd);
    if (typed !== ta.defaultValue) set(typed);
    set(r.text);
    const now = panel.querySelector('textarea[data-sp-field="mnText"]');
    if (!now) return;
    if (now.value !== r.text) now.value = r.text;
    now.focus();
    now.setSelectionRange(r.start, r.end);
  });
  // Plain menu text pasted (menu-paste.js) is written in the pattern, one step; Cmd+Shift+V pastes it as it is.
  panel.addEventListener('paste', (e) => {
    const ta = e.target.closest?.('textarea[data-sp-field="mnText"]'), plain = e.clipboardData?.getData('text/plain');
    if (!ta || plainPaste() || !looksLikeMenu(plain)) return;
    e.preventDefault();
    const typed = ta.value, menu = menuFromText(plain), section = /^[^\n]*\n-+(\n|$)/.test(menu);
    const head = typed.slice(0, ta.selectionStart).replace(/\s+$/, ''), tail = typed.slice(ta.selectionEnd).replace(/^\s+/, '');
    const before = head ? head + (section ? '\n\n\n' : '\n\n') : '', text = before + menu + (tail ? '\n\n' + tail : '');
    if (typed !== ta.defaultValue) set(typed);
    set(text);
    const now = panel.querySelector('textarea[data-sp-field="mnText"]');
    if (!now) return;
    if (now.value !== text) now.value = text;
    now.focus();
    now.setSelectionRange(before.length + menu.length, before.length + menu.length);
  });
}
