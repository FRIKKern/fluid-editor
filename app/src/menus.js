// Floating menus drawn like the oracle's (gap review screenshots, 2026-11-03):
//   Add Block  a 320 by 500 panel over the section's top left: a Search box, then six groups of
//              tiles in two columns, scrolling together (parity/findings/U5.json).
//   Layers     a 240 by 500 panel under the Layers button: "Layers", then one row per block
//              front to back (type icon and name, text blocks by their first words), sortable.
//   Context    right-click on a block: Copy, Paste, Duplicate, Delete | Copy Properties, Paste
//              Properties | Stack, Arrange | Hide on desktop, Hide on mobile, with shortcuts.
// Our icons are our own (O2). Items marked data-unbuilt are shown but not built yet.
import { SEARCH_WORDS } from './search-words.js';
import { nearHtml } from './add-block-fuzzy.js';
import { favGroupHtml, starHtml } from './block-favs.js';
import { phoneMarkHtml } from './phone-overrides.js';

const svg = (d, w = 16) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const TYPE_ICON = {
  Stack: '<rect x="4" y="5" width="6" height="6"/><rect x="14" y="5" width="6" height="6"/><path d="M5 17h14"/><path d="M16 14l3 3-3 3"/>',
  Text: '<path d="M6 6h12M12 6v13"/>',
  Image: '<rect x="4" y="5" width="16" height="14" rx="1"/><path d="M4 16l5-5 4 4 3-3 4 4"/>',
  Button: '<rect x="4" y="7" width="16" height="10" rx="1.5"/><path d="M8 12h8"/>',
  Video: '<rect x="4" y="6" width="16" height="12" rx="1"/><path d="M10.5 9.5v5l4-2.5z"/>',
  Form: '<path d="M8 7h11M8 12h11M8 17h11"/><circle cx="5" cy="7" r=".8" fill="currentColor"/><circle cx="5" cy="12" r=".8" fill="currentColor"/><circle cx="5" cy="17" r=".8" fill="currentColor"/>',
  Accordion: '<rect x="4" y="5" width="16" height="4" rx="1"/><path d="M6 13h12M6 17h12"/>',
  Shape: '<path d="M5 19l5-9 5 9z"/><circle cx="16" cy="8" r="3"/>',
  Scrolling: '<rect x="3" y="7" width="18" height="10" rx="1"/><path d="M7 12h3M14 12h3"/>',
  Line: '<path d="M4 12h16"/>',
  'Upright Line': '<path d="M12 4v16"/>',
  Code: '<path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/>',
  Embed: '<path d="M8 6H5v12h3M16 6h3v12h-3"/><path d="M11 9l2 6"/>',
  Product: '<path d="M5 9h14l-1 10H6z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>',
  'Pricing Plan': '<path d="M4 12l8-8h8v8l-8 8z"/><circle cx="16" cy="8" r="1"/>',
  Donation: '<path d="M12 19s-7-4.5-7-9.5A3.5 3.5 0 0 1 12 8a3.5 3.5 0 0 1 7 1.5c0 5-7 9.5-7 9.5z"/>',
  Scheduling: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  Summary: '<rect x="4" y="5" width="7" height="14"/><rect x="13" y="5" width="7" height="14"/>',
  Newsletter: '<rect x="4" y="6" width="16" height="12"/><path d="M4 7l8 6 8-6"/>',
  Quote: '<path d="M6 17l2-5H6V7h5v5l-2 5zM14 17l2-5h-2V7h5v5l-2 5z"/>',
  Audio: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>',
  Calendar: '<rect x="4" y="6" width="16" height="14"/><path d="M4 10h16M8 4v4M16 4v4"/>',
  Map: '<path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
  Menu: '<path d="M8 4v7M5 4v4a3 3 0 0 0 6 0V4M8 11v9M17 4c-2 1-3 4-3 7h3v9"/>',
  Chart: '<path d="M5 20V10M12 20V5M19 20v-7"/>',
  Markdown: '<rect x="3" y="6" width="18" height="12"/><path d="M6 15V9l3 3 3-3v6M17 9v6M15 13l2 2 2-2"/>',
  'Social Links': '<circle cx="6" cy="12" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 11l8-4M8 13l8 4"/>',
  'Search Field': '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  'Page Link': '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  'Tag Cloud': '<path d="M7 18a4 4 0 0 1 0-8 5 5 0 0 1 10-1 4 4 0 0 1 0 9z"/>',
  RSS: '<path d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8"/><circle cx="6" cy="18" r="1"/>',
  Archive: '<rect x="4" y="5" width="16" height="4"/><path d="M6 9v10h12V9M10 13h4"/>',
  Instagram: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3.5"/>',
  Tock: '<path d="M6 6h12M12 6v13M8 19h8"/>',
  SoundCloud: '<path d="M4 16v-3M7 17v-6M10 17V9M13 17V7a5 5 0 0 1 5 5 2.5 2.5 0 0 1 0 5z"/>',
  Flickr: '<circle cx="8" cy="12" r="3.5"/><circle cx="16" cy="12" r="3.5"/>',
  OpenTable: '<circle cx="9" cy="12" r="5"/><circle cx="19" cy="12" r="1.5"/>',
  Zola: '<path d="M6 6h12L6 18h12"/>',
  Bandsintown: '<path d="M5 19V5M5 19h14M10 19v-7M15 19V9"/>',
};
// The Layers row of a shape is a filled square, whatever the shape's color (parity/findings/LAYERS.json).
const LP_SHAPE = '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect width="22" height="22" fill="currentColor"/></svg>';
const GROUPS = [
  ['Essentials', ['Text', 'Image', 'Button', 'Video', 'Form', 'Accordion', 'Shape', 'Scrolling', 'Line']],
  ['Sell', ['Product', 'Pricing Plan', 'Donation', 'Scheduling']],
  ['Display', ['Summary', 'Newsletter', 'Quote', 'Audio', 'Calendar', 'Map', 'Menu', 'Chart']],
  ['Code', ['Code', 'Markdown', 'Embed']],
  ['Links', ['Social Links', 'Search Field', 'Page Link', 'Tag Cloud', 'RSS', 'Archive']],
  ['Integrations', ['Instagram', 'Tock', 'SoundCloud', 'Flickr', 'OpenTable', 'Zola', 'Bandsintown']],
];

