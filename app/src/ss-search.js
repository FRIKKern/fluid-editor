// Site Styles' Search styles box (ours, not read on the oracle): under the cards' title, typed words list every style row
// whose name holds them all (case and accents ignored), each with the path to it. A press on a hit, or Enter on the first,
// opens that row's view with the row focused and briefly marked. Nothing is written.
import { SUB } from './site-styles.js';
import { TIERS, TIER_NAMES } from './button-tiers.js';

// A row: [label, key, selector]. key is its data-ss-set or data-ss-select value; the selector, when given, finds a row
// that has neither.
const at = (k) => (label, key = '', sel = '') => [label, key ? `type.${k}.${key}` : `type.${k}.font`, sel || (key ? '' : `[data-ss-fontrow="${k}"]`)];
const lists = (r) => [r('Font'), r('Style', 'style'), r('Weight', 'weight')];
const typeRows = (k, sizes) => { const r = at(k); return [...lists(r), r('Line Height', 'lh'), r('Letter Spacing', 'ls'), r('Text Transform', 'tt'), ...sizes]; };
// [view, crumbs between the view and the row, rows, button type].
const VIEWS = () => [
  ['Fonts', [], [['Base Size', 'base', '.ss-base-in']]],
  ['Headings', [], [...typeRows('h', [1, 2, 3, 4].map((n) => [`Heading ${n}`, `type.h.s${n}`])), ['Scale', 'type.h.scale']]],
  ['Paragraphs', [], typeRows('p', [1, 2, 3].map((n) => [`Paragraph ${n}`, `type.p.s${n}`]))],
  ...TIERS.map((t) => { const r = at(t); return ['FontButtons', [TIER_NAMES[t]], [...lists(r), r('Letter Spacing', 'ls'), r('Text Transform', 'tt'), r('Size', 'size')]]; }),
  ['FontMisc', [], [...typeRows('misc', []), ['Size', 'type.misc.size']]],
  ...TIERS.map((t) => ['ButtonTier', [TIER_NAMES[t]], [['Font', '', '[data-ss-tierfont]'], ['Shape', 'tier-shape'], ['Outline', `buttons.${t}.outline`], ['Padding', `buttons.${t}.pad`], ['Hover effect', `buttons.${t}.hover`]], t]),
  ['Forms', [], [['Field Shape', 'form-shape'], ['Field Fill', '', '[data-ss-ffill]'], ['Border', '', '[data-ss-fborder]'], ['Border Thickness', '', '[data-ss-fthickin]'], ['Padding', 'forms.pad']]],
  ['FormSpacing', [], [['Space Below Label', 'forms.label'], ['Space Below Description', 'forms.desc'], ['Space Below Caption', 'forms.cap'], ['Space Between Fields', 'forms.fields'], ['Space Between Columns', 'forms.cols']]],
  ['Spacing', [], [['Page Width (Max)', 'space.width'], ['Site Margin', 'space.margin']]],
  ['Animations', [], [['Style', 'anim.style'], ['Speed', 'anim.speed']]],
  ['Links', [], [['Underline', 'links.underline'], ['Thickness', 'links.thick'], ['Offset', 'links.offset'], ['Hover Color', 'links.hover']]],
];

// The titles from the view up to the cards, from SUB; a button type's view is titled by its type.
const trail = (view) => { const out = []; for (let v = view; v; v = SUB[v]?.[0]) { if (v !== 'ButtonTier') out.unshift(SUB[v]?.[1] || v); } return out; };
let index = null;
function rowIndex() {
  index ||= VIEWS().flatMap(([view, crumbs, rows, tier]) => rows.map(([label, key, sel]) => ({
    view, label, key, tier, path: [...trail(view), ...crumbs, label].join(' > '),
    sel: sel || `[data-ss-set="${key}"], [data-ss-select="${key}"]`,
  })));
  return index;
}

const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Every row whose name holds every typed word, in panel order; no words, no hits.
export function styleRowHits(query) {
  const words = fold(String(query || '')).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return rowIndex().filter((r) => { const n = fold(r.label); return words.every((w) => n.includes(w)); });
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// The box, and under it the hits or No matching styles. hasQuery tells the panel to leave the cards out.
export function styleSearchHtml(query = '') {
  const box = `<div class="ss-find"><input type="text" class="ss-find-q" aria-label="Search styles" placeholder="Search styles" value="${esc(query)}"></div>`;
  if (!query.trim()) return box;
  const hits = styleRowHits(query);
  if (!hits.length) return `${box}<p class="ss-rf-none ss-find-none" role="status">No matching styles</p>`;
  return `${box}<div class="ss-find-hits" role="group" aria-label="Matching styles">${hits.map((h, i) => `<button type="button" class="ss-find-hit" data-ss-hit="${i}" aria-label="${esc(h.path)}"><span class="ss-find-n">${esc(h.label)}</span><span class="ss-find-p">${esc(h.path.split(' > ').slice(0, -1).join(' > '))}</span></button>`).join('')}</div>`;
}

// The keys in the box and on the hits: ArrowDown and ArrowUp move between the box and the hits; Enter in the box opens
// the first hit. Returns the hit index to open, or null.
export function styleFindKey(e, root) {
  const box = e.target.closest?.('.ss-find-q'), hit = e.target.closest?.('[data-ss-hit]');
  if (!box && !hit) return null;
  const hits = [...root.querySelectorAll('[data-ss-hit]')], i = hit ? hits.indexOf(hit) : -1;
  if (box && e.key === 'Enter' && hits.length) { e.preventDefault(); return 0; }
  const to = { ArrowDown: i + 1, ArrowUp: i - 1 }[e.key];
  if (to === undefined || (!hits.length && box)) return null;
  e.preventDefault();
  (to < 0 ? root.querySelector('.ss-find-q') : hits[Math.min(to, hits.length - 1)])?.focus();
  return null;
}

// After the hit's view is drawn: its row takes the focus and a mark for a moment.
export function markStyleRow(root, hit) {
  const el = root.querySelector(hit.sel);
  if (!el) return;
  el.focus({ preventScroll: true });
  el.scrollIntoView?.({ block: 'center' });
  const row = el.closest('.ss-slide, .ss-sel-row, .ss-fline, .ss-pad-row, .ss-base, .ss-fx-grid, .ss-speeds') || el;
  row.classList.add('ss-find-mark');
  setTimeout(() => row.classList.remove('ss-find-mark'), 1600);
}
