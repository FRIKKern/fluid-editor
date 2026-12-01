// Add a Section's search (ours): a box at the top of the category list finds section templates by words across every
// category, and Saved sections by name. Every typed word must be in the template's name, category or key words, case
// and accents ignored. The hits replace the category's tiles, grouped under their category names in the list's order.
// Nothing is stored; the box's words and caret live in savedSearch (saved-sections.js), as Saved's box's do.
import { ADD_SECTION_GROUPS, savedAddHtml, savedMapSvg } from './add-section.js';
import { SECTION_TEMPLATES, templateSection } from './section-templates.js';
import { tileAcross } from './saved-sections.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const fold = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const words = (t) => fold(t).split(/\s+/).filter(Boolean);
const holds = (text, query) => { const t = fold(text); return words(query).every((w) => t.includes(w)); };

// The hits: [{ cat: 'Saved', saved }] for each saved section whose name matches, then [{ cat, key, name }] for each
// template, category by category as the list shows them. Empty for a query without words.
export function templateHits(query, saved = []) {
  if (!words(query).length) return [];
  const mine = (Array.isArray(saved) ? saved : []).filter((x) => Array.isArray(x?.section?.blocks) && holds(x.name, query)).map((x) => ({ cat: 'Saved', saved: x }));
  const order = ADD_SECTION_GROUPS.flatMap(([, cats]) => cats);
  const found = SECTION_TEMPLATES.filter(([key, cat, name]) => holds(`${name} ${cat} ${key.replace(/-/g, ' ')}`, query))
    .map(([key, cat, name]) => ({ cat, key, name }));
  return [...mine, ...order.flatMap((c) => found.filter((h) => h.cat === c))];
}

// The hits drawn in place of the tiles: a heading per category, then its tiles; none says so with a Clear button.
export function hitsHtml(hits, size = 'medium') {
  if (!hits.length) return '<div class="as-templates as-hits"><p class="as-note" role="status">No sections match</p><button type="button" class="as-saved-file-btn" data-as-search-clear>Clear</button></div>';
  let n = 0;
  const tile = (h) => (h.saved ? `<div class="as-saved-tile">${savedAddHtml(h.saved)}</div>`
    : `<button type="button" class="as-tile as-tile-wide as-tpl" data-as-template="${esc(h.key)}" aria-label="Add ${esc(h.name)}">${savedMapSvg(templateSection(h.key, () => `map-${n++}`))}<strong>${esc(h.name)}</strong></button>`);
  const cats = [...new Set(hits.map((h) => h.cat))];
  return `<div class="as-templates as-hits" role="region" aria-label="Sections found">${cats.map((c) => {
    const own = hits.filter((h) => h.cat === c);
    return `<h3 class="as-hit-group">${esc(c)}</h3><div class="${c === 'Saved' ? 'as-saved-list' : `as-grid is-${size}`}">${own.map(tile).join('')}</div>`;
  }).join('')}</div>`;
}

// The arrow keys between the found tiles: Left and Right to the one before or after, Up and Down to the nearest in the
// row above or below, Home and End to the first and last. Caught on the way down, so Saved's own tile keys stay out.
export function hitKeys(panel) {
  panel.addEventListener('keydown', (e) => {
    const sel = '.as-hits [data-as-template], .as-hits [data-as-saved]', at = e.target.closest?.(sel), k = e.key;
    if (!at || e.metaKey || e.ctrlKey || e.altKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(k)) return;
    e.preventDefault(); e.stopPropagation();
    const tiles = [...panel.querySelectorAll(sel)], i = tiles.indexOf(at);
    const to = k === 'ArrowLeft' ? tiles[i - 1] : k === 'ArrowRight' ? tiles[i + 1] : k === 'Home' ? tiles[0] : k === 'End' ? tiles.at(-1)
      : tileAcross(tiles, at, k === 'ArrowDown');
    to?.focus();
  }, true);
}
