// Plain menu text pasted into a Menu block's text box (ours, not read on the oracle): text copied from a PDF or a document,
// one item a line with its price at the end, is written in the Menu's own pattern (MENU_PATTERNS, menu-patterns.js).
// A short line with no price before priced lines is a section, a priced line an item, the lines under it its description.

// The price at a line's end, its sign kept as written: '12', '12.50', '$12', '12,50 €'. Dots, dashes or a colon between
// the name and the price are leaders, not part of either. The name must hold a letter.
const PRICE = /^(.*?[^\s.·…_:\-–—])[\s.·…_:\-–—]*\s[\s.·…_:\-–—]*((?:[$€£¥]\s?)?\d{1,6}(?:[.,]\d{1,2})?(?:\s?(?:[$€£¥]|kr|NOK|SEK|DKK|EUR|USD|GBP))?)$/u;
const LEADERS = /^(.*?[^\s.·…_:\-–—])[.·…_:\-–—]{2,}\s*((?:[$€£¥]\s?)?\d{1,6}(?:[.,]\d{1,2})?(?:\s?(?:[$€£¥]|kr|NOK|SEK|DKK|EUR|USD|GBP))?)$/u;
export function priceOf(line) {
  const l = String(line).trim(), m = PRICE.exec(l) || LEADERS.exec(l);
  return m && /\p{L}/u.test(m[1]) ? { name: m[1], price: m[2] } : null;
}

const linesOf = (text) => String(text).replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim());
// Already in the pattern: a name's underline, or a price on its own line.
const patterned = (lines) => lines.some((l) => /^(=+|-+)$/.test(l) || /^\$\S/.test(l));

// Two lines or more, one priced, none in the pattern yet. Text with no prices pastes as typing does.
export function looksLikeMenu(text) {
  const lines = linesOf(text).filter(Boolean);
  return lines.length > 1 && !patterned(lines) && lines.some((l) => priceOf(l));
}

// The text in the pattern: sections two blank lines below what comes before, items one, as menuInsert writes them. A blank
// line ends an item; a short line with no item open is a section, a longer one an item with no price.
export function menuFromText(text) {
  const blocks = [];
  let item = null;
  for (const l of linesOf(text)) {
    if (!l) { item = null; continue; }
    const p = priceOf(l);
    if (p) blocks.push(item = { kind: 'item', lines: [p.name], price: p.price });
    else if (item) item.lines.push(l);
    else if (l.length <= 40) blocks.push({ kind: 'section', lines: [l, '--------'] });
    else blocks.push(item = { kind: 'item', lines: [l], price: null });
  }
  return blocks.map((b, i) => (i ? (b.kind === 'section' ? '\n\n\n' : '\n\n') : '') + [...b.lines, ...(b.price != null ? [b.price] : [])].join('\n')).join('');
}

// The paste is one step (typing not yet taken is its own first, as the Add buttons do); Cmd+Shift+V pastes as it is.
export function wireMenuPaste(panel, set) {
  let raw = false;
  panel.addEventListener('keydown', (e) => { raw = (e.metaKey || e.ctrlKey) && e.shiftKey && String(e.key).toLowerCase() === 'v'; });
  panel.addEventListener('paste', (e) => {
    const ta = e.target.closest?.('textarea[data-sp-field="mnText"]'), plain = raw;
    raw = false;
    const pasted = e.clipboardData?.getData('text/plain') || '';
    if (!ta || plain || !looksLikeMenu(pasted)) return;
    e.preventDefault();
    const typed = ta.value, head = typed.slice(0, ta.selectionStart).replace(/\s+$/, ''), tail = typed.slice(ta.selectionEnd).replace(/^\s+/, '');
    const menu = menuFromText(pasted), before = head ? head + '\n\n\n' : '', text = before + menu + (tail ? '\n\n' + tail : '');
    if (typed !== ta.defaultValue) set(typed);
    set(text);
    const now = panel.querySelector('textarea[data-sp-field="mnText"]');
    if (!now) return;
    if (now.value !== text) now.value = text;
    now.focus();
    now.setSelectionRange(before.length + menu.length, before.length + menu.length);
  });
}
