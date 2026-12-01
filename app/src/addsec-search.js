// Add a Section's search (ours; the oracle's dialog was not searched): a box at the top of the category list finds
// section templates in every category by their name, category and words, and Saved sections by their name. A
// template is found when its words hold every typed word, case and accents ignored; the hits come grouped under
// their category names, Saved first, each group in the list's order. Nothing is stored.
import { SECTION_TEMPLATES, templateTileHtml } from './section-templates.js';
import { savedMapSvg } from './add-section.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const fold = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const wordsOf = (t) => fold(t).split(/\s+/).filter(Boolean);
// More words a category's templates answer to, beside their names.
const MORE = {
  Intro: 'hero header banner welcome', About: 'story bio', Contact: 'address location email',
  FAQs: 'faq questions answers help', Images: 'gallery photos pictures', Portfolio: 'work projects',
  Testimonials: 'quote reviews', Services: 'offer prices',
};
// A template's words: its key, category, name, the kinds of its blocks and its category's more words.
const templateWords = ([key, cat, name, blocks]) => fold([key.replace(/-/g, ' '), cat, name, ...blocks.map(([b]) => b.type), MORE[cat] || ''].join(' '));

// templateHits(query, saved): [{ cat, key, name, entry? }]; an empty query finds nothing. saved is Saved's list as
// stored (entries without section.blocks are skipped); a Saved hit's key is its id and entry the saved entry.
export function templateHits(query, saved = []) {
  const q = wordsOf(query);
  if (!q.length) return [];
  const all = (text) => q.every((w) => text.includes(w));
  const mine = (Array.isArray(saved) ? saved : []).filter((x) => Array.isArray(x?.section?.blocks) && all(fold(x.name)))
    .map((x) => ({ cat: 'Saved', key: x.id, name: String(x.name ?? ''), entry: x }));
  const cats = [...new Set(SECTION_TEMPLATES.map((t) => t[1]))];
  const found = SECTION_TEMPLATES.filter((t) => all(templateWords(t)));
  return [...mine, ...cats.flatMap((c) => found.filter((t) => t[1] === c).map(([key, cat, name]) => ({ cat, key, name })))];
}

// The hits' tiles under their category names, at the view size; none: No sections match and a Clear button.
// Each tile carries data-as-hit, so the arrow keys go across all of them (saved-sections.js savedTileKeys).
export function hitsHtml(hits, size = 'medium') {
  if (!hits.length) return '<div class="as-templates"><p class="as-note" role="status">No sections match</p><button type="button" class="as-saved-file-btn" data-as-find-clear>Clear</button></div>';
  const tile = (h) => (h.entry
    ? `<button type="button" class="as-tile as-tile-wide as-tpl" data-as-saved="${esc(h.key)}" data-as-hit aria-label="Add ${esc(h.name)}">${savedMapSvg(h.entry.section)}<strong>${esc(h.name)}</strong></button>`
    : templateTileHtml(h.key, h.name, ' data-as-hit'));
  const cats = [...new Set(hits.map((h) => h.cat))];
  return `<div class="as-templates"><div class="as-hits" role="group" aria-label="${hits.length} section${hits.length === 1 ? '' : 's'} found">${cats.map((c) => `<h3 class="as-hits-cat">${esc(c)}</h3><div class="as-grid is-${size}">${hits.filter((h) => h.cat === c).map(tile).join('')}</div>`).join('')}</div></div>`;
}