const OWN_WORDS = { 'Upright Line': ['upright line', 'vertical line', 'vertical divider', 'vertical rule'] };
// The tiles' names, in the menu's order, of the types given ([name, ...] rows).
export const addTileNames = (types) => GROUPS.flatMap(([, list]) => list).filter((n) => types.some(([t]) => t === n));
// recent: the block types added last (recent-blocks.js), drawn as a Recent group of the same tiles right after Essentials,
// so Essentials keeps its place from the first add on and a remembered press still lands on its tile; Search hides it.
// favs: the starred block types (block-favs.js), drawn as a Favourites group above Recent; every tile holds its star.
function addBlockResults(types, query, recent, favs) {
  const q = query.trim().toLowerCase();
  const tile = (n) => `<button type="button" class="am-tile" data-add="${n}" aria-label="${n}">${svg(TYPE_ICON[n] || TYPE_ICON.Shape)}<span>${n}</span>${starHtml(n, favs.includes(n))}</button>`;
  const names = addTileNames(types);
  // Ours, with no tile (the tiles stay as the oracle's): a type found by search alone, from three letters of a word's start.
  const own = q.length < 3 ? [] : Object.entries(OWN_WORDS).filter(([n, ws]) => types.some(([t]) => t === n) && ws.some((w) => w.startsWith(q))).map(([n]) => n);
  const hit = [...names.filter((n) => (SEARCH_WORDS[n] || []).some((w) => w.includes(q))), ...own];
  const grid = (list) => `<div class="am-grid">${list.map(tile).join('')}</div>`;
  const rec = [...new Set(recent)].filter((n) => names.includes(n)).slice(0, 4);
  const recHtml = rec.length ? `<div class="am-head">Recent</div>${grid(rec)}` : '';
  const body = !q ? favGroupHtml(favs, names, grid) + GROUPS.map(([head, list], i) => `<div class="am-head">${head}</div>${grid(list.filter((n) => names.includes(n)))}${i ? '' : recHtml}`).join('')
    : hit.length ? grid(hit) : nearHtml(q, names, SEARCH_WORDS, grid);
  const status = body ? '' : '<p class="am-none">No Results</p>';
  const clear = q ? `<button type="button" class="am-clear" data-am="clear" aria-label="Clear search">${svg('<path d="M6 6l12 12M18 6L6 18"/>', 18)}</button>` : '';
  return { q, body, status, clear };
}

// only: the Phone only or Desktop only switch under Search (phone-only.js), its markup as given.
export function addBlockMenuHtml(types, query = '', recent = [], only = '', favs = []) {
  const { q, body, status, clear } = addBlockResults(types, query, recent, favs);
  return `<label class="am-search">${svg('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', 18)}<input type="search" data-am="search" aria-label="Search" placeholder="Search" value="${query.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}">${clear}</label>${only}<div class="am-body${q ? ' is-search' : ''}"><div class="am-results">${body}</div><div role="status" aria-live="polite" aria-atomic="true">${status}</div></div>`;
}

