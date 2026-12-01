// Add a Section's search (ours; the oracle's dialog has no search): a box at the top of the category list finds, across
// every category, the templates whose name, category or words hold each typed word, and the Saved sections whose names
// do, case and accents ignored. The hits take the place of the category's tiles, under their category names, Saved
// first as in the list. The box is the same [data-as-search] box Saved's is (saved-sections.js savedSearch keeps its
// words, caret and Escape); Saved draws its own box instead of this one. Imports read only inside functions, so the
// cycles with add-section.js and section-templates.js read nothing while they load.
import { ADD_SECTION_GROUPS, savedMapSvg } from './add-section.js';
import { SECTION_TEMPLATES, templateTileHtml } from './section-templates.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const fold = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const wordsOf = (t) => fold(t).split(/\s+/).filter(Boolean);
// A block's words: its kind, its label and the words it shows (a Text's without its tags, a Quote's, a Button's,
// an Accordion's questions).
const blockWords = (b) => [b.type, b.label, b.standin, String(b.html ?? '').replace(/<[^>]*>/g, ' '), b.quote, b.source,
  ...(Array.isArray(b.items) ? b.items.map((x) => x?.title) : [])].filter((x) => x != null).join(' ');

// A hit: { cat, key, name } for a template, { cat: 'Saved', entry, name } for a saved section. None for a query
// without words. Templates in the list's category order, each category's in its own order.
export function templateHits(query, saved = []) {
  const want = wordsOf(query);
  if (!want.length) return [];
  const holds = (text) => { const t = fold(text); return want.every((w) => t.includes(w)); };
  const cats = ADD_SECTION_GROUPS.flatMap(([, c]) => c), at = (cat) => (cats.includes(cat) ? cats.indexOf(cat) : cats.length);
  const own = (Array.isArray(saved) ? saved : []).filter((x) => Array.isArray(x?.section?.blocks) && holds(x.name))
    .map((x) => ({ cat: 'Saved', entry: x, name: String(x.name ?? '') }));
  const tpl = SECTION_TEMPLATES.filter(([, cat, name, blocks]) => holds([name, cat, ...blocks.map(([b]) => blockWords(b))].join(' ')))
    .sort((a, b) => at(a[1]) - at(b[1])).map(([key, cat, name]) => ({ cat, key, name }));
  return [...own, ...tpl];
}

// The hits' tiles under their category names, in one scrolling column; a press adds the section as its category's
// tile does (data-as-template, data-as-saved), and the arrow keys move between the [data-as-hit] tiles
// (saved-sections.js savedTileKeys). No hits: 'No sections match' and a Clear button that empties the box.
export function hitsHtml(hits, size = 'medium') {
  if (!hits.length) return '<div class="as-templates as-hits"><p class="as-note" role="status">No sections match</p><button type="button" class="as-saved-file-btn" data-as-clear>Clear</button></div>';
  const groups = [];
  for (const h of hits) {
    if (groups.at(-1)?.cat !== h.cat) groups.push({ cat: h.cat, list: [] });
    groups.at(-1).list.push(h);
  }
  const tile = (h) => (h.key ? templateTileHtml(h.key, h.name, ' data-as-hit')
    : `<button type="button" class="as-tile as-tile-wide as-tpl" data-as-saved="${esc(h.entry.id)}" data-as-hit aria-label="Add ${esc(h.name)}">${savedMapSvg(h.entry.section)}<strong>${esc(h.name)}</strong></button>`);
  return `<div class="as-templates as-hits" data-as-hits>${groups.map((g) => `<h3 class="as-hits-cat">${esc(g.cat)}</h3><div class="as-grid is-${size}">${g.list.map(tile).join('')}</div>`).join('')}</div>`;
}
