// Add a Section's search (ours): a box at the top of the category list finds section templates across every category.
// A template is found when its name, its category or the words it holds (its blocks' text, labels and kinds) hold every
// word typed, case and accents ignored; Saved sections are found by name. The hits stand in place of the category's
// tiles, grouped under their category names, Saved first. Nothing is stored: the box's words live in savedSearch's state.
import { savedAddHtml } from './add-section.js';
import { SECTION_TEMPLATES, templateTileHtml } from './section-templates.js';
import { tileAcross } from './saved-sections.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const fold = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const wordsOf = (t) => fold(t).split(/\s+/).filter(Boolean);
const plain = (html) => String(html ?? '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&');
// What a block says: its text, a button's or stand-in's label, a quote and its source, an accordion's rows; and its
// kind, but for text, which every template has.
const blockWords = (b) => [b.type === 'text' ? '' : b.type, plain(b.html), b.label, b.standin, b.quote, b.source, b.formName,
  ...(b.items || []).flatMap((x) => [x.title, x.description]), ...(b.fields || []).map((x) => x.label)].filter(Boolean).join(' ');
let haystacks = null;
const haystackOf = (t) => {
  haystacks ||= new Map(SECTION_TEMPLATES.map(([key, cat, name, blocks]) => [key, fold([name, cat, ...blocks.map(([b]) => blockWords(b))].join(' '))]));
  return haystacks.get(t[0]);
};

// The hits for a query: [{ cat, key, name }] for templates in SECTION_TEMPLATES' order, after [{ cat: 'Saved', entry, name }]
// for saved sections. No words typed, no hits.
export function templateHits(query, saved = []) {
  const want = wordsOf(query);
  if (!want.length) return [];
  const all = (text) => want.every((w) => text.includes(w));
  const mine = (Array.isArray(saved) ? saved : []).filter((x) => Array.isArray(x?.section?.blocks) && all(fold(x.name)))
    .map((entry) => ({ cat: 'Saved', entry, name: entry.name }));
  const tpl = SECTION_TEMPLATES.filter((t) => all(haystackOf(t))).map(([key, cat, name]) => ({ cat, key, name }));
  return [...mine, ...tpl];
}

// The hits drawn: each category's name over its tiles, as the category draws them; a press adds the section.
// None: a note and Clear, which empties the box.
export function hitsHtml(hits, size = 'medium') {
  if (!hits.length) return '<div class="as-templates as-hits"><p class="as-note" role="status">No sections match</p><button type="button" class="as-saved-file-btn" data-as-clear>Clear</button></div>';
  const cats = [...new Set(hits.map((h) => h.cat))];
  const group = (cat) => {
    const mine = hits.filter((h) => h.cat === cat);
    const tiles = mine.map((h) => (h.entry ? `<div class="as-saved-tile">${savedAddHtml(h.entry)}</div>` : templateTileHtml(h.key, h.name))).join('');
    return `<h3 class="as-hit-cat">${esc(cat)}</h3><div class="as-grid is-${size}">${tiles}</div>`;
  };
  return `<div class="as-templates as-hits" role="region" aria-label="Sections found">${cats.map(group).join('')}</div>`;
}

// The found tiles from the keyboard: ArrowLeft and ArrowRight go to the tile before or after across the groups, ArrowUp
// and ArrowDown to the nearest tile in the row above or below as drawn, Home and End to the first and last.
export function hitKeys(panel) {
  panel.addEventListener('keydown', (e) => {
    const at = e.target.closest?.('.as-hits [data-as-template], .as-hits [data-as-saved]'), k = e.key;
    if (!at || e.metaKey || e.ctrlKey || e.altKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(k)) return;
    e.preventDefault();
    const tiles = [...panel.querySelectorAll('.as-hits [data-as-template], .as-hits [data-as-saved]')], i = tiles.indexOf(at);
    const to = k === 'ArrowLeft' ? tiles[i - 1] : k === 'ArrowRight' ? tiles[i + 1] : k === 'Home' ? tiles[0] : k === 'End' ? tiles.at(-1)
      : tileAcross(tiles, at, k === 'ArrowDown');
    to?.focus();
  });
}
