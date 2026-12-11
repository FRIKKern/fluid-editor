// Site Styles' Search styles box (ours): typed words list every style row whose name holds them all, any case, any
// accents, each with the views that lead to it. A press on a hit (Enter on the first) opens its view with the row
// focused and briefly marked; nothing is written, so there is no undo step. An empty box leaves the cards as they are.
import { siteStylesHtml, SUB } from './site-styles.js';
import { TIERS, TIER_NAMES } from './button-tiers.js';
import { FONT_ROWS, valueHits, valueHitHtml } from './ss-search-values.js';
import { VARS, BASE_VARS, resolveSiteStyles } from './site-style-packs.js';
import { SWATCHES } from './site-palette.js';

// The box's words, kept while the panel redraws; editor.js passes them to siteStylesHtml as opts.styleQuery.
export const styleSearch = { query: '' };

const TOP = ['Fonts', 'Colors', 'Buttons', 'Forms', 'Miscellaneous'];
// Views whose rows hang on a pick made elsewhere (a theme, a form element, an assigned style), or that hold no named rows.
const SKIP = new Set(['ButtonTier', 'ThemeRows', 'TypeSheet', 'FormColors', 'EditPalette', 'AssignRow', 'FormOption', 'FormFont']);
// A row as subHtml draws it: a slider, a list, or a group of choices that store one key; and Fonts' Base Size, whose box
// stores styles.base (scout 8: before, "size" found only Fonts > Buttons' Size).
const ROW_MARKS = [
  /<div class="ss-slide"><span>([^<]+)<\/span><input type="text" data-ss-set="([^"]+)"/g,
  /<div class="ss-sel-row[^"]*"><span>([^<]+)<\/span><button type="button" class="ss-sel" data-ss-select="([^"]+)"/g,
  /role="(?:radio)?group" aria-label="([^"]+)"><button[^>]*data-ss-set="([^"]+)"/g,
  /<div class="ss-base"><span>([^<]+)<\/span><input class="ss-(base)-in"/g,
];
const trail = (view) => { const out = []; for (let v = view; v; v = SUB[v]?.[0]) out.unshift(SUB[v]?.[1] || v); return out; };
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function rowsOf(view, trailNames, opts = {}, tier = '') {
  let html = '';
  try { html = siteStylesHtml(null, view, [], opts); } catch { return []; }
  const found = ROW_MARKS.flatMap((re) => [...html.matchAll(re)].map((m) => ({ at: m.index, label: m[1].trim(), key: m[2] })));
  const units = new Map([...html.matchAll(/data-ss-set="([^"]+)" data-unit="([^"]*)"/g)].map((m) => [m[1], m[2]])); // a slider's unit, for Compare's list (ss-changes.js)
  return found.sort((a, b) => a.at - b.at).map(({ label, key }) => ({ view, tier, path: [...trailNames, label].join(' > '), label, key, unit: units.get(key) || '' }));
}
let index = null;
// Every row once, in panel order: { view, tier, path, label, key, unit }. Rows with the same path (the three button types' rows in
// Fonts > Buttons) are one hit, the first.
export function styleRowIndex() {
  if (index) return index;
  const all = [
    ...TOP.flatMap((v) => rowsOf(v, [v])),
    ...Object.keys(SUB).filter((v) => !SKIP.has(v)).flatMap((v) => rowsOf(v, trail(v))),
    ...TIERS.flatMap((t) => rowsOf('ButtonTier', ['Buttons', TIER_NAMES[t]], { tier: t }, t)),
  ];
  const seen = new Set();
  index = all.filter((r) => { const id = `${r.view}|${r.tier}|${r.path}`; if (seen.has(id)) return false; seen.add(id); return true; });
  return index;
}
// The palette's five colours (Edit Palette draws them only as swatches, so the name index leaves them out): found by the
// colour they hold, as #hex.
const PALETTE_ROWS = SWATCHES.map(([label, key]) => ({ view: 'EditPalette', tier: '', key, label, path: `Colors > Edit Palette > ${label}`,
  value: (styles) => (resolveSiteStyles(styles).vars || BASE_VARS)[VARS.indexOf(key)] }));
// The rows whose name holds every typed word, then those whose shown value holds the typed text (ss-search-values.js), each
// with its valueHit; none for an empty box. styles: the site's styles as they stand.
export function styleRowHits(query, styles = null) {
  const words = fold(query || '').split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const named = styleRowIndex().filter((r) => { const name = fold(r.label); return words.every((w) => name.includes(w)); });
  const draw = (view, tier) => siteStylesHtml(styles, view, [], tier ? { tier } : {});
  return [...named, ...valueHits([...styleRowIndex(), ...FONT_ROWS, ...PALETTE_ROWS].filter((r) => !named.includes(r)), styles, query, draw).map((h) => ({ ...h.row, valueHit: h }))];
}
// The box, and with words in it the hits that stand in for the cards ('' when it is empty).
export function styleSearchHtml(query = '', styles = null) {
  const box = `<div class="ss-find"><input type="text" class="ss-find-q" aria-label="Search styles" placeholder="Search styles" value="${esc(query)}"></div>`;
  if (!query.trim()) return { box, hits: '' };
  const hit = (r) => `<button type="button" class="ss-find-hit" data-ss-view="${r.view}"${r.tier ? ` data-ss-tier="${r.tier}"` : ''} data-ss-hit="${esc(r.key)}">${r.valueHit ? valueHitHtml(r.valueHit) : `<span class="ss-find-l">${esc(r.label)}</span>`}<span class="ss-find-p">${esc(r.path.slice(0, -r.label.length - 3))}</span></button>`;
  const hits = styleRowHits(query, styles);
  return { box, hits: `<div class="ss-find-hits">${hits.map(hit).join('') || '<p class="ss-rf-none">No matching styles</p>'}</div>` };
}

// The box's keys and a hit's press. render draws the panel again. The hit's own data-ss-view opens the view through the
// panel's click handler; this focuses and marks the row once that view is drawn. Escape with words in the box (or on a hit)
// empties it and shows the cards, the focus in the box, as Add a Section's search does; only the next Escape closes Site
// Styles (ss-sheet.js leaves a prevented Escape alone). Closing Site Styles empties it too, so it never reopens on old hits.
export function bindStyleSearch(panel, render) {
  const hits = () => [...panel.querySelectorAll('.ss-find-hit')];
  new MutationObserver(() => { if (panel.hidden) styleSearch.query = ''; }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  panel.addEventListener('input', (e) => {
    if (!e.target.matches?.('.ss-find-q')) return;
    const at = e.target.selectionStart;
    styleSearch.query = e.target.value; render();
    const q = panel.querySelector('.ss-find-q'); q?.focus(); q?.setSelectionRange(at, at);
  });
  panel.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    const t = e.target, list = hits();
    if (e.key === 'Escape' && styleSearch.query && t.matches?.('.ss-find-q, .ss-find-hit')) {
      e.preventDefault(); e.stopPropagation();
      styleSearch.query = ''; render();
      panel.querySelector('.ss-find-q')?.focus({ preventScroll: true });
      return;
    }
    if (t.matches?.('.ss-find-q')) {
      if (e.key === 'Enter' && list[0]) { e.preventDefault(); list[0].click(); }
      else if (e.key === 'ArrowDown' && list[0]) { e.preventDefault(); list[0].focus(); }
      return;
    }
    if (!t.matches?.('.ss-find-hit') || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    const at = list.indexOf(t) + (e.key === 'ArrowDown' ? 1 : -1);
    (at < 0 ? panel.querySelector('.ss-find-q') : list[Math.min(at, list.length - 1)])?.focus();
  });
  panel.addEventListener('click', (e) => {
    const key = e.target.closest?.('[data-ss-hit]')?.dataset.ssHit;
    if (!key) return;
    styleSearch.query = ''; // back on the cards, the box is empty again
    setTimeout(() => {
      const el = [...panel.querySelectorAll('[data-ss-set], [data-ss-select], [data-ss-fontrow], [data-pal-swatch], .ss-base-in')].find((x) => (x.dataset.ssSet ?? x.dataset.ssSelect ?? x.dataset.ssFontrow ?? x.dataset.palSwatch ?? (x.matches('.ss-base-in') ? 'base' : null)) === key);
      if (!el) return;
      const row = el.closest('.ss-slide, .ss-sel-row, .ss-base, [role="group"], [role="radiogroup"]') || el;
      el.focus();
      row.classList.add('ss-found');
      setTimeout(() => row.classList.remove('ss-found'), 1600);
    });
  });
}