// Keep Search and the live region mounted. A second miss must not announce the same message again.
export function updateAddBlockSearch(menu, types, recent, favs) {
  const input = menu.querySelector('[data-am="search"]');
  const { q, body, status, clear } = addBlockResults(types, input.value, recent, favs);
  const button = menu.querySelector('[data-am="clear"]');
  if (clear && !button) input.insertAdjacentHTML('afterend', clear);
  if (!clear) button?.remove();
  menu.querySelector('.am-body').classList.toggle('is-search', !!q);
  menu.querySelector('.am-results').innerHTML = body;
  const live = menu.querySelector('[role="status"]');
  if (live.innerHTML !== status) live.innerHTML = status;
}

// A row's eye shows on hover and while picked; a hidden row keeps it, crossed (SECTIONBAR.json, layersList).
const EYE = '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>';
const EYE_OFF = '<path d="M3 3l18 18"/><path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a15.5 15.5 0 0 1-3 3.4M6.5 7.5A15.4 15.4 0 0 0 3 12s4 6 9 6a9 9 0 0 0 4-1"/>';
// A row's lock (block-lock.js) sits before the eye: shown on hover and while picked, and kept while locked.
const LOCK = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>';
export function layersPanelHtml(rows, phone = false) {
  const lock = (r) => `<button type="button" class="lp-lock" data-lock="${r.id}" aria-label="Lock Block" aria-pressed="${!!r.locked}">${svg(LOCK)}</button>`;
  const eye = (r) => (r.hidden
    ? `<button type="button" class="lp-eye" data-unhide="${r.id}" aria-label="Display Block" title="Hidden on this layout">${svg(EYE_OFF)}</button>`
    : `<button type="button" class="lp-eye" data-hide="${r.id}" aria-label="Hide Block">${svg(EYE)}</button>`);
  return `<div class="lp-title">Layers</div><ol class="lp-list">${rows.map((r) => `<li class="lp-row${r.kidOf ? ' lp-kid' : ''}${r.on ? ' is-on' : ''}${r.hidden ? ' is-hidden' : ''}${r.locked ? ' is-locked' : ''}" role="button" tabindex="0" data-layer="${r.id}"${r.kidOf ? ` data-kid-of="${r.kidOf}"` : ''} aria-label="${r.label.replace(/"/g, '&quot;')}"><span class="lp-icon">${r.type === 'Shape' ? LP_SHAPE : svg(TYPE_ICON[r.type] || TYPE_ICON.Shape, 22)}</span><span class="lp-name">${r.label.replace(/</g, '&lt;')}</span>${r.only ? `<span class="lp-only">${r.only}</span>` : ''}${r.own ? phoneMarkHtml(r.id, phone) : ''}${lock(r)}${eye(r)}</li>`).join('')}</ol>`;
}

const K = { cmd: '⌘', shift: '⇧', back: '⌫' };
// The Arrange submenu (parity/findings/ARRANGE.json). On the top block Move forward and Move to front are grey
// (CAP-MENUS.json, the newest block, the only one read); on the bottom block the other two are, inferred.
export function arrangeMenuHtml({ top = false, bottom = false } = {}) {
  const it = (act, label, keys = '', off = false) => `<button type="button" class="cm-item" role="menuitem" data-cm="${act}" aria-label="${label}"${off ? ' disabled' : ''}><span>${label}</span>${keys ? `<kbd>${keys}</kbd>` : ''}</button>`;
  return [it('z-forward', 'Move forward', '↑', top), it('z-front', 'Move to front', '', top), it('z-backward', 'Move backward', '↓', bottom), it('z-back', 'Move to back', '', bottom)].join('');
}

// Copy Properties and Paste Properties, read on the oracle (parity/findings/CAP-COPYANIM.json).
// Copy's Animations is grey on a block with no animations. Paste's rows are grey until their kind
// is on the one clip: Animations adds after the block's rows, Replace Animations takes their place.
// Design is ours (design-clip.js), last and marked data-ours, so the checks measure the oracle's rows alone.
const propRow = (act, label, on = true, ours = false) => `<button type="button" class="cm-item" role="menuitem" data-cm="${act}" aria-label="${label}"${on ? '' : ' disabled'}${ours ? ' data-ours' : ''}><span>${label}</span></button>`;
export function copyPropsMenuHtml({ hasAnimations, hasDesign = false }) {
  return [propRow('pcopy-transforms', 'Transforms'), propRow('pcopy-animations', 'Animations', hasAnimations), propRow('pcopy-design', 'Design', hasDesign, true)].join('');
}
export function pastePropsMenuHtml({ canTransforms, canAnimations, canDesign = false }) {
  return [propRow('ppaste-transforms', 'Transforms', canTransforms), propRow('ppaste-animations', 'Animations', canAnimations), propRow('preplace-animations', 'Replace Animations', canAnimations), propRow('ppaste-design', 'Design', canDesign, true)].join('');
}

