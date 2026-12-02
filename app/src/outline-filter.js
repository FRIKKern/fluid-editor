// The Sections list's Filter box and type-ahead (section-outline.js; ours, not read on the oracle). The box narrows the
// rows to the sections whose name, first words or any block's words hold every typed word, case and accents ignored, as
// Layers' Filter box does (layers-filter.js); the typed words show bold in a row's name. With the focus on a row, a
// typed letter goes to the next row whose name starts with it, as a file list does.
import { filterWords } from './layers-filter.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
const plain = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m, e) => ENT[e]);

// words reads a block's words (section-layouts.js); a stack's blocks count too. A section with no words and no name of
// its own is listed as Blank section, so those words find it.
export function sectionMatches(s, words, query) {
  const want = filterWords(query);
  if (!want.length) return true;
  const text = (s.blocks || []).flatMap((b) => [b, ...(b.children || [])]).map((b) => plain(words(b))).join(' ').trim();
  const hay = fold(`${s.name || ''} ${text || (s.name ? '' : 'Blank section')}`);
  return want.every((w) => hay.includes(w));
}

// A row's name as HTML, each place a typed word matches wrapped in <b>; folded one character at a time, so a match
// maps back to the characters as written.
export function markHtml(name, query) {
  const want = filterWords(query), chars = [...String(name)];
  if (!want.length) return esc(name);
  let flat = '';
  const of = [];
  chars.forEach((c, i) => { const f = fold(c); flat += f; for (let k = 0; k < f.length; k++) of.push(i); });
  const on = chars.map(() => false);
  for (const w of want) for (let i = flat.indexOf(w); i >= 0; i = flat.indexOf(w, i + 1)) for (let k = i; k < i + w.length; k++) on[of[k]] = true;
  let out = '', bold = false;
  chars.forEach((c, i) => { if (on[i] !== bold) { out += on[i] ? '<b>' : '</b>'; bold = on[i]; } out += esc(c); });
  return bold ? `${out}</b>` : out;
}

// The box, first in the list, and the line shown in the rows' place when none match.
export const outlineFilterHtml = (query) => '<li class="so-filter" role="none"><input type="search" class="so-filter-box" placeholder="Filter"'
  + ` aria-label="Filter sections" autocomplete="off" spellcheck="false" value="${esc(query)}"></li>`
  + '<li class="so-none" role="none" hidden><span>No sections match</span><button type="button" class="so-clear">Clear</button></li>';

// The index of the next name after from (going round to the top) that starts with letter, else -1.
export function nextByLetter(names, from, letter) {
  const l = fold(letter), n = names.length;
  if (!l) return -1;
  for (let k = 1; k <= n; k++) {
    const i = (((from + k) % n) + n) % n;
    if (fold(names[i]).trimStart().startsWith(l)) return i;
  }
  return -1;
}
