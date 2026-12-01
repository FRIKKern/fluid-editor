// The Sections list's Filter box and type-ahead (ours, not read on the oracle). The box narrows the rows to sections whose
// own name or any block's words hold every typed word, case and accents ignored; the matching words show bold in a row's
// name. With the focus on a row, a typed letter goes to the next row whose name starts with it, as a file list does.
// Nothing here reads the page: it runs in node too (scripts/check-search.mjs).
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
// Markup to text without a DOM: tags dropped, the usual entities read as their characters.
const plain = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') { const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; }
  return NAMED[e.toLowerCase()] ?? m;
});
const fold = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const queryWords = (query) => fold(query).split(/\s+/).filter(Boolean);

// Every typed word is in the section's own name or its words (a stack's blocks count too); nothing typed matches all.
export function sectionMatches(s, words, query) {
  const want = queryWords(query);
  if (!want.length) return true;
  const text = fold([s.name || '', ...s.blocks.flatMap((b) => [b, ...(b.children || [])]).map((b) => plain(words(b)))].join(' ').replace(/\s+/g, ' '));
  return want.every((w) => text.includes(w));
}

// A row's name as markup, each place a typed word matches in bold (<b>); its text stays the name.
export function markName(name, query) {
  const want = queryWords(query), chars = [...String(name)];
  if (!want.length) return esc(name);
  let folded = '';
  const at = []; // at[k]: the name's character that folded character k came from
  chars.forEach((c, i) => { const f = fold(c); folded += f; for (let k = 0; k < f.length; k++) at.push(i); });
  const on = new Array(chars.length).fill(false);
  for (const w of want) {
    for (let k = folded.indexOf(w); k >= 0; k = folded.indexOf(w, k + 1)) for (let j = k; j < k + w.length; j++) on[at[j]] = true;
  }
  let html = '';
  chars.forEach((c, i) => { html += (on[i] && !on[i - 1] ? '<b>' : '') + esc(c) + (on[i] && !on[i + 1] ? '</b>' : ''); });
  return html;
}

// The box, first in the list; it stays while the rows under it are drawn again.
export const outlineFilterHtml = (query = '') => `<li class="so-filter"><input type="search" class="so-filter-box" placeholder="Filter" aria-label="Filter sections" autocomplete="off" spellcheck="false" value="${esc(query)}"></li>`;
export const outlineNoneHtml = () => '<li class="so-none" role="status">No sections match <button type="button" class="so-clear">Clear</button></li>';

// The row after from (wrapping round, from itself last) whose name starts with the letter, case and accents ignored; -1 none.
export function nextByLetter(names, from, letter) {
  const l = fold(letter), n = names.length;
  if (!l) return -1;
  for (let k = 1; k <= n; k++) {
    const i = (((from + k) % n) + n) % n;
    if (fold(String(names[i]).trim()).startsWith(l)) return i;
  }
  return -1;
}
