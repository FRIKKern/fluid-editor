// Add a Section's search (ours): a box at the top of the category list. Its words, case and accents ignored, find every
// section template whose name, category or own words (its headings, text, button labels, quotes, block kinds) hold all
// of them, and every Saved section whose name does; the hits replace the category's tiles, grouped under Saved then
// the categories in the list's order. Nothing is stored. Every import is read inside a function only (an import loop
// through add-section.js).
import { SECTION_TEMPLATES, templateTileHtml } from './section-templates.js';
import { ADD_SECTION_GROUPS, savedAddHtml } from './add-section.js';
import { tileAcross } from './saved-sections.js';

const fold = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const words = (t) => fold(t).split(/\s+/).filter(Boolean);
const strip = (h) => String(h ?? '').replace(/<[^>]+>/g, ' ');
const blockText = (b) => [b.type, strip(b.html), b.label, b.quote, b.source, ...(b.items || []).map((x) => `${x.title} ${x.description}`)].filter(Boolean).join(' ');
const holds = (text, q) => { const t = words(text).join(' '); return q.every((w) => t.includes(w)); };

// The hits for a query: { cat: 'Saved', entry } for a saved section, { cat, key, name } for a template. An empty query finds nothing.
export function templateHits(query, saved = []) {
  const q = words(query);
  if (!q.length) return [];
  const order = ADD_SECTION_GROUPS.flatMap(([, cats]) => cats);
  const kept = (Array.isArray(saved) ? saved : []).filter((x) => Array.isArray(x?.section?.blocks) && holds(x.name, q)).map((entry) => ({ cat: 'Saved', entry }));
  const tpl = SECTION_TEMPLATES.filter(([, cat, name, blocks]) => holds(`${name} ${cat} ${blocks.map(([b]) => blockText(b)).join(' ')}`, q))
    .map(([key, cat, name]) => ({ cat, key, name }))
    .sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat));
  return [...kept, ...tpl];
}

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// The hits drawn in place of a category's tiles: each group's name over its tiles, or No sections match with Clear.
export function hitsHtml(hits, size = 'medium') {
  if (!hits.length) return '<div class="as-templates as-hits"><p class="as-note" role="status">No sections match</p><button type="button" class="as-saved-file-btn" data-as-find-clear>Clear</button></div>';
  const cats = [...new Set(hits.map((h) => h.cat))];
  return `<div class="as-templates as-hits">${cats.map((cat) => {
    const mine = hits.filter((h) => h.cat === cat);
    const tiles = cat === 'Saved'
      ? `<div class="as-saved-list">${mine.map((h) => `<div class="as-saved-tile">${savedAddHtml(h.entry)}</div>`).join('')}</div>`
      : `<div class="as-grid is-${esc(size)}">${mine.map((h) => templateTileHtml(h.key)).join('')}</div>`;
    return `<h3 class="as-page-title">${esc(cat)}</h3>${tiles}`;
  }).join('')}</div>`;
}

// The found tiles from the keyboard: ArrowLeft and ArrowRight to the tile before or after, ArrowUp and ArrowDown to the
// nearest one in the row above or below, Home and End to the first and last; Enter adds, as a press does.
export function hitKeys(panel) {
  panel.addEventListener('keydown', (e) => {
    const at = e.target.closest?.('.as-hits [data-as-template], .as-hits [data-as-saved]');
    if (!at || e.metaKey || e.ctrlKey || e.altKey) return;
    const tiles = [...panel.querySelectorAll('.as-hits [data-as-template], .as-hits [data-as-saved]')], i = tiles.indexOf(at), k = e.key;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(k)) return;
    e.preventDefault();
    const to = k === 'ArrowLeft' ? tiles[i - 1] : k === 'ArrowRight' ? tiles[i + 1] : k === 'Home' ? tiles[0] : k === 'End' ? tiles.at(-1)
      : tileAcross(tiles, at, k === 'ArrowDown');
    to?.focus();
  });
}