// On a phone the oracle's menu has no Copy Properties or Paste Properties (parity/findings/LINKBOX.json), and on
// desktop these 16 tiles have neither (CAP-MENUS.json). Arrange is grey on a block alone in its section (27 of 27).
export const NO_PROPERTIES = new Set(['Accordion', 'Pricing Plan', 'Donation', 'Newsletter', 'Calendar', 'Menu', 'Chart', 'Markdown', 'Page Link', 'Tag Cloud', 'RSS', 'Instagram', 'Tock', 'SoundCloud', 'Flickr', 'Bandsintown']);
export function contextMenuHtml({ canPaste, canAddAfter = true, canEarlier = false, phone = false, tile = '', alone = false, kindRow = '', kindOff = true, convert = false, revert = false }) {
  const item = (act, label, keys = '', opts = {}) => `<button type="button" class="cm-item" role="menuitem" data-cm="${act}" aria-label="${label}"${opts.off ? ' disabled' : ''}${opts.unbuilt ? ' data-unbuilt' : ''}${opts.ours ? ' data-ours' : ''}${opts.more ? ' aria-haspopup="menu" aria-expanded="false"' : ''}><span>${label}</span>${keys ? `<kbd>${keys}</kbd>` : ''}${opts.more ? '<span class="cm-more">›</span>' : ''}</button>`;
  return [
    item('copy', 'Copy', `${K.cmd} C`),
    item('paste', 'Paste', `${K.cmd} V`, { off: !canPaste }),
    item('paste-place', 'Paste in Place', `${K.cmd} ${K.shift} V`, { off: !canPaste, ours: true }), // ours (paste-place.js)
    item('paste-earlier', 'Paste Earlier Copy', '', { more: true, off: !canEarlier, ours: true }), // ours (clip-history.js)
    item('duplicate', 'Duplicate', `${K.cmd} D`),
    item('delete', 'Delete', K.back),
    '<hr>',
    ...(phone || NO_PROPERTIES.has(tile) ? [] : [item('copy-props', 'Copy Properties', '', { more: true }), item('paste-props', 'Paste Properties', '', { more: true }), '<hr>']),
    item('stack', 'Stack', `${K.shift} S`),
    item('arrange', 'Arrange', '', { more: true, off: alone }),
    '<hr>',
    item('hide-desktop', 'Hide on desktop', `${K.cmd} ${K.shift} H`),
    item('hide-mobile', 'Hide on mobile', ''),
    // Ours (block-position.js, group-save.js), not on the oracle's menu: data-ours lets the checks measure the oracle's rows alone.
    '<hr data-ours>',
    ...(phone ? [] : [item('add-after', 'Add Block After', '', { ours: true, off: !canAddAfter })]),
    ...(revert ? [item('revert-block', 'Revert Block', '', { ours: true })] : []), // block-revert.js, a block Changes rings
    ...(convert ? [item('convert', 'Convert to', '', { ours: true, more: true })] : []), // convert-block.js
    ...(kindRow ? [item('select-kind', kindRow, '', { ours: true, off: kindOff })] : []), // select-kind.js
    item('copy-as', 'Copy as', '', { ours: true, more: true }), // block-copy-as.js: Markdown and HTML
    item('center-section', 'Center in Section', '', { ours: true }), // section-center.js
    item('position', 'Position and Size', '', { ours: true }), // block-position.js
    item('schedule', 'Schedule…', '', { ours: true }), // block-schedule.js
    item('save-blocks', 'Save Blocks as Section', '', { ours: true }),
  ].join('');
}

// The button style menu (parity/findings/BUTTONSTYLE.json): three 171 by 55 options with an Aa
// sample, the current one checked.
export function buttonStyleMenuHtml(cur) {
  return ['Primary', 'Secondary', 'Tertiary'].map((n) => `<button type="button" role="option" class="bs-opt" aria-selected="${cur === n.toLowerCase()}" data-bstyle="${n.toLowerCase()}" aria-label="Aa${n}"><span class="bs-aa">Aa</span><span>${n}</span></button>`).join('');
}
// Redrawing the Layers panel replaces its rows; a row or eye that had the focus gets it back, so a keyboard user
// who pressed Enter, Space or an eye stays where they were (J14). The eye may have turned (Hide to Display).
export function keepLayersFocus(panel, redraw) {
  const had = panel.contains(document.activeElement) ? document.activeElement : null;
  const row = had?.closest('li[data-layer]'), eye = had?.closest('[data-hide], [data-unhide]'), lock = had?.closest('[data-lock]');
  redraw();
  if (!row) return;
  const li = [...panel.querySelectorAll('li[data-layer]')].find((r) => r.dataset.layer === row.dataset.layer);
  (lock ? li?.querySelector('[data-lock]') : eye ? li?.querySelector('[data-hide], [data-unhide]') : li)?.focus();
}
