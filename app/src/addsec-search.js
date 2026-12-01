// Add a Section's search (ours): a box at the top of the category list finds section templates across every
// category, and Saved sections, by the words typed. A template is found when its name, its category, the kinds
// of block it holds or its category's few extra words hold every word typed, case and accents ignored; a saved
// section by its name. Hits are drawn grouped under their category names in the list's order, Saved last. Nothing is stored.
import { ADD_SECTION_GROUPS, savedAddHtml, savedMapSvg } from './add-section.js';
import { SECTION_TEMPLATES, templateSection } from './section-templates.js';
import { tileAcross } from './saved-sections.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const fold = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const words = (t) => fold(t).split(/\s+/).filter(Boolean);
const CAT_WORDS = {
  Intro: 'hero header banner welcome', About: 'story', Contact: 'address email location', Team: 'people staff',
  FAQs: 'questions answers', Images: 'gallery pictures photos', Portfolio: 'projects work', Testimonials: 'reviews',
  Services: 'prices pricing',
};
const holds = (hay, query) => { const h = fold(hay); return words(query).every((w) => h.includes(w)); };

// Each hit: { cat, key, name } for a template, { cat: 'Saved', name, saved } for a saved section. None for no words.
export function templateHits(query, saved = []) {
  if (!words(query).length) return [];
  const order = ADD_SECTION_GROUPS.flatMap(([, cats]) => cats);
  const hay = ([, cat, name, blocks]) => [name, cat, CAT_WORDS[cat] || '', ...blocks.map(([b]) => `${b.type} ${b.label || ''}`)].join(' ');
  const found = SECTION_TEMPLATES.filter((t) => holds(hay(t), query)).map(([key, cat, name]) => ({ cat, key, name }));
  const at = (cat) => { const i = order.indexOf(cat); return i < 0 ? order.length : i; };
  found.sort((a, b) => at(a.cat) - at(b.cat)); // stable: a category's templates keep their order
  const kept = (Array.isArray(saved) ? saved : []).filter((x) => Array.isArray(x?.section?.blocks) && holds(x.name, query));
  return [...found, ...kept.map((x) => ({ cat: 'Saved', name: x.name, saved: x }))];
}

// The hits as tiles under their category names; a press adds the section as the tile in its category does.
export function hitsHtml(hits, size = 'medium') {
  if (!hits.length) return '<div class="as-hits"><p class="as-note" role="status">No sections match</p><button type="button" class="as-saved-file-btn" data-as-clear>Clear</button></div>';
  const cats = [...new Set(hits.map((h) => h.cat))];
  let n = 0;
  const tile = (h) => (h.saved
    ? `<div class="as-saved-tile" data-as-hit>${savedAddHtml(h.saved)}</div>`
    : `<button type="button" class="as-tile as-tile-wide as-tpl" data-as-hit data-as-template="${esc(h.key)}" aria-label="Add ${esc(h.name)}">${savedMapSvg(templateSection(h.key, () => `map-${n++}`))}<strong>${esc(h.name)}</strong></button>`);
  return `<div class="as-hits">${cats.map((c) => `<h3 class="as-page-title">${esc(c)}</h3><div class="as-grid is-${size}">${hits.filter((h) => h.cat === c).map(tile).join('')}</div>`).join('')}</div>`;
}

// The search box at the top of the category list; it shares Saved's [data-as-search] keeping of words and caret.
export const findBoxHtml = (query) => `<input type="search" class="as-saved-search as-find" data-as-search placeholder="Search sections" aria-label="Search sections" value="${esc(query)}">`;

// The found tiles from the keyboard: ArrowLeft and ArrowRight to the tile before or after, ArrowUp and ArrowDown to
// the nearest in the row above or below, Home and End to the first and last. Caught on the way down, so Saved's own
// tile keys do not move among the saved hits alone.
export function hitKeys(panel) {
  panel.addEventListener('keydown', (e) => {
    const box = e.target.closest?.('[data-as-hit]');
    if (!box || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'F2', 'Delete', 'Backspace'].includes(k)) return;
    e.preventDefault(); e.stopPropagation();
    const tiles = [...panel.querySelectorAll('[data-as-hit]')].map((t) => (t.matches('button') ? t : t.querySelector('button'))).filter(Boolean);
    const at = box.matches('button') ? box : box.querySelector('button'), i = tiles.indexOf(at);
    if (i < 0 || k === 'F2' || k === 'Delete' || k === 'Backspace') return;
    const to = k === 'ArrowLeft' ? tiles[i - 1] : k === 'ArrowRight' ? tiles[i + 1] : k === 'Home' ? tiles[0] : k === 'End' ? tiles.at(-1)
      : tileAcross(tiles, at, k === 'ArrowDown');
    to?.focus();
  }, true);
}
