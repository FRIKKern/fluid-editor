// The Add a Section panel (U10, parity/findings/ADDSECTION.json), from Add Section on a
// section edge: a 1240 by 920 dialog over the dimmed editor with the heading Add a Section
// (28px, 33px in), a 253px list of 34px rows (Add Blank, Saved, then the template groups
// Introduce, Sell and Showcase with their categories, the current one dark and underlined),
// view buttons and Close at the top right. Add Blank works. The oracle's section templates are
// Squarespace content (O2): Introduce's categories, Images, Portfolio, Testimonials, Services, Videos, Menus, Charts,
// Group Events and Donations hold templates of our own (section-templates.js, section-showcase.js, section-templates-more.js). The
// other five (Products, Content & Memberships, Scheduling, Calendar, Audio) stay in the list at the oracle's rows, but as plain
// words marked none yet, not links (data-unbuilt, so the inventory skips them); one line under the list points to Add Blank
// instead. Made with Classic Editor is plain words too: there is no Classic Editor here. Saved
// lists the sections kept with Save Section, in this browser, each with Rename and Remove (saved-sections.js);
// Download and Open file under the tiles carry the list to another browser as saved-sections.json;
// the oracle's Saved was not opened. Other Pages, under Saved, copies a section from another page (page-sections.js).
import { otherPagesHtml } from './page-sections.js';
import { hasTemplates, templateTilesHtml } from './section-templates.js';
import { templateHits, hitsHtml } from './addsec-search.js';
export const ADD_SECTION_GROUPS = [
  ['Introduce', ['Intro', 'About', 'Contact', 'Team', 'FAQs']],
  ['Sell', ['Products', 'Services', 'Group Events', 'Content & Memberships', 'Scheduling', 'Donations']],
  ['Showcase', ['Images', 'Portfolio', 'Testimonials', 'Videos', 'Calendar', 'Menus', 'Audio', 'Charts']],
];

