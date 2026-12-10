// Add a Section's search (ours; the oracle's dialog has none read): a box at the top of the category list. Typed
// words find, across every category, the templates whose name, category, words or ALSO_WORDS hold all of them, case and accents
// ignored, grouped under their category names in the list's order, and the saved sections whose names hold them, under
// Saved. The box is a [data-as-search] box, so savedSearch (saved-sections.js) keeps its words and caret through a redraw.
import { ADD_SECTION_GROUPS, savedAddHtml } from './add-section.js';
import { SECTION_TEMPLATES, templateTileHtml } from './section-templates.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const fold = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const wordsOf = (t) => fold(t).split(/\s+/).filter(Boolean);
// The words a template's blocks show: Text without its tags, a Button's label, a Quote's words, an Accordion's items.
const blockWords = (b) => [String(b.html || '').replace(/<[^>]+>/g, ' '), b.label, b.quote, b.source, ...(b.items || []).flatMap((x) => [x?.title, x?.description])];
const holds = (text, words) => { const t = fold(text).replace(/\s+/g, ' '); return words.every((w) => t.includes(w)); };
// Words an author types for a template that its name, category and placeholder words do not hold. Fluid has no Gallery block
// (T8, docs/decisions/0005): "gallery", "photos" or "pictures" means the Images layouts of several pictures, Three in a row and
// Two by two. The one wide picture with a caption is a photo, not a gallery. Only image layouts get these words, so a search
// for them finds no other template (scout shot 16: "gallery" found nothing while "images" found three).
export const ALSO_WORDS = {
  'images-three': 'gallery photos pictures',
  'images-grid': 'gallery photos pictures',
  'images-wide-caption': 'photo',
};

// The hits for query: { cat, key, name } for a template, { cat: 'Saved', entry, name } for a saved section. None for no words.
export function templateHits(query, saved = []) {
  const words = wordsOf(query);
  if (!words.length) return [];
  const cats = ADD_SECTION_GROUPS.flatMap(([, c]) => c);
  const found = SECTION_TEMPLATES.filter(([key, cat, name, blocks]) => holds([cat, name, ALSO_WORDS[key], ...blocks.flatMap(([b]) => blockWords(b))].filter(Boolean).join(' '), words))
    .map(([key, cat, name]) => ({ cat, key, name }))
    .sort((a, b) => cats.indexOf(a.cat) - cats.indexOf(b.cat));
  const mine = (saved || []).filter((x) => Array.isArray(x?.section?.blocks) && holds(x.name, words)).map((entry) => ({ cat: 'Saved', entry, name: entry.name }));
  return [...found, ...mine];
}

// The hits drawn in place of a category's tiles: each category's name over its tiles. No hits: a note and Clear.
export function hitsHtml(hits, size = 'medium') {
  if (!hits.length) return '<div class="as-templates as-hits"><p class="as-note" role="status">No sections match</p><button type="button" class="as-saved-file-btn" data-as-clear>Clear</button></div>';
  const groups = [];
  for (const h of hits) { if (groups.at(-1)?.cat !== h.cat) groups.push({ cat: h.cat, list: [] }); groups.at(-1).list.push(h); }
  const tile = (h) => (h.entry ? `<div class="as-saved-tile">${savedAddHtml(h.entry)}</div>` : templateTileHtml(h.key, h.name));
  return `<div class="as-templates as-hits"><p class="as-hits-count" role="status">${hits.length} section${hits.length === 1 ? '' : 's'} match</p>${groups.map((g) => `<div class="as-hits-group"><h3 class="as-hits-cat">${esc(g.cat)}</h3><div class="as-grid as-hits-grid is-${size}">${g.list.map(tile).join('')}</div></div>`).join('')}</div>`;
}

// The found tiles from the keyboard: ArrowDown in the box goes to the first; on a tile ArrowLeft and ArrowRight go to the
// one before or after, ArrowUp and ArrowDown to the nearest in the row above or below (ArrowUp from the top row back to
// the box), Home and End to the first and last. Caught on the way down, so Saved's own tile keys do not move them too.
const MOVES = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
export function hitKeys(panel) {
  panel.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || !MOVES.includes(e.key)) return;
    const tiles = [...panel.querySelectorAll('.as-hits [data-as-template], .as-hits [data-as-saved]')], k = e.key;
    if (!tiles.length) return;
    if (e.target.matches?.('[data-as-search]')) { if (k === 'ArrowDown') { e.preventDefault(); tiles[0].focus(); } return; }
    const i = tiles.indexOf(e.target);
    if (i < 0) return;
    e.preventDefault(); e.stopPropagation();
    const to = k === 'ArrowLeft' ? tiles[i - 1] : k === 'ArrowRight' ? tiles[i + 1] : k === 'Home' ? tiles[0] : k === 'End' ? tiles.at(-1)
      : across(tiles, e.target, k === 'ArrowDown') || (k === 'ArrowUp' ? panel.querySelector('[data-as-search]') : null);
    to?.focus();
  }, true);
}
// The tile in the next row down (or up) whose middle is nearest this one's, read from the drawn boxes.
function across(tiles, at, down) {
  const a = at.getBoundingClientRect(), mid = (q) => q.left + q.width / 2;
  const rows = tiles.map((t) => [t, t.getBoundingClientRect()]).filter(([, q]) => (down ? q.top >= a.bottom - 1 : q.bottom <= a.top + 1));
  if (!rows.length) return null;
  const top = (down ? Math.min : Math.max)(...rows.map(([, q]) => q.top)), near = (q) => Math.abs(mid(q) - mid(a));
  return rows.filter(([, q]) => Math.abs(q.top - top) < 1).reduce((b, c) => (near(c[1]) < near(b[1]) ? c : b))[0];
}
