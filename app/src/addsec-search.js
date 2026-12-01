// Add a Section's search (ours): a box at the top of the category list finds section templates in every category by
// their name, category and words (the text and kinds of their blocks), and Saved sections by name. A template matches
// when all the typed words are in it, case and accents ignored. The hits replace the category's tiles, grouped under
// their category names in the list's order, Saved first. Nothing is stored.
import { ADD_SECTION_GROUPS, savedMapSvg } from './add-section.js';
import { SECTION_TEMPLATES, templateTileHtml } from './section-templates.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const fold = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const searchWords = (t) => fold(t).split(/\s+/).filter(Boolean);
const strip = (html) => String(html ?? '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, ' ');
// What a block says: its words, label, quote and items, and its kind.
const blockText = (b) => [b.type, strip(b.html), b.label, b.quote, b.source, b.formName, ...(b.items || []).map((x) => x?.title)].filter(Boolean).join(' ');

// Each template's text, read at the first search (not at load: this module and section-templates.js import each other).
let index = null;
const templateIndex = () => (index ||= SECTION_TEMPLATES.map(([key, cat, name, blocks]) => ({ key, cat, name, text: fold([name, cat, ...blocks.map(([b]) => blockText(b))].join(' ')) })));

// The hits for a query: [{ cat: 'Saved', saved, name }, ..., { cat, key, name }, ...], Saved first, then by the
// category list's order, each category's templates in their own order. An empty query finds nothing.
export function templateHits(query, saved = []) {
  const want = searchWords(query);
  if (!want.length) return [];
  const has = (text) => want.every((w) => text.includes(w));
  const mine = (Array.isArray(saved) ? saved : []).filter((x) => Array.isArray(x?.section?.blocks) && has(fold(x.name)))
    .map((x) => ({ cat: 'Saved', saved: x, name: String(x.name ?? '') }));
  const order = ADD_SECTION_GROUPS.flatMap(([, cats]) => cats), rank = (c) => (order.includes(c) ? order.indexOf(c) : order.length);
  const found = templateIndex().filter((t) => has(t.text)).map(({ key, cat, name }) => ({ cat, key, name }));
  return [...mine, ...found.map((h, n) => [h, n]).sort((a, b) => rank(a[0].cat) - rank(b[0].cat) || a[1] - b[1]).map(([h]) => h)];
}

// The hits drawn: a heading per category over its tiles at the chosen view size; a press adds the section as the
// tile in its category does. No hit: a note and Clear, which empties the box.
export function hitsHtml(hits, size = 'medium') {
  if (!hits.length) return '<div class="as-templates"><p class="as-note" role="status">No sections match</p><button type="button" class="as-saved-file-btn" data-as-search-clear>Clear</button></div>';
  const groups = [];
  for (const h of hits) (groups.at(-1)?.[0] === h.cat ? groups.at(-1)[1] : (groups.push([h.cat, []]), groups.at(-1)[1])).push(h);
  const tile = (h) => (h.saved
    ? `<button type="button" class="as-tile as-tile-wide as-tpl as-hit" data-as-saved="${esc(h.saved.id ?? '')}" aria-label="Add ${esc(h.name)}">${savedMapSvg(h.saved.section)}<strong>${esc(h.name)}</strong></button>`
    : templateTileHtml(h.key, h.name, ' as-hit'));
  return `<div class="as-templates"><div class="as-hits">${groups.map(([cat, list]) => `<h3 class="as-hit-group">${esc(cat)}</h3><div class="as-grid is-${size}">${list.map(tile).join('')}</div>`).join('')}</div></div>`;
}
