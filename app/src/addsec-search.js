// Add a Section's search (ours): the box at the top of the category list finds templates across every category by
// their name, category and words, and Saved sections by name; every typed word must be held, case and accents ignored.
// The hits take the place of the category's tiles, grouped under their category names in the list's order.
// Bindings from the modules below are read only when called: add-section.js imports this module.
import { ADD_SECTION_GROUPS, savedAddHtml } from './add-section.js';
import { SECTION_TEMPLATES, templateTileHtml } from './section-templates.js';
import { tileAcross } from './saved-sections.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const fold = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const words = (t) => fold(t).split(/\s+/).filter(Boolean);
const plain = (t) => String(t ?? '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&');
// A template's words: what its blocks say (texts, buttons, quotes, accordion items).
const blockWords = (b) => [b.html, b.label, b.quote, b.source, ...(b.items || []).flatMap((i) => [i.title, i.description])].map(plain).join(' ');
const holds = (text, ws) => { const t = words(text).join(' '); return ws.every((w) => t.includes(w)); };

// [{ cat, key, name, saved? }]: Saved's matches first, then each category's templates, in the list's order. [] for no words.
export function templateHits(query, saved = []) {
  const ws = words(query);
  if (!ws.length) return [];
  const mine = (Array.isArray(saved) ? saved : []).filter((x) => Array.isArray(x?.section?.blocks) && holds(x.name, ws))
    .map((x) => ({ cat: 'Saved', key: x.id, name: x.name, saved: x }));
  const cats = ADD_SECTION_GROUPS.flatMap(([, c]) => c);
  const tpl = cats.flatMap((cat) => SECTION_TEMPLATES.filter((t) => t[1] === cat && holds(`${t[2]} ${t[1]} ${t[3].map(([b]) => blockWords(b)).join(' ')}`, ws))
    .map(([key, , name]) => ({ cat, key, name })));
  return [...mine, ...tpl];
}

// The hits' tiles under their category names; a press adds the section as its category's tile does. None: a note and Clear.
export function hitsHtml(hits, size = 'medium') {
  if (!hits.length) return '<div class="as-templates as-hits" data-as-hits><p class="as-note" role="status">No sections match</p><button type="button" class="as-saved-file-btn" data-as-clear>Clear</button></div>';
  const cats = [...new Set(hits.map((h) => h.cat))];
  const group = (cat) => {
    const of = hits.filter((h) => h.cat === cat);
    const tiles = cat === 'Saved'
      ? `<div class="as-saved-list">${of.map((h) => `<div class="as-saved-tile">${savedAddHtml(h.saved)}</div>`).join('')}</div>`
      : `<div class="as-grid is-${size}">${of.map((h) => templateTileHtml(h.key, h.name)).join('')}</div>`;
    return `<h3 class="as-page-title">${esc(cat)}</h3>${tiles}`;
  };
  return `<div class="as-templates as-hits" data-as-hits>${cats.map(group).join('')}</div>`;
}

// The found tiles from the keyboard: ArrowLeft and ArrowRight go to the tile before or after, ArrowUp and ArrowDown to the
// nearest one in the row above or below as drawn, Home and End to the first and last.
const TILE = '[data-as-hits] [data-as-template], [data-as-hits] [data-as-saved]';
export function hitKeys(panel) {
  panel.addEventListener('keydown', (e) => {
    const at = e.target.closest?.(TILE), k = e.key;
    if (!at || e.metaKey || e.ctrlKey || e.altKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(k)) return;
    e.preventDefault();
    const tiles = [...panel.querySelectorAll(TILE)], i = tiles.indexOf(at);
    const to = k === 'ArrowLeft' ? tiles[i - 1] : k === 'ArrowRight' ? tiles[i + 1] : k === 'Home' ? tiles[0] : k === 'End' ? tiles.at(-1)
      : tileAcross(tiles, at, k === 'ArrowDown');
    to?.focus();
  });
}