const svg = (d, s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PLUS = '<path d="M12 5v14M5 12h14"/>';
const HEART = '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>';
const X = '<path d="M6 6l12 12M18 6L6 18"/>';
const PEN = '<path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4"/>';
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// A small map of a saved section: its desktop grid (24 columns between the gutters, render.js) drawn 240 wide, each
// block a box at its column and row span, shaded by kind; on the theme's background when the section has one.
// Blocks without a desktop area, or hidden on desktop, are left out.
const MAP_W = 240, MAP_COL = MAP_W / 24, MAP_ROW = 6;
const MAP_INK = { text: '#8a8a8a', image: '#b9c4cf', button: '#3a3a3a', other: '#d2cdc4' };
const THEME_BG = { white: ['white', '0,0%,100%'], light: ['lightAccent', '42,100%,68%'], dark: ['darkAccent', '273,90%,68%'], black: ['black', '0,0%,0%'], bright: ['accent', '4,70%,83%'], 'bright-inverse': ['safeInverseAccent', '0,0%,0%'] };
export function savedMapSvg(section) {
  const area = (b) => (Array.isArray(b?.layout?.desktop?.area) && !b.layout.desktop.hidden ? b.layout.desktop.area.map(Number) : null);
  const blocks = (section?.blocks || []).map((b) => [b, area(b)]).filter(([, a]) => a && a.every(Number.isFinite));
  const rows = Math.max(Number(section?.rows?.desktop) || 8, ...blocks.map(([, a]) => a[2] - 1));
  const h = rows * MAP_ROW, col = (c) => Math.min(MAP_W, Math.max(0, (c - 2) * MAP_COL));
  const theme = String(section?.theme || '').replace(/^theme-/, '').replace(/-bold$/, '');
  const bg = THEME_BG[theme] ? `hsla(var(--${THEME_BG[theme][0]}-hsl, ${THEME_BG[theme][1]}), 1)` : '#fff';
  const rects = blocks.map(([b, [r0, c0, r1, c1]]) => {
    const kind = MAP_INK[b.type] ? b.type : 'other', x = col(c0), y = Math.max(0, (r0 - 1) * MAP_ROW);
    const w = Math.max(1, col(c1) - x - 1), hh = Math.max(1, (r1 - r0) * MAP_ROW - 1);
    return `<rect class="as-map-block" data-kind="${kind}" x="${x}" y="${y}" width="${w}" height="${hh}" rx="1" fill="${MAP_INK[kind]}"/>`;
  }).join('');
  return `<svg class="as-saved-map" viewBox="0 0 ${MAP_W} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect class="as-map-bg" width="${MAP_W}" height="${h}" style="fill: ${bg}"/>${rects}</svg>`;
}

// A Saved tile's name part: the button that adds the section, or while renamed a text box holding its name.
export function savedAddHtml(x, renaming = false) {
  const n = x.section.blocks.length, count = `<span>${n} block${n === 1 ? '' : 's'}</span>`, map = savedMapSvg(x.section);
  return renaming
    ? `<div class="as-saved-add is-renaming">${map}<input type="text" class="as-saved-name" data-as-rename-input="${esc(x.id)}" value="${esc(x.name)}" aria-label="Name of the saved section">${count}</div>`
    : `<button type="button" class="as-saved-add" data-as-saved="${esc(x.id)}" aria-label="Add ${esc(x.name)}">${map}<strong>${esc(x.name)}</strong>${count}</button>`;
}

// Saved's search: past SAVED_SEARCH_FROM tiles a box above them keeps the tiles whose name holds every word typed,
// case and runs of spaces ignored.
export const SAVED_SEARCH_FROM = 5;
const words = (t) => String(t ?? '').toLowerCase().split(/\s+/).filter(Boolean);
export function savedMatches(name, query) {
  const n = words(name).join(' ');
  return words(query).every((w) => n.includes(w));
}

// removed: the name of the saved section just removed; Saved then opens with a note and its Undo button.
// query: the text in Saved's search box. otherPages: Other Pages' list (loadOtherPages), null while it is read.
// gone: the sections removed in this visit, newest first (section-trash.js); listed under Removed while there are any.
export function addSectionPanelHtml(current = 'Intro', saved = [], size = 'medium', removed = null, query = '', otherPages = null, gone = []) {
  // Stored entries come from browser storage as is; one without a section (an old format, a hand edit) is skipped.
  const all = saved.filter((x) => Array.isArray(x?.section?.blocks)), searching = all.length >= SAVED_SEARCH_FROM;
  const list = searching ? all.filter((x) => savedMatches(x.name, query)) : all;
  const search = searching ? `<input type="search" class="as-saved-search" data-as-search placeholder="Search saved sections" aria-label="Search saved sections" value="${esc(query)}">` : '';
  // The list's search box (addsec-search.js), but not beside Saved's own: both keep their words in one query. Its hits, while it holds words, take the tiles' place.
  const finding = !(current === 'Saved' && searching), hits = finding && words(query).length ? templateHits(query, all) : null;
  const view = (v, label, icon) => `<button type="button" role="radio" class="as-view${v === size ? ' is-on' : ''}" aria-checked="${v === size}" aria-label="${label}" data-as-view="${v}">${svg(icon)}</button>`;
  const item = (label, extra = '') => `<a href="#" class="as-item${label === current ? ' is-on' : ''}" data-as-cat="${esc(label)}" aria-current="${label === current}">${esc(label)}</a>${extra}`;
  // A category with no templates of ours: its name where the oracle lists it, not a link, so neither Tab nor a press stops on it.
  const none = (label) => `<span class="as-item as-none" data-unbuilt data-as-none="${esc(label)}">${esc(label)}<small>none yet</small></span>`;
  const groups = ADD_SECTION_GROUPS.map(([g, cats]) => `<div class="as-group">${g}</div>${cats.map((c) => (hasTemplates(c) ? item(c) : none(c))).join('')}`).join('');
  const empty = ADD_SECTION_GROUPS.some(([, cats]) => cats.some((c) => !hasTemplates(c)));
  return `<div class="as-dialog" role="dialog" aria-modal="true" aria-label="Add a Section">
    <h2 class="as-title">Add a Section</h2>
    <button type="button" class="as-close" data-as="close" aria-label="Close">${svg(X, 20)}</button>
    <div class="as-views" role="radiogroup" aria-label="View size">${view('small', 'Small', '<path d="M5 5h3v3H5zM10.5 5h3v3h-3zM16 5h3v3h-3zM5 10.5h3v3H5zM10.5 10.5h3v3h-3zM16 10.5h3v3h-3zM5 16h3v3H5zM10.5 16h3v3h-3zM16 16h3v3h-3z"/>')}${view('medium', 'Medium', '<path d="M5 5h6v6H5zM13 5h6v6h-6zM5 13h6v6H5zM13 13h6v6h-6z"/>')}${view('large', 'Large', '<path d="M6 6h12v12H6z"/>')}</div>
    <nav class="as-nav">
      ${finding ? `<input type="search" class="as-find" data-as-search placeholder="Search sections" aria-label="Search sections" value="${esc(query)}">` : ''}
      <a href="#" class="as-item as-blank" data-as="blank">${svg(PLUS)}Add Blank</a>
      <a href="#" class="as-item as-saved${current === 'Saved' ? ' is-on' : ''}" data-as-cat="Saved" aria-current="${current === 'Saved'}">${svg(HEART)}Saved</a>
      ${item('Other Pages')}${gone.length ? item('Removed') : ''}
      ${groups}
      ${empty ? '<p class="as-none-note">None yet means no ready-made sections there. Add Blank gives you an empty section to build in.</p>' : ''}
      <p class="as-classic" data-unbuilt>Sections made with Classic Editor can't be added here.</p>
      <span class="as-terms">AI Terms apply</span>
    </nav>
    ${hits ? hitsHtml(hits, size) : current === 'Other Pages' ? otherPagesHtml(otherPages) : current === 'Removed' && gone.length ? removedHtml(gone) : current === 'Saved'
    ? `<div class="as-templates">${removed != null ? `<div class="as-saved-undo" role="status"><span>Removed ${esc(removed)}</span><button type="button" class="as-saved-file-btn" data-as-undo>Undo</button></div>` : ''}${search}${list.length ? `<div class="as-saved-list">${list.map((x) => `<div class="as-saved-tile">${savedAddHtml(x)}<button type="button" class="as-saved-rename" data-as-rename="${esc(x.id)}" aria-label="Rename ${esc(x.name)}">${svg(PEN)}</button><button type="button" class="as-saved-remove" data-as-unsave="${esc(x.id)}" aria-label="Remove ${esc(x.name)} from Saved">${svg(X)}</button></div>`).join('')}</div>` : all.length ? '<p class="as-note" role="status">No saved sections match</p>' : '<p class="as-note">No saved sections yet. Save Section on a section keeps it here.</p>'}<div class="as-saved-file"><button type="button" class="as-saved-file-btn" data-as-file="download"${all.length ? '' : ' disabled'}>Download</button><button type="button" class="as-saved-file-btn" data-as-file="open">Open file</button><input type="file" accept=".json,application/json" data-as-file-input hidden></div></div>`
    : hasTemplates(current) ? templateTilesHtml(current, size)
    // Not reached from the list (those rows are not links); kept so a stray category name still says what to do.
    : `<div class="as-templates as-none-pane"><p class="as-note">No ready-made sections for ${esc(current)} yet.</p><button type="button" class="as-saved-file-btn" data-as="blank">Add Blank</button></div>`}
  </div>`;
}

// Removed's tiles: a press puts that section back where Add Section was pressed.
const removedHtml = (gone) => `<div class="as-templates"><div class="as-saved-list">${gone.map((x) => `<div class="as-saved-tile"><button type="button" class="as-saved-add" data-as-removed="${esc(x.id)}" aria-label="Put back ${esc(x.name)}">${savedMapSvg(x.section)}<strong>${esc(x.name)}</strong><span>${x.count} block${x.count === 1 ? '' : 's'}</span></button></div>`).join('')}</div></div>`;

// A blank section as the oracle's Add Blank made it (ADDSECTION.json, CAP-BLANKSECTION.json): no theme,
// medium height, 8 rows, 2 on phones, no blocks. The gap was not measured: the one most demo sections use.
export function blankSection(id) {
  return { id, theme: '', height: 'medium', valign: 'middle', contentWidth: 'wide', halign: 'center', gap: 11, rows: { mobile: 2, desktop: 8 }, phoneFollows: true, phoneReadingOrder: true, blocks: [] };
}
