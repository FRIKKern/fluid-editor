// Plain menu text pasted into a Menu block's box (ours, not read on the oracle): text copied from a PDF or a document,
// a name and its price on one line, turns into the Menu's own pattern (menu-patterns.js MENU_PATTERNS). A line ending
// in a price is an item, the lines under it its description; a line with no price that heads the priced lines is a
// section. Text already in the pattern, or with no price in it, pastes as it is.

// A name, a run of spaces, dots or dashes, then a price at the line's end: '12.50', '$12', '12,50 €'.
const PRICED = /^(.*?\S)[\s.·…:–—-]*[\s.·…:–—-]((?:[$£€¥]\s?)?\d{1,5}(?:[.,]\d{1,2})?(?:\s?(?:[$£€¥]|kr\.?|,-))?)$/u;

// { name, price } for a line ending in a price, the name as it was typed and the price with its sign as written; else null.
export function priceOf(line) {
  const m = PRICED.exec(String(line).trim());
  if (!m) return null;
  const name = m[1].replace(/[\s.·…:–—-]+$/u, '');
  return /\p{L}/u.test(name) ? { name, price: m[2] } : null;
}

const linesOf = (text) => String(text ?? '').split(/\r?\n/).map((l) => l.trim());
// A line of the Menu's pattern already: a name's underline, or a price on its own.
const patterned = (l) => /^(=+|-+)$/.test(l) || /^[$£€¥]\s?\d/.test(l);

// Two lines or more, one with a price, none in the pattern already.
export function looksLikeMenu(text) {
  const lines = linesOf(text).filter(Boolean);
  return lines.length > 1 && !lines.some(patterned) && lines.some((l) => priceOf(l));
}

// The pasted text in the Menu's pattern: a section's name over its underline two blank lines below what comes before,
// an item's name, description and price one blank line below.
export function menuFromText(text) {
  const lines = linesOf(text), parts = [];
  let item = null, blank = false;
  const nextPriced = (i) => { for (let j = i + 1; j < lines.length; j++) if (lines[j]) return !!priceOf(lines[j]); return false; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l) { blank = true; continue; }
    const p = priceOf(l);
    if (p) parts.push(item = { name: p.name, desc: [], price: p.price });
    else if (!item || (nextPriced(i) && l.length <= 40 && (blank || (item.desc.length && !/[,.;:]/.test(l))))) { parts.push({ section: l }); item = null; }
    else item.desc.push(l);
    blank = false;
  }
  return parts.map((p, i) => (p.section != null
    ? `${i ? '\n\n\n' : ''}${p.section}\n--------`
    : `${i ? '\n\n' : ''}${[p.name, ...p.desc, p.price].join('\n')}`)).join('');
}
