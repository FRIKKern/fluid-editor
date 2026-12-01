// Add a Section's Search (ours): a box at the top of the category list finds section templates across every category by
// the words of their name, their category and their blocks' kinds and labels, and Saved sections by their name. Every
// typed word must be there; case and accents are ignored. The hits replace the category's tiles, grouped under Saved and
// then the category names in list order. Nothing is stored. Everything here is read at call time, never at load: this
// module and add-section.js import each other through section-templates.js.
import { ADD_SECTION_GROUPS, savedMapSvg } from './add-section.js';
import { SECTION_TEMPLATES, templateSection } from './section-templates.js';
import { tileAcross } from './saved-sections.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const fold = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const wordsOf = (t) => fold(t).split(/\s+/).filter(Boolean);
const holds = (hay, query) => wordsOf(query).every((w) => hay.includes(w));
// A template's words: its name and category, and each block's kind and label (a Quote stand-in, a button's words).
const templateWords = ([, cat, name, blocks]) => fold([name, cat, ...blocks.flatMap(([b]) => [b.type, b.label, b.standin])].filter(Boolean).join(' '));

// [{ cat, key, name, section? }]: Saved hits first (key: the entry's id, section: its section), then templates by category
// in the list's order, each category's in their own order. An empty query finds nothing.
export function templateHits(query, saved = []) {
  if (!wordsOf(query).length) return [];
  const order = ADD_SECTION_GROUPS.flatMap(([, cats]) => cats);
  const rank = (cat) => { const i = order.indexOf(cat); return i < 0 ? order.length : i; };
  const mine = (Array.isArray(saved) ? saved : []).filter((x) => Array.isArray(x?.section?.blocks) && holds(fold(x.name), query))
    .map((x) => ({ cat: 'Saved', key: x.id, name: x.name, section: x.section }));
  const tpl = SECTION_TEMPLATES.map((t, i) => [t, i]).filter(([t]) => holds(templateWords(t), query))
    .sort(([a, i], [b, j]) => rank(a[1]) - rank(b[1]) || i - j).map(([[key, cat, name]]) => ({ cat, key, name }));
  return [...mine, ...tpl];
}

// The hits as tiles under their category's name, at the chosen view size; a press adds the section as its category's tile
// does. No hits: a note and Clear.
export function hitsHtml(hits, size) {
  if (!hits.length) return '<div class="as-templates as-hits"><p class="as-note" role="status">No sections match</p><button type="button" class="as-saved-file-btn" data-as-find-clear>Clear</button></div>';
  const cats = [...new Set(hits.map((h) => h.cat))];
  let n = 0;
  const tile = (h) => (h.cat === 'Saved'
    ? `<button type="button" class="as-tile as-tile-wide as-tpl" data-as-hit data-as-saved-hit="${esc(h.key)}" aria-label="Add ${esc(h.name)}">${savedMapSvg(h.section)}<strong>${esc(h.name)}</strong></button>`
    : `<button type="button" class="as-tile as-tile-wide as-tpl" data-as-hit data-as-template="${esc(h.key)}" aria-label="Add ${esc(h.name)}">${savedMapSvg(templateSection(h.key, () => `map-${n++}`))}<strong>${esc(h.name)}</strong></button>`);
  return `<div class="as-templates as-hits"><div class="as-hit-list">${cats.map((c) => `<h3 class="as-hit-head">${esc(c)}</h3><div class="as-hit-grid is-${size}">${hits.filter((h) => h.cat === c).map(tile).join('')}</div>`).join('')}</div></div>`;
}

// The found tiles from the keyboard: ArrowLeft and ArrowRight to the tile before or after, ArrowUp and ArrowDown to the
// nearest one in the row above or below, Home and End to the first and last.
export function hitKeys(panel) {
  panel.addEventListener('keydown', (e) => {
    const at = e.target.closest?.('[data-as-hit]'), k = e.key;
    if (!at || e.metaKey || e.ctrlKey || e.altKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(k)) return;
    e.preventDefault();
    const tiles = [...panel.querySelectorAll('[data-as-hit]')], i = tiles.indexOf(at);
    const to = k === 'ArrowLeft' ? tiles[i - 1] : k === 'ArrowRight' ? tiles[i + 1] : k === 'Home' ? tiles[0] : k === 'End' ? tiles.at(-1)
      : tileAcross(tiles, at, k === 'ArrowDown');
    to?.focus();
  });
}
