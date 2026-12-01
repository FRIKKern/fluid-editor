// Add a Section's search (ours): a box at the top of the category list finds section templates across every category,
// and Saved sections by name. A template matches when its name, its category and its words (the category's own words
// and the kinds of block it holds) together hold every typed word, case and accents ignored. Hits are drawn grouped
// under their category names, in the templates' order, Saved last. Nothing is stored.
import { SECTION_TEMPLATES, templateSection } from './section-templates.js';
import { savedMapSvg, savedAddHtml } from './add-section.js';
import { tileAcross } from './saved-sections.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const fold = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const words = (t) => fold(t).split(/\s+/).filter(Boolean);
// What people may call a category's sections besides its name.
const CAT_WORDS = {
  Intro: 'hero heading banner welcome', About: 'story who we are', Contact: 'address location email form',
  Team: 'people staff', FAQs: 'faq questions answers', Images: 'gallery pictures photos',
  Portfolio: 'work projects gallery', Testimonials: 'quote quotes reviews', Services: 'prices offer',
};
const kinds = (blocks) => blocks.map(([b]) => (b.standin || b.type || '')).join(' ');
const holds = (hay, q) => { const h = words(hay).join(' '); return q.every((w) => h.includes(w)); };

// [{ cat, key, name }] for templates, then [{ cat: 'Saved', key: id, name, entry }] for saved sections; [] for no words.
export function templateHits(query, saved = []) {
  const q = words(query);
  if (!q.length) return [];
  const tpl = SECTION_TEMPLATES.filter(([, cat, name, blocks]) => holds(`${name} ${cat} ${CAT_WORDS[cat] || ''} ${kinds(blocks)}`, q))
    .map(([key, cat, name]) => ({ cat, key, name }));
  const mine = (Array.isArray(saved) ? saved : []).filter((x) => Array.isArray(x?.section?.blocks) && holds(x.name, q))
    .map((x) => ({ cat: 'Saved', key: x.id, name: x.name, entry: x }));
  return [...tpl, ...mine];
}

// The hits under their category names, each group a grid of the view size; a press adds as in the category. None: a
// note and Clear, which empties the box.
export function hitsHtml(hits, size) {
  if (!hits.length) return '<div class="as-templates as-hits"><p class="as-note" role="status">No sections match</p><button type="button" class="as-saved-file-btn" data-as-search-clear>Clear</button></div>';
  let n = 0;
  const tile = (h) => (h.entry ? savedAddHtml(h.entry)
    : `<button type="button" class="as-tile as-tile-wide as-tpl" data-as-template="${esc(h.key)}" aria-label="Add ${esc(h.name)}">${savedMapSvg(templateSection(h.key, () => `map-${n++}`))}<strong>${esc(h.name)}</strong></button>`);
  const cats = [...new Set(hits.map((h) => h.cat))];
  return `<div class="as-templates as-hits" role="region" aria-label="Sections found">${cats.map((c) => `<h3 class="as-hit-cat">${esc(c)}</h3><div class="as-grid is-${size}">${hits.filter((h) => h.cat === c).map(tile).join('')}</div>`).join('')}</div>`;
}

// The arrow keys between the found tiles: Left and Right to the one before or after, Up and Down to the nearest in the
// row above or below, Home and End to the first and last; ArrowDown in the box goes to the first. Caught on the way
// down, so Saved's own tile keys do not act on a found Saved tile.
export function hitKeys(panel) {
  panel.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tiles = [...panel.querySelectorAll('.as-hits [data-as-template], .as-hits [data-as-saved]')];
    if (e.target.matches?.('.as-find') && e.key === 'ArrowDown' && tiles.length) { e.preventDefault(); tiles[0].focus(); return; }
    const i = tiles.indexOf(e.target), k = e.key;
    if (i < 0 || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'F2', 'Delete', 'Backspace'].includes(k)) return;
    e.preventDefault(); e.stopPropagation();
    const to = k === 'ArrowLeft' ? tiles[i - 1] : k === 'ArrowRight' ? tiles[i + 1] : k === 'Home' ? tiles[0] : k === 'End' ? tiles.at(-1)
      : k === 'ArrowUp' || k === 'ArrowDown' ? tileAcross(tiles, e.target, k === 'ArrowDown') : null;
    to?.focus();
  }, true);
}
