// Add a Section's search (ours): a box at the top of the category list finds section templates across every category,
// and Saved sections, by words. A template matches when its name, category or words (its block kinds, and a stand-in's
// label) hold every typed word, case and accents ignored; a saved section when its name does. The hits stand grouped
// under their category names, in the list's order, Saved first; a press adds one as a press in its category does.
// The box is Saved's [data-as-search] box (saved-sections.js savedSearch keeps its words and caret, and its Escape).
// Imported bindings are read only inside functions: add-section.js imports this module.
import { savedAddHtml } from './add-section.js';
import { SECTION_TEMPLATES, templateTileHtml } from './section-templates.js';

const fold = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const words = (t) => fold(t).split(/\s+/).filter(Boolean);
const holds = (text, query) => { const h = fold(text); return words(query).every((w) => h.includes(w)); };
const blockWords = (blocks) => blocks.map(([b]) => [b.type, b.label, b.standin].filter(Boolean).join(' ')).join(' ');

// The hits for query: { cat, key, name } for a template, { cat: 'Saved', saved, name } for a saved section. None for no words.
export function templateHits(query, saved = []) {
  if (!words(query).length) return [];
  const mine = (Array.isArray(saved) ? saved : []).filter((x) => Array.isArray(x?.section?.blocks) && holds(x.name, query))
    .map((x) => ({ cat: 'Saved', saved: x, name: x.name }));
  const tpl = SECTION_TEMPLATES.filter(([, cat, name, blocks]) => holds(`${name} ${cat} ${blockWords(blocks)}`, query))
    .map(([key, cat, name]) => ({ cat, key, name }));
  return [...mine, ...tpl];
}

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// The hits in place of a category's tiles, each group under its name; none says so, with a Clear button.
export function hitsHtml(hits, size = 'medium') {
  if (!hits.length) return '<div class="as-templates as-hits"><p class="as-note" role="status">No sections match</p><button type="button" class="as-saved-file-btn" data-as-clear>Clear</button></div>';
  const cats = [...new Set(hits.map((h) => h.cat))];
  const group = (cat) => {
    const these = hits.filter((h) => h.cat === cat), head = `<h3 class="as-page-title">${esc(cat)}</h3>`;
    return cat === 'Saved'
      ? `${head}<div class="as-saved-list">${these.map((h) => `<div class="as-saved-tile">${savedAddHtml(h.saved)}</div>`).join('')}</div>`
      : `${head}<div class="as-grid is-${size}">${these.map((h) => templateTileHtml(h.key, h.name)).join('')}</div>`;
  };
  return `<div class="as-templates as-hits">${cats.map(group).join('')}</div>`;
}

// The arrow keys on a found tile: Left and Right go to the tile before or after, Up and Down to the nearest tile in the
// row above or below as drawn, Home and End to the first and last. Caught on the way down, so Saved's own tile keys
// (saved-sections.js) and the editor behind see none of them.
export function hitKeys(panel) {
  panel.addEventListener('keydown', (e) => {
    const at = e.target.closest?.('.as-hits [data-as-template], .as-hits [data-as-saved]'), k = e.key;
    if (!at || e.metaKey || e.ctrlKey || e.altKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(k)) return;
    e.preventDefault(); e.stopPropagation();
    const tiles = [...panel.querySelectorAll('.as-hits [data-as-template], .as-hits [data-as-saved]')], i = tiles.indexOf(at);
    const to = k === 'ArrowLeft' ? tiles[i - 1] : k === 'ArrowRight' ? tiles[i + 1] : k === 'Home' ? tiles[0] : k === 'End' ? tiles.at(-1)
      : across(tiles, at, k === 'ArrowDown');
    to?.focus();
  }, true);
}
// The tile in the next row down (or up) whose middle is nearest this one's; past the last row of a group, the next group's.
function across(tiles, at, down) {
  const a = at.getBoundingClientRect(), mid = (q) => q.left + q.width / 2;
  const rows = tiles.map((t) => [t, t.getBoundingClientRect()]).filter(([, q]) => (down ? q.top >= a.bottom - 1 : q.bottom <= a.top + 1));
  if (!rows.length) return null;
  const top = (down ? Math.min : Math.max)(...rows.map(([, q]) => q.top)), near = (q) => Math.abs(mid(q) - mid(a));
  return rows.filter(([, q]) => Math.abs(q.top - top) < 1).reduce((b, c) => (near(c[1]) < near(b[1]) ? c : b))[0];
}
