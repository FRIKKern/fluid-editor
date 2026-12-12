// U9: which section buttons each view draws (with a block selected only Layers stays, as on the oracle), their disabled
// and open states, Layers icons as their Add Block tiles, View Layouts tiles tall enough, Saved and theme-dark edge cases.
import { readFileSync } from 'node:fs';
import { runCaseFiles } from './lib/case-files.mjs';
import { sectionChromeHtml } from '../app/src/section-chrome.js';
import { toolbarHtml, toolbarItems, groupToolbarHtml } from '../app/src/toolbar.js';
import { sizeOfArea, sizeChipHtml } from '../app/src/toolbar-size.js';
import { addBlockMenuHtml, layersPanelHtml } from '../app/src/menus.js';
import { mixTiles, layoutTheme } from '../app/src/section-layouts.js';
import { addSectionPanelHtml, savedAddHtml } from '../app/src/add-section.js';
import { templateSection, hasTemplates, SECTION_TEMPLATES } from '../app/src/section-templates.js';
import { SHOWCASE_TEMPLATES } from '../app/src/section-showcase.js';
import { MORE_TEMPLATES } from '../app/src/section-templates-more.js';
import { starterModel, starterListHtml } from '../app/src/page-starters.js';
import { keepStarter, ownStarterModel, writeOwn } from '../app/src/page-own-starters.js';
import { otherPagesHtml, firstWords } from '../app/src/page-sections.js';
import { savedSections, writeSaved, renameSaved, endRename, mergeSaved, removeSavedKeep, restoreSaved, savedSearch } from '../app/src/saved-sections.js';
import { fontListTop } from '../app/src/font-list.js';
import { phoneButtonHtml, PHONE_MENU_HTML } from '../app/src/phone-overrides.js';
import { LAYOUTS } from '../app/src/section-layouts-data.js';
import { TYPE_LAYOUTS, MIX_LAYOUTS, MIX_TILES } from '../app/src/section-layouts-types.js';
import { accordionContentHtml, blockPanelHtml, shapeColorHtml, linkPopoverHtml } from '../app/src/block-panel.js';
import { textBarHtml, messageBarHtml } from '../app/src/text-bar.js';
import { siteStylesHtml } from '../app/src/site-styles.js';
import { customCssHtml } from '../app/src/custom-css.js';
import { blockSelector, sectionSelector, ruleAt } from '../app/src/css-pick.js';
import { DESIGN_DEFAULTS } from '../app/src/render.js';
import { scrollingContentHtml } from '../app/src/scrolling-panel.js';
import { fileName, isPageModel } from '../app/src/page-file.js';
import { versionFileName, downloadVersion } from '../app/src/save-download.js';
import { storeRefs, unusedHashes, storageWords } from '../app/src/picture-storage.js';
import { stepWords } from '../app/src/step-words.js';
import { stepBar, stepState, stepsSaid, STEP_BAR_SCRIPT } from '../app/src/form-step-bar.js';
import { trimSaves, dropOrder, saveRowHtml } from '../app/src/save-pins.js';
import { phoneIssues } from '../app/src/page-check-phone.js';
import { placeholderIn, repeatedWords, wordIssues } from '../app/src/page-check-words.js';
import { tapSize } from '../app/src/phone-tap.js';
import { linkIssues, anchorsOf } from '../app/src/check-links.js';
import { weightIssues } from '../app/src/check-weight.js';
import { keptTrash, keepTrash } from '../app/src/trash-keep.js';
import { DEMO } from '../app/src/demo-data.js';
import { seoTitleOf, searchTitleLine } from '../app/src/page-seo-title.js';
import { pageSettingsHtml } from '../app/src/page-settings.js';
import { sectionLinkOf, headingOf, COPY_LINK_ROW } from '../app/src/section-link-copy.js';
import { fsMode, fsLabel } from '../app/src/map-fullscreen.js';
import { canFull, fullLabel, escapeStep } from '../app/src/lightbox-full.js';
import { gridCols, gridMove, LIGHTBOX_GRID_SCRIPT } from '../app/src/lightbox-grid.js';
import { lightboxable, inlineName, INLINE_LIGHTBOX_SCRIPT } from '../app/src/lightbox-inline.js';
import { swipeStep, edgeFades, namesSaid } from '../app/src/menu-swipe.js';
import { sentenceAt, startSaid } from '../app/src/listen-from.js';
import { LISTEN_SCRIPT } from '../app/src/page-listen.js';
import { MENU_TABS_SCRIPT } from '../app/src/menu-tabs.js';
import { LIGHTBOX_GALLERY_SCRIPT } from '../app/src/lightbox-gallery.js';
import { LIGHTBOX_SCRIPT } from '../app/src/lightbox.js';
import { previewModel, previewHtml } from '../app/src/promo-preview.js';
import { qualifies, countVisit } from '../app/src/promo-visits.js';
import { PROMO_SCRIPT, promoOf } from '../app/src/promo-popup.js';
import { MAP_ZOOM_SCRIPT } from '../app/src/map-zoom.js';
import { revertBlock, revertable } from '../app/src/block-revert.js';
import { diffSections, boxPressable } from '../app/src/changes-view.js';
import { deskWidthName, tabletSideways } from '../app/src/tablet-width.js';
import { deskWidthListHtml } from '../app/src/desk-width.js';
import { contextMenuHtml } from '../app/src/menus.js';
import { renamePage, updateLinks } from '../app/src/page-rename.js';
import { foldedRows } from '../app/src/layers-fold.js';
import { foldAt, moreLabel } from '../app/src/accordion-more.js';
import { ACCORDION_ALL_SCRIPT } from '../app/src/accordion-all.js';
import { itemLink } from '../app/src/accordion-link.js';
import { chipCounts, chipRows, chipsHtml } from '../app/src/layers-chips.js';
import { mdWordCount, readingMinutes, countText } from '../app/src/md-count.js';
import { stepSize, keptView, viewStyle } from '../app/src/code-view-prefs.js';
import { sortLines, uniqueLines, reverseLines, joinLines } from '../app/src/code-line-tools.js';
import { sectionOf, moveSection } from '../app/src/md-outline-move.js';
import { dateRowsHtml, dateLimits, dateError, writeDateBound } from '../app/src/form-date-range.js';
import { formFieldHtml } from '../app/src/form-fields.js';
import { setFields, setsHtml, FIELD_SETS } from '../app/src/form-field-sets.js';
import { transcriptLines, transcriptHtml } from '../app/src/audio-transcript.js';
import { standinContentHtml } from '../app/src/standin-panels.js';
import { pixelSize, badgeText } from '../app/src/badge-pixels.js';
import { fitLinks, moreHtml } from '../app/src/header-more.js';
import { HEADER_FIT_SCRIPT } from '../app/src/header-fit.js';
import { kindOf, allowed, keptChoices } from '../app/src/cookie-choices.js';
import { cookieBannerHtml, bindCookieBanner, COOKIE_BANNER_SCRIPT } from '../app/src/cookie-banner.js';
import { fileKindOf, fileLinks, fileWords } from '../app/src/file-links.js';
import { cookiePreviewHtml } from '../app/src/cookie-preview.js';
import { barsOf, underStatus } from '../app/src/phone-bars.js';
import { stateKey, restoreState, PAGE_STATE_SCRIPT } from '../app/src/page-state.js';
import { restoreMore } from '../app/src/page-state-more.js';
import { resetPlan, sendAnotherHtml, SEND_ANOTHER_SCRIPT } from '../app/src/form-again.js';
import { contactOf, contactCardHtml, wantsCard, CONTACT_LINKS_SCRIPT } from '../app/src/contact-links.js';
import { keptDelay, leaveSave, delayListHtml, DEFAULT_DELAY } from '../app/src/autosave-delay.js';
import { callHref, contactButtonsHtml } from '../app/src/map-call.js';
import { hoursNote, profileLines, foldLine, weekHours, CONTACT_EXTRAS_TEXT } from '../app/src/contact-extras.js';
import { vcard } from '../app/src/contact-card.js';
import { addReply, editReply, replyCount, repliesHtml } from '../app/src/note-replies.js';
import { agoText } from '../app/src/history-filter.js';
import { notesOf, setNote } from '../app/src/block-notes.js';
import { notesText } from '../app/src/notes-done.js';
import { tocLevels, tocTree } from '../app/src/md-contents.js';
import { MORE_HINTS, hintIn } from '../app/src/key-hints-more.js';
import { markdownHtml } from '../app/src/markdown.js';
import { MD_TABLE_SORT_SCRIPT } from '../app/src/md-table-sort.js';

const acts = (opts) => [...sectionChromeHtml({ first: false, last: false, ...opts }).matchAll(/data-sc="([\w-]+)"/g)].map((m) => m[1]).join(' ');
const card = 'lock edit layouts duplicate save up down remove fold'; // lock: section-lock.js, ours
const want = [
  ['block selected', { blockSelected: true }, 'layers'],
  ['hover', {}, `layers add-block ${card} add-section-above add-section-below`],
  ['phone', { phone: true }, `layers ${card.replace('layouts ', '').replace('remove ', 'remove desktop ')} add-section-above add-section-below`], // desktop: Switch to Desktop View to add blocks, under Remove (scout 11, ours)
];
const errors = want.filter(([, opts, w]) => acts(opts) !== w).map(([name, opts, w]) => `${name}: want ${w}, got ${acts(opts)}`);
// New cases go in scripts/cases/chrome/<feature>.mjs, one file each (scripts/lib/case-files.mjs), not at the end of this file.
await runCaseFiles('chrome', { errors });
// A grey Move button and an off toolbar button say so to a screen reader; a menu button says whether its menu is open.
const scBtn = (html, act) => (html.match(new RegExp(`<button[^>]*data-sc="${act}"[^>]*>`)) || [''])[0];
const sc = sectionChromeHtml({ first: true, last: false });
if (!scBtn(sc, 'up').includes('aria-disabled="true"')) errors.push('first section: Move Section Up lacks aria-disabled="true"');
if (!scBtn(sc, 'down') || scBtn(sc, 'down').includes('aria-disabled')) errors.push('first section: Move Section Down is not a live button');
const tb = toolbarHtml(['up', 'align'], { first: true }, { open: true });
const tbBtn = (act) => (tb.match(new RegExp(`<button[^>]*data-tb="${act}"[^>]*>`)) || [''])[0];
if (!tbBtn('up').includes('aria-disabled="true"')) errors.push('toolbar: an off Move Up lacks aria-disabled="true"');
if (!tbBtn('align').includes('aria-expanded="true"')) errors.push('toolbar: Align with its menu open lacks aria-expanded="true"');
// The size chip (toolbar-size.js, ours): the block's cells, its words for a screen reader, one chip on the bar, none unasked.
if (JSON.stringify(sizeOfArea([2, 3, 6, 11], 'desktop')) !== '{"w":8,"h":4}') errors.push(`size chip: sizeOfArea([2, 3, 6, 11]) is ${JSON.stringify(sizeOfArea([2, 3, 6, 11], 'desktop'))}, want 8 by 4`);
const chip = sizeChipHtml({ w: 8, h: 4 });
if (!chip.includes('8 × 4') || !chip.includes('aria-label="Size, 8 columns by 4 rows"')) errors.push(`size chip: ${chip}`);
const chipCount = (html) => (html.match(/data-tb="size"/g) || []).length;
const zNone = { overlaps: false };
if (chipCount(toolbarHtml(toolbarItems('image', 'desktop', zNone), zNone, { size: { w: 8, h: 4 } })) !== 1) errors.push('size chip: an Image bar with a size lacks its one chip');
if (chipCount(toolbarHtml(toolbarItems('image', 'desktop', zNone), zNone, {})) !== 0) errors.push('size chip: a bar with no size (a stack child) shows a chip');
if (chipCount(groupToolbarHtml(false, undefined, false, 2, { w: 12, h: 6 })) !== 1) errors.push('size chip: the group bar lacks its chip');
// The phone overrides menu: a named list of li rows only, each row focusable, its button saying whether it is open.
if (!/<ul[^>]*id="phone-menu"[^>]*aria-label="[^"]+"/.test(readFileSync(new URL('../app/index.html', import.meta.url), 'utf8'))) errors.push('phone overrides menu has no name');
if (/<(?!\/?li\b)[a-z]/.test(PHONE_MENU_HTML)) errors.push('phone overrides menu: a child of its ul is not an li');
if ((PHONE_MENU_HTML.match(/role="menuitem"/g) || []).length !== (PHONE_MENU_HTML.match(/role="menuitem" tabindex="-1"/g) || []).length) errors.push('phone overrides menu: a row takes no focus');
if (!phoneButtonHtml(true).includes('aria-expanded="false"')) errors.push('phone overrides button lacks aria-expanded');
// A Layers row's icon is its type's Add Block tile icon, at 22 px (the tile's is 16): every type read with both in view
// (CAP-U9ICONS.json, two runs). Our icons are our own (O2); this holds that the two places draw the same one.
const U9 = JSON.parse(readFileSync(new URL('../parity/findings/CAP-U9ICONS.json', import.meta.url))).reads;
const sigs = (reads, x, w) => Object.fromEntries(reads.svgSigs.filter((e) => e.box[0] === x && e.box[2] === w && e.words).map((e) => [e.words, e.sig]));
// Both runs: a type counts where the two runs and the row and the tile all agree.
const both = (f) => { const a = f('1'), b = f('2'); return Object.fromEntries(Object.entries(a).filter(([t, v]) => b[t] === v)); };
const tile = both((r) => ({ ...sigs(U9[`T${r} tiles`], 49, 16), ...sigs(U9[`T${r} tiles`], 201, 16) })), row = both((r) => ({ ...sigs(U9[`A${r} layers`], 50, 22), ...sigs(U9[`B${r} layers`], 50, 22) }));
const shared = Object.keys(row).filter((t) => tile[t] === row[t]);
const inner = (html) => (html.match(/<svg[^>]*>(.*?)<\/svg>/) || [])[1];
const menu = addBlockMenuHtml(shared.map((t) => [t]));
for (const t of shared) {
  const ours = inner(layersPanelHtml([{ id: 'x', type: t, label: t }]).split('lp-icon')[1]), theirs = inner(menu.split(`data-add="${t}"`)[1]);
  if (!ours || ours !== theirs) errors.push(`Layers row ${t}: its icon is not its Add Block tile's`);
}
if (shared.length < 12) errors.push(`CAP-U9ICONS: ${shared.length} types with the row's icon its tile's, 12 read`);
// U10: every built View Layouts tile holds its layout's rows (rows x 41.09 at the tile's 283/1600 scale), or the tile's
// overflow cuts the lower blocks off. The families that share a type's list (their rows follow the block) are not counted.
let tiles = 0;
for (const [name, lists] of [['', LAYOUTS], [' alone', TYPE_LAYOUTS], [' mix', MIX_LAYOUTS], [' mix', Object.fromEntries(Object.keys(MIX_TILES).map((k) => [k, mixTiles(k)]))]]) {
  for (const [key, list] of Object.entries(lists)) list.forEach((L, n) => {
    if (L.unbuilt || L.rows == null) return;
    tiles++;
    const need = L.rows * 41.09 * 283 / 1600;
    if (L.tile < need - 0.05) errors.push(`View Layouts${name} ${key} tile ${n}: ${L.tile} tall, its ${L.rows} rows need ${need.toFixed(1)}`);
  });
}
// A stored Saved entry with no section (an old format, a hand edit) is skipped, not a crash of the Add a Section panel.
try {
  if (typeof addSectionPanelHtml('Saved', [{ id: 'a', name: 'x' }]) !== 'string') errors.push('Add a Section: Saved with an entry without a section gives no panel');
} catch (e) { errors.push(`Add a Section: Saved with an entry without a section throws: ${e.message}`); }
// Section templates: Introduce's categories hold template tiles and no 'not built' note. A template
// gives a section with new block ids each time, every block with a desktop and a phone area inside the section's rows.
{
  const contact = addSectionPanelHtml('Contact');
  if ((contact.match(/data-as-template=/g) || []).length < 3 || /not built/.test(contact)) errors.push('Add a Section: Contact has no 3 template tiles, or still the not built note');
  // A category with no templates is plain words marked none yet (data-unbuilt, not a link), with the one Add Blank line;
  // Classic Editor is plain words, not a link. Nothing says 'not built'.
  const intro = addSectionPanelHtml('Intro');
  if (!/<span class="as-item as-none" data-unbuilt data-as-none="Products">Products<small>none yet<\/small><\/span>/.test(intro)) errors.push('Add a Section: Products is not plain words marked none yet');
  if (/data-as-cat="Products"/.test(intro)) errors.push('Add a Section: Products is still a link');
  if ((intro.match(/data-as-none=/g) || []).length !== 5) errors.push('Add a Section: not 5 categories marked none yet');
  if (!intro.includes('class="as-none-note"')) errors.push('Add a Section: no line pointing to Add Blank');
  if (/<a[^>]*as-classic|as-classic[^>]*role="button"/.test(intro)) errors.push('Add a Section: Made with Classic Editor still looks like a link');
  if (/not built/.test(intro) || /not built/.test(addSectionPanelHtml('Products'))) errors.push('Add a Section: still says not built');
  if (!/data-as="blank"/.test(addSectionPanelHtml('Products').split('</nav>')[1])) errors.push('Add a Section: Products pane has no Add Blank');
  let n = 0;
  const id = () => `t${n++}`, a = templateSection('contact-form', id), b = templateSection('contact-form', id);
  if (!a?.blocks.some((x) => x.type === 'form')) errors.push('templateSection contact-form: no form block');
  const ids = [a, b].flatMap((s) => s?.blocks.map((x) => x.id) || []);
  if (new Set(ids).size !== ids.length) errors.push('templateSection: two calls share block ids');
  const inside = (x, v) => { const r = x.layout?.[v]?.area; return Array.isArray(r) && r[0] >= 1 && r[2] > r[0] && r[2] - 1 <= a.rows[v] && r[1] >= 2 && r[3] > r[1] && r[3] <= (v === 'desktop' ? 26 : 10); };
  if (!a?.blocks.every((x) => inside(x, 'desktop') && inside(x, 'mobile'))) errors.push('templateSection contact-form: a block without a desktop and a phone area inside the rows');
}
// Showcase templates: Images, Portfolio, Testimonials and Services have tiles, Products has none. Each template's
// blocks have unique ids, desktop areas in columns 2 to 26 and phone areas in 2 to 10, and no two desktop areas overlap.
{
  if (!hasTemplates('Testimonials') || !hasTemplates('Services') || hasTemplates('Products')) errors.push('Add a Section: Testimonials or Services has no templates, or Products has');
  if (/not built yet/.test(addSectionPanelHtml('Images'))) errors.push('Add a Section: Images still says not built yet');
  if (SHOWCASE_TEMPLATES.length < 11) errors.push(`Add a Section: ${SHOWCASE_TEMPLATES.length} showcase templates, want 11`);
  let n = 0;
  for (const [key] of SHOWCASE_TEMPLATES) {
    const s = templateSection(key, () => `s${n++}`), bl = s?.blocks || [];
    if (!bl.length) { errors.push(`templateSection ${key}: no blocks`); continue; }
    if (new Set(bl.map((x) => x.id)).size !== bl.length) errors.push(`templateSection ${key}: two blocks share an id`);
    const ok = (r, v) => Array.isArray(r) && r[0] >= 1 && r[2] > r[0] && r[1] >= 2 && r[3] > r[1] && r[3] <= (v === 'desktop' ? 26 : 10);
    if (!bl.every((x) => ok(x.layout?.desktop?.area, 'desktop') && ok(x.layout?.mobile?.area, 'mobile'))) errors.push(`templateSection ${key}: a block outside columns 2 to 26, or 2 to 10 on phones`);
    const hit = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
    if (bl.some((x, i) => bl.some((y, j) => j > i && hit(x.layout.desktop.area, y.layout.desktop.area)))) errors.push(`templateSection ${key}: two blocks overlap on desktop`);
  }
}
// More templates: Videos, Menus, Charts, Group Events and Donations have tiles. Each template's blocks have unique ids,
// desktop areas in columns 2 to 26, phone areas in 2 to 10, no two desktop areas overlap, and no key repeats another list's.
{
  for (const cat of ['Videos', 'Menus', 'Charts', 'Group Events', 'Donations']) if (!hasTemplates(cat)) errors.push(`Add a Section: ${cat} has no templates`);
  const donations = addSectionPanelHtml('Donations');
  if (!/data-as-template=/.test(donations) || /not built/.test(donations)) errors.push('Add a Section: Donations has no template tiles, or still the not built note');
  const before = new Set([...SHOWCASE_TEMPLATES.map((t) => t[0]), ...SECTION_TEMPLATES.filter((t) => !MORE_TEMPLATES.includes(t)).map((t) => t[0])]);
  const keys = MORE_TEMPLATES.map((t) => t[0]);
  if (keys.some((k) => before.has(k)) || new Set(keys).size !== keys.length) errors.push('MORE_TEMPLATES: a key repeats one SECTION_TEMPLATES had, or another of its own');
  let n = 0;
  for (const key of keys) {
    const s = templateSection(key, () => `m${n++}`), bl = s?.blocks || [];
    if (!bl.length) { errors.push(`templateSection ${key}: no blocks`); continue; }
    if (new Set(bl.map((x) => x.id)).size !== bl.length) errors.push(`templateSection ${key}: two blocks share an id`);
    const ok = (r, v) => Array.isArray(r) && r[0] >= 1 && r[2] > r[0] && r[1] >= 2 && r[3] > r[1] && r[3] <= (v === 'desktop' ? 26 : 10);
    if (!bl.every((x) => ok(x.layout?.desktop?.area, 'desktop') && ok(x.layout?.mobile?.area, 'mobile'))) errors.push(`templateSection ${key}: a block outside columns 2 to 26, or 2 to 10 on phones`);
    const hit = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
    if (bl.some((x, i) => bl.some((y, j) => j > i && hit(x.layout.desktop.area, y.layout.desktop.area)))) errors.push(`templateSection ${key}: two blocks overlap on desktop`);
  }
  if (!templateSection('donations-picture', () => `d${n++}`)?.blocks.some((x) => x.type === 'button' && x.label === 'Donate')) errors.push('templateSection donations-picture: no Donate button');
}
// Page starters (New Page in the Pages menu): Contact is a form section and a map section, FAQ holds an accordion, Blank
// has no sections, an unknown kind is null, every id is new, and the list offers About, Contact, Services and FAQ.
{
  let n = 0;
  const id = () => `p${n++}`, contact = starterModel('contact', id), faq = starterModel('faq', id);
  const has = (m, type) => (m?.sections || []).filter((s) => s.blocks.some((b) => b.type === type)).length;
  if (contact?.sections?.length !== 2 || has(contact, 'form') !== 1 || has(contact, 'map') !== 1) errors.push('starterModel contact: not two sections, one with a form and one with a map');
  if (!has(faq, 'accordion')) errors.push('starterModel faq: no accordion');
  const ids = [contact, faq].flatMap((m) => (m?.sections || []).flatMap((s) => [s.id, ...s.blocks.map((b) => b.id)]));
  if (new Set(ids).size !== ids.length) errors.push('starterModel: two sections or blocks share an id');
  if (starterModel('blank', id)?.sections?.length !== 0) errors.push('starterModel blank: has sections, or no model');
  if (starterModel('nope', id) !== null) errors.push('starterModel: an unknown kind is not null');
  const list = starterListHtml();
  for (const name of ['Blank', 'About', 'Contact', 'Services', 'FAQ']) if (!list.includes(`aria-label="${name}"`) || !list.includes(`>${name}</span>`)) errors.push(`New Page starters: no ${name} row`);
}
// Own starters (Keep as Starter in the Pages menu): a kept page is named as typed, a second of that name gets ' 2', a
// pick copies its sections with new section and block ids and the same blocks, and New Page lists it after FAQ.
{
  let n = 0;
  const id = () => `o${n++}`, s1 = { id: 's1', name: 'Menu', blocks: [{ id: 'b1', type: 'text', layout: { mobile: { area: [1, 1, 2, 2] } } }, { id: 'b2', type: 'image' }] };
  const one = keepStarter([], 'Menu page', { sections: [s1] }), two = keepStarter(one, 'Menu page', { sections: [s1] });
  if (one.length !== 1 || one[0].name !== 'Menu page') errors.push('keepStarter: a first starter is not kept as Menu page');
  if (two[1]?.name !== 'Menu page 2') errors.push(`keepStarter: a second Menu page is named ${two[1]?.name}, not Menu page 2`);
  const got = ownStarterModel(one[0], id), sec = got?.sections?.[0];
  if (got?.sections?.length !== 1 || sec.id === 's1' || sec.blocks.length !== 2 || sec.blocks.some((b) => ['b1', 'b2'].includes(b.id))) errors.push('ownStarterModel: a section or block keeps its id, or the block count differs');
  if (sec?.name !== 'Menu' || sec?.blocks[0].layout?.mobile?.area?.[2] !== 2) errors.push('ownStarterModel: the section name or the phone layout is lost');
  const own = { m: new Map(), getItem(k) { return this.m.get(k) ?? null; }, setItem(k, v) { this.m.set(k, String(v)); } };
  writeOwn(one, own);
  if (starterModel('own:Menu page', id, own)?.sections?.[0]?.blocks?.length !== 2) errors.push('starterModel: own:Menu page does not give the kept page');
  if (starterModel('own:Nope', id, own) !== null) errors.push('starterModel: an unknown own starter is not null');
  const rows = starterListHtml(own);
  if (!rows.includes('data-starter="own:Menu page"') || rows.indexOf('>FAQ</span>') < 0 || rows.indexOf('own:Menu page') < rows.indexOf('>FAQ</span>')) errors.push('New Page starters: no own:Menu page row after FAQ');
  const full = { getItem: () => null, setItem() { throw new Error('QuotaExceededError'); } };
  if (writeOwn(one, full) !== false) errors.push('writeOwn: a full storage does not say it could not keep the starter');
}
// Rename in Saved: a saved section renamed Hero A reads Hero A when the panel is drawn again; Escape on a second
// rename, or an empty name, keeps Hero A. A browser's storage stands in as a map.
const store = { m: new Map(), getItem(k) { return this.m.get(k) ?? null; }, setItem(k, v) { this.m.set(k, String(v)); } };
writeSaved([{ id: 's1', name: 'Welcome to our studio', section: { blocks: [{ id: 'b' }] } }], store);
const tileName = () => (addSectionPanelHtml('Saved', savedSections(store)).match(/<strong>([^<]*)<\/strong>/) || [])[1];
if (!addSectionPanelHtml('Saved', savedSections(store)).includes('data-as-rename="s1"')) errors.push('Add a Section: a Saved tile has no Rename button');
if (!savedAddHtml(savedSections(store)[0], true).includes('value="Welcome to our studio"')) errors.push('Add a Section: Rename gives no text box holding the name');
endRename('s1', '  Hero   A ', 'Enter', store);
if (tileName() !== 'Hero A') errors.push(`Add a Section: Saved after Rename to Hero A and Enter reads ${tileName()}`);
endRename('s1', 'Other', 'Escape', store);
renameSaved('s1', '   ', store);
if (tileName() !== 'Hero A') errors.push(`Add a Section: Saved after Escape or an empty name reads ${tileName()}, want Hero A`);
// Saved's Download and Open file: a two-entry file adds two entries with new ids and their names; opening it again adds
// nothing; {} or an entry without section.blocks is refused whole. Panel has both buttons; Download is off with none saved.
let nid = 0;
const file = JSON.stringify([{ id: 'f1', name: 'Hero', section: { blocks: [{ id: 'b1' }] } }, { id: 'f2', name: 'Footer', section: { blocks: [] } }]);
const merged = mergeSaved(savedSections(store), file, () => `n${++nid}`);
const newOnes = merged.list.slice(1);
if (merged.refused || merged.added !== 2 || newOnes.map((x) => `${x.id}:${x.name}`).join(' ') !== 'n1:Hero n2:Footer') errors.push(`Saved Open file: a two-entry file gives ${JSON.stringify(newOnes.map((x) => [x.id, x.name]))}, added ${merged.added}`);
const again = mergeSaved(merged.list, file, () => `n${++nid}`);
if (again.refused || again.added !== 0) errors.push(`Saved Open file: the same file opened twice adds ${again.added}`);
for (const bad of ['{}', '[{"id":"x","name":"No blocks","section":{}}]', 'not json']) {
  const r = mergeSaved(merged.list, bad);
  if (!r.refused || r.added !== 0 || r.list.length !== merged.list.length) errors.push(`Saved Open file: ${bad} is not refused`);
}
if (!/data-as-file="download"(?! disabled)/.test(addSectionPanelHtml('Saved', merged.list)) || !addSectionPanelHtml('Saved', []).includes('data-as-file="download" disabled') || !addSectionPanelHtml('Saved', []).includes('data-as-file="open"')) errors.push('Add a Section: Saved has no Download and Open file buttons');
// Other Pages: each other page a heading with a tile per section, drawn with the block map and named by its first words;
// a page that could not be read says so; the nav lists Other Pages and the panel shows the list there.
{
  const sec = (id, html) => ({ id, rows: { desktop: 4 }, blocks: [{ id: `${id}b`, type: 'text', html, layout: { desktop: { area: [1, 2, 3, 12] } } }] });
  const s1 = sec('p1', '<h2>Our story so far began</h2><p>here</p>'), s2 = sec('p2', '<p>Team</p>'), s3 = sec('p3', '<p>Welcome home</p>');
  const html = otherPagesHtml([{ name: 'about', title: 'About', sections: [s1, s2] }, { name: 'home', title: 'Home', sections: [s3] }]);
  const tiles = [...html.matchAll(/<button[^>]*class="[^"]*\bas-page-tile\b[^"]*"[^>]*>([\s\S]*?)<\/button>/g)];
  if (!/>About<\/h3>/.test(html) || !/>Home<\/h3>/.test(html)) errors.push('Other Pages: no headings About and Home');
  if (tiles.length !== 3 || !tiles.every((t) => t[1].includes('class="as-saved-map"'))) errors.push(`Other Pages: ${tiles.length} .as-page-tile buttons, want 3 each with an as-saved-map svg`);
  if (!/aria-label="Add Our story so far began"/.test(tiles[0]?.[0] || '')) errors.push(`Other Pages: the first tile is not labelled Add plus its first words: ${(tiles[0]?.[0] || '').match(/aria-label="[^"]*"/)?.[0]}`);
  if (!otherPagesHtml([{ name: 'x', title: 'X', sections: null }]).includes('This page could not be read')) errors.push("Other Pages: a page with sections null does not show 'This page could not be read'");
  const panel = addSectionPanelHtml('Other Pages', [], 'medium', null, '', [{ name: 'about', title: 'About', sections: [s1] }]);
  if (!panel.includes('data-as-cat="Other Pages"') || !panel.includes('as-page-tile')) errors.push('Other Pages: the panel has no Other Pages item or its tiles');
}
// Remove in Saved can be undone: with two saved, Remove on the first leaves one tile and a note 'Removed Hero';
// Undo brings both back in their old order.
{
  const two = { ...store, m: new Map() };
  writeSaved([{ id: 'u1', name: 'Hero', section: { blocks: [{ id: 'b' }] } }, { id: 'u2', name: 'Footer', section: { blocks: [] } }], two);
  const kept = removeSavedKeep('u1', two), html = addSectionPanelHtml('Saved', savedSections(two), 'medium', kept?.entry.name);
  const tilesNow = (html.match(/class="as-saved-tile"/g) || []).length;
  if (tilesNow !== 1 || !html.includes('Removed Hero') || !html.includes('data-as-undo')) errors.push(`Saved Remove: after Remove on the first of two, ${tilesNow} tiles and ${html.includes('Removed Hero') ? 'a' : 'no'} note 'Removed Hero' with Undo`);
  restoreSaved(kept, two);
  const order = savedSections(two).map((x) => x.id).join(' ');
  if (order !== 'u1 u2') errors.push(`Saved Remove: after Undo the list is ${order}, want u1 u2`);
  if (restoreSaved(kept, two) || savedSections(two).length !== 2) errors.push('Saved Remove: a second Undo adds the entry twice');
}
// Saved's search: with five saved, 'hero' keeps Hero A and Hero B, 'zzz' says No saved sections match, and Escape
// in the box clears it (all five again) without going on to the panel, which would close; in an empty box it goes on.
{
  const five = ['Hero A', 'Hero B', 'Team', 'Contact', 'FAQ'].map((name, i) => ({ id: `q${i}`, name, section: { blocks: [] } }));
  const shown = (q) => [...addSectionPanelHtml('Saved', five, 'medium', null, q).matchAll(/<strong>([^<]*)<\/strong>/g)].map((m) => m[1]);
  if (!addSectionPanelHtml('Saved', five).includes('data-as-search') || addSectionPanelHtml('Saved', five.slice(0, 4)).includes('class="as-saved-search"') || addSectionPanelHtml('Saved', five).includes('class="as-find"')) errors.push('Saved search: no box with five saved, or a box with four, or the list\'s search box beside Saved\'s');
  if (shown('hero').join(', ') !== 'Hero A, Hero B') errors.push(`Saved search: 'hero' shows ${shown('hero').join(', ')}, want Hero A, Hero B`);
  if (shown('  HERO   b ').join(', ') !== 'Hero B') errors.push(`Saved search: '  HERO   b ' shows ${shown('  HERO   b ').join(', ')}, want Hero B`);
  const none = addSectionPanelHtml('Saved', five, 'medium', null, 'zzz');
  if (shown('zzz').length || !none.includes('No saved sections match') || !none.includes('value="zzz"')) errors.push('Saved search: \'zzz\' does not show No saved sections match in a box holding zzz');
  const on = {}, box = { value: 'zzz', selectionStart: 3, selectionEnd: 3, matches: (sel) => sel === '[data-as-search]', setSelectionRange() {} };
  let redraws = 0;
  const s = savedSearch({ addEventListener: (type, fn) => { on[type] = fn; }, querySelector: () => box }, () => { redraws++; });
  on.input({ target: box });
  const key = (k) => { const e = { key: k, target: box, stopped: false, stopPropagation() { this.stopped = true; }, preventDefault() {} }; on.keydown(e); return e; };
  const esc1 = key('Escape');
  if (!esc1.stopped || s.query !== '' || redraws !== 2 || shown(s.query).length !== 5) errors.push(`Saved search: Escape in a box holding zzz leaves '${s.query}', ${shown(s.query).length} tiles, ${esc1.stopped ? 'kept' : 'passed on to the panel (it closes)'}`);
  box.value = '';
  if (key('Escape').stopped) errors.push('Saved search: Escape in an empty box does not reach the panel to close it');
}
// A Saved tile draws a map of the section: two texts and an image give three block boxes, the image's at its
// column start (column line 14 is 12 columns in, 120 of 240); a section with no blocks draws a map with no boxes.
{
  const at = (area) => ({ desktop: { area }, mobile: { area: [1, 2, 2, 10] } });
  const sec = { theme: 'dark', rows: { desktop: 8 }, blocks: [{ id: 't1', type: 'text', layout: at([1, 2, 3, 14]) }, { id: 't2', type: 'text', layout: at([3, 2, 5, 14]) }, { id: 'i1', type: 'image', layout: at([1, 14, 7, 26]) }] };
  const tile = savedAddHtml({ id: 'm1', name: 'Two texts and an image', section: sec });
  const svgPart = (tile.match(/<svg class="as-saved-map"[\s\S]*?<\/svg>/) || [''])[0];
  const boxes = [...svgPart.matchAll(/<rect class="as-map-block" data-kind="(\w+)" x="([\d.]+)"/g)];
  const img = boxes.find((m) => m[1] === 'image');
  if (boxes.length !== 3 || !img || Number(img[2]) !== 120) errors.push(`Saved map: two texts and an image draw ${boxes.length} boxes, image at x ${img?.[2]}, want 3 and 120`);
  if (!svgPart.includes('--darkAccent-hsl')) errors.push('Saved map: a dark section is not drawn on its theme background');
  const empty = savedAddHtml({ id: 'm2', name: 'Blank', section: { blocks: [] } });
  if (!/<svg class="as-saved-map"/.test(empty) || /as-map-block/.test(empty)) errors.push('Saved map: a section with no blocks draws no map, or a map with block boxes');
}
// A section's theme may come as its class name: theme-dark turns as dark does, to bright.
if (layoutTheme('theme-dark') !== 'bright' || layoutTheme('dark') !== 'bright') errors.push(`View Layouts theme: theme-dark gives ${layoutTheme('theme-dark')}, dark gives ${layoutTheme('dark')}, want bright`);
// In a short window the font list keeps 8 from the top, so its search box stays on screen.
if (!(fontListTop(400, 500) >= 8)) errors.push(`font list in a 500 tall window: top ${fontListTop(400, 500)}, want at least 8`);
// An Accordion or Scrolling item whose words are emptied keeps a name on its row button and its trash.
const rowNames = (html) => [...html.matchAll(/class="bp-acc-(?:name|trash)"[^>]*aria-label="([^"]*)"/g)].map((m) => m[1]).join(' | ');
const accNames = rowNames(accordionContentHtml({ items: [{ title: '' }, { title: 'Two' }] }, null));
if (accNames !== 'Item 1 | Delete Item 1 | Two | Delete Two') errors.push(`Accordion rows with an empty item named: ${accNames}`);
const scrNames = rowNames(scrollingContentHtml({ items: ['  ', 'Dream it'] }));
if (scrNames !== 'Item 1 | Delete Item 1 | Dream it | Delete Dream it') errors.push(`Scrolling rows with an empty item named: ${scrNames}`);
// The block panel's shared popup takes the role of what it holds: each fill of #shape-pop sets its role and name first,
// an image's Edit is a menu named Edit, an Image Effect option list a listbox named by its row (editor.js, DOM only).
const ed = readFileSync(new URL('../app/src/editor.js', import.meta.url), 'utf8').split('\n');
const fills = ed.map((l, n) => [l, n]).filter(([l]) => /shapePop\.innerHTML = (?!'')/.test(l));
const unroled = fills.filter(([, n]) => !ed.slice(Math.max(0, n - 3), n + 1).some((l) => /popRole\('(menu|listbox|dialog)', /.test(l)));
if (fills.length < 10 || unroled.length) errors.push(`shape popup: ${unroled.length} of ${fills.length} fills set no role and name (line ${unroled.map(([, n]) => n + 1).join(', ')})`);
const roleBefore = (re) => { const n = ed.findIndex((l) => re.test(l)); return n < 0 ? '' : ed.slice(Math.max(0, n - 3), n + 1).join('\n'); };
if (!/popRole\('menu', 'Edit'\)/.test(roleBefore(/shapePop\.innerHTML = .*role="menuitem"/))) errors.push('shape popup: an image\'s Edit is not role=menu named Edit');
if (!/popRole\('listbox', row\[1\]\)/.test(roleBefore(/data-fx-opt=/))) errors.push('shape popup: an Image Effect option list is not a listbox named by its row');
// Every role=slider in a rendered color popup carries its value and range: shape color Custom, text color Custom.
const sliders = [
  shapeColorHtml({ swatches: ['#000000'], rgb: [200, 40, 40], a: 1, hsl: [0, 67, 47], custom: { format: 'rgb', h: 0, s: 0.8, v: 0.78, hex: '#C82828' }, opacity: true }),
  textBarHtml('normal', 'color', null, { hex: '#C82828', h: 0, s: 0.8, v: 0.78 }),
].flatMap((h) => h.match(/<[a-z]+ [^>]*role="slider"[^>]*>/g) || []);
const bareSliders = sliders.filter((t) => !/aria-valuenow="[^"]+"/.test(t) || !/aria-valuemin="[^"]+"/.test(t) || !/aria-valuemax="[^"]+"/.test(t));
if (sliders.length < 4 || bareSliders.length) errors.push(`color sliders: ${bareSliders.length} of ${sliders.length} lack aria-valuenow, -valuemin or -valuemax: ${bareSliders.join(' ')}`);
// No rendered block panel or Site Styles view holds an unnamed radiogroup; a Social Links Design tab's Alignment choices sit
// in one named Alignment. Animations with Fade: Medium is aria-pressed="true", Slow and Fast "false".
const unnamedGroups = (h) => (h.match(/<[a-z]+ [^>]*role="radiogroup"[^>]*>/g) || []).filter((t) => !/aria-label(ledby)?="[^"]+"/.test(t));
const tryHtml = (name, f) => { try { return f(); } catch (e) { errors.push(`${name} throws: ${e.message}`); return ''; } };
const social = tryHtml('Social Links Design tab', () => blockPanelHtml({ ...DESIGN_DEFAULTS }, 'Design', { kind: 'social', iconBorder: 'circle', iconStyle: 'border', align: 'center', iconSize: 'M' }));
if (!/role="radiogroup" aria-label="Alignment">(?:(?!<\/div>).)*data-soc-set="align"/.test(social)) errors.push('Social Links Design: the Alignment choices sit in no radiogroup named Alignment');
const grouped = { social, phoneLink: linkPopoverHtml('tel:123', [], false, 'phone'), colorTabs: shapeColorHtml({ swatches: ['#000000'], rgb: [0, 0, 0], a: 1, hsl: [0, 0, 0], tabs: true }),
  forms: tryHtml('Site Styles Forms', () => siteStylesHtml(null, 'Forms', [], { select: 'form-shape' })), tier: tryHtml('Site Styles Button', () => siteStylesHtml(null, 'ButtonTier', [], { select: 'tier-shape' })) };
for (const [name, h] of Object.entries(grouped)) if (!/role="radiogroup"/.test(h) || unnamedGroups(h).length) errors.push(`${name}: ${unnamedGroups(h).length} unnamed radiogroups, ${/role="radiogroup"/.test(h) ? '' : 'none drawn'}`);
const speeds = [...tryHtml('Site Styles Animations', () => siteStylesHtml({ anim: { style: 'Fade' } }, 'Animations')).matchAll(/class="ss-speed[^"]*" aria-pressed="(\w+)" data-ss-set="anim\.speed" data-v="(\w+)"/g)].map((m) => `${m[2]} ${m[1]}`).join(', ');
if (speeds !== 'Slow false, Medium true, Fast false') errors.push(`Animations with Fade: speeds read ${speeds || 'no aria-pressed'}`);
// A text bar's aria-expanded buttons say they open a popup, and an open one names its popup's role.
for (const [name, bar] of [['text bar', (o) => textBarHtml('normal', o)], ['message bar', (o) => messageBarHtml('normal', o)]]) {
  for (const open of name === 'text bar' ? ['style', 'color', 'align'] : ['style']) {
    const h = bar(open), btns = h.match(/<button [^>]*aria-expanded="[^"]*"[^>]*>/g) || [];
    const pop = (h.match(/class="tx-pop[^"]*" role="(\w+)"/) || [])[1], on = btns.find((b) => b.includes('aria-expanded="true"')) || '';
    if (!btns.length || btns.some((b) => !/aria-haspopup="\w+"/.test(b)) || !pop || !on.includes(`aria-haspopup="${pop}"`)) errors.push(`${name} with ${open} open: aria-expanded buttons without aria-haspopup, or the open one not naming its ${pop || 'missing'} popup`);
  }
}
// Download Page File and Export HTML keep letters and vowel signs of any script in the file name; anything else becomes one dash.
for (const [title, ext, w] of [['Über uns', 'json', 'über-uns.json'], ['Café', 'html', 'café.html'], ['東京', 'json', '東京.json'], ['हिन्दी', 'json', 'हिन्दी.json'], ['สวัสดี', 'html', 'สวัสดี.html'], ['a/b:c', 'json', 'a-b-c.json'], ['', 'json', 'page.json']]) {
  if (fileName(title, ext) !== w) errors.push(`fileName(${JSON.stringify(title)}, '${ext}'): want ${w}, got ${fileName(title, ext)}`);
}
// Undo and Redo name a step in plain words (step-words.js): a block by its kind and first words, a section's setting by
// its name; the stored label stays, and one no pattern knows is shown as stored.
{ const lay = { desktop: { area: [2, 3, 5, 9] } };
  const page = { sections: [{ id: 's', blocks: [{ id: 't', type: 'text', html: '<p>Welcome to Fluid Engine</p>', layout: lay }, { id: 'i', type: 'image', layout: lay }, { id: 'n', type: 'text', html: '<p>Welcome to Fluid Engine, a page</p>', layerName: 'Hero', layout: lay }, { id: 'w', type: 'text', html: '<h1>Welcome to Fluid Engine, a page</h1>', layout: lay }] }] };
  for (const [label, w] of [['Moved t to 2/3/5/9', 'Moved the Text "Welcome to Fluid Engine"'], ['Keyboard resized i to 2/3/5/10', 'Resized the Image'],
    ['Section s customHeight set to 40', 'Changed the section\'s height'], ['Something new', 'Something new'], ['Keyboard moved n to 3/3/6/9', 'Moved "Hero"'],
    ['Moved w to 2/3/5/9', 'Moved the Text "Welcome to Fluid…"'], ['Moved x to 2/3/5/9', 'Moved a block'], ['Duplicated 2 blocks', 'Duplicated 2 blocks'], ['Hid on desktop with Cmd+Shift+H', 'Hid on desktop with Cmd+Shift+H']]) {
    if (stepWords(label, page) !== w) errors.push(`stepWords(${JSON.stringify(label)}): want ${w}, got ${stepWords(label, page)}`);
  }
}
// A section's own name (section-name.js) names it in Undo and in Other Pages; unnamed, its first words do.
{ const page = { sections: [{ id: 'p', name: 'Pricing', blocks: [{ id: 'q', type: 'text', html: '<p>Plans and prices</p>' }] }, { id: 'u', blocks: [{ id: 'v', type: 'text', html: '<p>Plans and prices</p>' }] }] };
  for (const [label, w] of [['Move Section Down p', 'Moved the section "Pricing" down'], ['Moved section p', 'Moved the section "Pricing"'], ['Renamed section p', 'Named the section "Pricing"'], ['Move Section Up u', 'Moved the section "Plans and prices" up']]) {
    if (stepWords(label, page) !== w) errors.push(`stepWords(${JSON.stringify(label)}): want ${w}, got ${stepWords(label, page)}`);
  }
  if (firstWords(page.sections[0]) !== 'Pricing' || firstWords(page.sections[1]) !== 'Plans and prices') errors.push(`firstWords: want Pricing and Plans and prices, got ${firstWords(page.sections[0])} and ${firstWords(page.sections[1])}`);
}
// Pinned earlier saves (save-pins.js, ours): every pinned save outlives the ten kept, the oldest unpinned go first.
{ const list = Array.from({ length: 12 }, (_, k) => ({ at: 12 - k, pin: k === 11 })), ats = (l) => l.map((v) => v.at).join(' ');
  if (ats(trimSaves(list, 10)) !== '12 11 10 9 8 7 6 5 4 1') errors.push(`trimSaves of 12 with the oldest pinned: want 12 11 10 9 8 7 6 5 4 1, got ${ats(trimSaves(list, 10))}`);
  const pinned = Array.from({ length: 11 }, (_, k) => ({ at: 11 - k, pin: true }));
  if (trimSaves(pinned, 10).length !== 11) errors.push(`trimSaves of 11 pinned: want all 11, got ${trimSaves(pinned, 10).length}`);
  const one = [{ at: 3 }, { at: 2 }, { at: 1, pin: true }];
  if (dropOrder(one).join(' ') !== '1 0 2') errors.push(`dropOrder with the oldest pinned: want 1 0 2, got ${dropOrder(one).join(' ')}`);
  const row = saveRowHtml({ at: 1, name: 'Before the redesign', pin: true }, 0, 'Today 14:32, 6 sections', '');
  if (!row.includes('Before the redesign') || !row.includes('Today 14:32, 6 sections') || !row.includes('aria-checked="true"')) errors.push('the row of a named pinned save lacks its name, its time or its pin');
}
// An earlier save downloaded as a page file (save-download.js, ours): named by the page and the save's time, its text a
// page model Open Page File reads; a picture the store lacks is left out and counted.
{ const at = new Date(2026, 11, 1, 14, 32).getTime();
  if (versionFileName('About us', at) !== 'about-us-14-32.json') errors.push(`versionFileName('About us', 14:32): want about-us-14-32.json, got ${versionFileName('About us', at)}`);
  if (!versionFileName('', at).startsWith('page-')) errors.push(`versionFileName('', at): want a name starting page-, got ${versionFileName('', at)}`);
  const area = [1, 1, 3, 9], page = (src) => ({ title: 'About us', sections: [{ id: 's1', rows: { desktop: 8, mobile: 6 }, blocks: [{ id: 'b1', type: 'image', src, layout: { desktop: { area }, mobile: { area } } }] }] });
  const memory = (list) => ({ getItem: (k) => (k === 'page:about:saves' ? JSON.stringify(list) : null) });
  const files = [], save = (text, name) => files.push(name);
  let got = null; try { got = await downloadVersion('page:about', at, 'About us', { store: memory([{ at, model: page('a.png') }]), save }); } catch (e) { errors.push(`downloadVersion throws: ${e.message}`); }
  let parsed = null; try { parsed = JSON.parse(got?.text); } catch {}
  if (!isPageModel(parsed) || got?.name !== 'about-us-14-32.json' || files[0] !== 'about-us-14-32.json' || got?.missing !== 0) errors.push(`downloadVersion of a store holding one save: want about-us-14-32.json holding a page model, got ${JSON.stringify(got)}`);
  const lost = await downloadVersion('page:about', at, '', { store: memory([{ at, model: page(`store:${'a'.repeat(32)}`) }]), save, fill: async (m) => m }).catch(() => null);
  if (lost?.missing !== 1 || lost.text.includes('store:')) errors.push(`downloadVersion of a save whose picture is gone: want it left out and counted 1, got ${JSON.stringify(lost)}`);
  if (await downloadVersion('page:about', at + 1, '', { store: memory([{ at, model: page('a.png') }]), save }) !== null) errors.push('downloadVersion of a time with no save: want null');
}
// Picture storage (picture-storage.js, ours): the hashes a kept text names, the stored ones no kept text names, and the
// panel's words for the store's count, size and how full the browser says its storage is.
{ const refs = storeRefs('{"src":"store:abc","bg":"store:def"}');
  if (refs.join(' ') !== 'abc def') errors.push(`storeRefs of two references: want abc def, got ${refs.join(' ')}`);
  const unused = unusedHashes(['abc', 'def', 'ghi'], ['{"a":"store:abc"}', '{"b":"store:ghi"}']);
  if (unused.join(' ') !== 'def') errors.push(`unusedHashes with abc and ghi kept: want def, got ${unused.join(' ')}`);
  const words = storageWords(46, 38.2e6, { usage: 12, quota: 100 });
  if (!['46 pictures', '38.2 MB', '12%'].every((w) => words.includes(w))) errors.push(`storageWords(46, 38.2 MB, 12 of 100): want 46 pictures, 38.2 MB and 12%, got ${words}`);
}
// Check Page's Phones rows (page-check-phone.js, ours): an overlap on phones only, a block hidden in both views, a block
// below the section's phone rows; each opens Mobile view. Stack children have no place of their own: the demo, no rows.
{ const at = (m, d, more = {}) => ({ layout: { mobile: { area: m, ...more.m }, desktop: { area: d, ...more.d } } });
  const kid = { id: 'k1', type: 'text', ...at([1, 1, 3, 9], [1, 1, 3, 9]) };
  const sec = { id: 's1', name: 'Phones', rows: { mobile: 6, desktop: 8 }, blocks: [
    { id: 't1', type: 'text', ...at([1, 1, 3, 9], [1, 2, 3, 12]) },
    { id: 'i1', type: 'image', ...at([2, 1, 4, 9], [1, 14, 3, 25]) },
    { id: 'h1', type: 'text', ...at([4, 1, 5, 9], [4, 2, 5, 12], { m: { hidden: true }, d: { hidden: true } }) },
    { id: 'c1', type: 'button', ...at([5, 1, 9, 9], [6, 2, 8, 12]) },
    { id: 'st', type: 'stack', children: [kid, { ...kid, id: 'k2' }], ...at([10, 1, 11, 9], [9, 2, 10, 12]) },
  ] };
  const got = phoneIssues({ sections: [sec] }, () => '').map((r) => `${r.bid} ${r.what} ${r.view}`).join('; ');
  const want = 'i1 Overlaps Text 1 on phones mobile; h1 Hidden in both views mobile; c1 Cut off on phones mobile; st Cut off on phones mobile';
  if (got !== want) errors.push(`phoneIssues: want ${want}, got ${got}`);
  const layered = { ...sec, blocks: [sec.blocks[0], { ...sec.blocks[1], ...at([2, 1, 4, 9], [2, 2, 3, 12]) }] };
  if (phoneIssues({ sections: [layered] }, () => '').length) errors.push('phoneIssues: two blocks that overlap on desktop too are a layer, not a phone problem');
  const demo = phoneIssues(DEMO, () => '');
  if (demo.length) errors.push(`phoneIssues on the demo: want no rows, got ${demo.map((r) => `${r.bid} ${r.what}`).join('; ')}`);
}
// Check Page words (page-check-words.js, ours): Lorem ipsum and 'Your title here' are placeholders, plain words are not;
// 'the the' is a repeated word, a name capitalised twice and a number are not; a Text reading Lorem ipsum gives one row.
{ const want = (what, got, exp) => { if (JSON.stringify(got) !== JSON.stringify(exp)) errors.push(`${what}: want ${JSON.stringify(exp)}, got ${JSON.stringify(got)}`); };
  want("placeholderIn('Lorem ipsum dolor sit amet')", placeholderIn('Lorem ipsum dolor sit amet'), 'Lorem ipsum');
  want("placeholderIn('Your title here')", placeholderIn('Your title here'), 'Your title here');
  want("placeholderIn('Fresh bread daily')", placeholderIn('Fresh bread daily'), null);
  want("placeholderIn of a template's starter heading", placeholderIn('Your heading here'), 'Your heading here');
  want("repeatedWords('we bake the the bread')", repeatedWords('we bake the the bread'), ['the the']);
  want("repeatedWords('Bora Bora and 10 10')", repeatedWords('Bora Bora and 10 10'), []);
  const rows = wordIssues({ sections: [{ id: 's1', name: 'Words', blocks: [{ id: 't1', type: 'text', html: '<p>Lorem ipsum</p>' }, { id: 'b1', type: 'button', label: 'Order now' }] }] }, () => '');
  want('wordIssues on a Text reading Lorem ipsum', rows.map((r) => `${r.bid} ${r.what}`), ['t1 Placeholder words: Lorem ipsum']);
  want('wordIssues on the demo', wordIssues(DEMO, () => '').map((r) => `${r.bid} ${r.what}`), []);
}
// Check Page's tap rows (phone-tap.js, ours): a Button whose phone place is one column by one row is too small to tap;
// over 4 columns and 2 rows it is not; hidden on phones it is skipped; a full-width Button at 375 px is at least 300 wide.
{ const btn = (m, more = {}) => ({ id: 'b1', type: 'button', label: 'Go', href: '/a', layout: { mobile: { area: m, ...more }, desktop: { area: [1, 2, 3, 8] } } });
  const sec = (b) => ({ id: 's1', name: 'Taps', gap: 11, rowGap: 11, rows: { mobile: 8, desktop: 8 }, blocks: [b] });
  const small = phoneIssues({ sections: [sec(btn([1, 2, 2, 3]))] }, () => '', 375);
  if (!small.some((r) => r.bid === 'b1' && r.what.startsWith('Too small to tap on phones') && r.view === 'mobile')) errors.push(`tap rows: a 1 x 1 phone Button wants a 'Too small to tap on phones' row, got ${small.map((r) => r.what).join('; ') || 'none'}`);
  const big = phoneIssues({ sections: [sec(btn([1, 2, 3, 6]))] }, () => '', 375);
  if (big.length) errors.push(`tap rows: a Button over 4 columns and 2 rows wants none, got ${big.map((r) => r.what).join('; ')}`);
  const hid = phoneIssues({ sections: [sec(btn([1, 2, 2, 3], { hidden: true }))] }, () => '', 375);
  if (hid.length) errors.push(`tap rows: a Button hidden on phones wants none, got ${hid.map((r) => r.what).join('; ')}`);
  const full = tapSize(btn([1, 2, 3, 10]), sec(btn([1, 2, 3, 10])), 375);
  if (!(full?.w >= 300)) errors.push(`tapSize: a full-width Button at 375 wants at least 300 wide, got ${JSON.stringify(full)}`);
}
// Check Page's links that lead nowhere (check-links.js, ours): a #name not on the page, a site page that does not
// exist, a mailto: with no address or no @, a tel: with under 3 digits; outside addresses are not listed.
{ const ctx = { anchors: ['about'], pages: ['about'] };
  const has = (href, c, words) => String(linkIssues(href, c) || '').includes(words);
  if (!has('#pricing', { anchors: ['about'], pages: [] }, 'not on this page')) errors.push(`linkIssues('#pricing') without that anchor: got ${linkIssues('#pricing', { anchors: ['about'], pages: [] })}`);
  if (linkIssues('#about', { anchors: ['about'], pages: [] }) !== null) errors.push("linkIssues('#about') with that anchor is not null");
  if (!has('/shop', { anchors: [], pages: ['about'] }, 'not a page of this site')) errors.push(`linkIssues('/shop'): got ${linkIssues('/shop', { anchors: [], pages: ['about'] })}`);
  if (linkIssues('/about', ctx) !== null) errors.push("linkIssues('/about') with that page is not null");
  if (!has('mailto:', ctx, 'no address')) errors.push(`linkIssues('mailto:'): got ${linkIssues('mailto:', ctx)}`);
  if (!has('mailto:bob', ctx, 'not an address')) errors.push(`linkIssues('mailto:bob'): got ${linkIssues('mailto:bob', ctx)}`);
  if (linkIssues('mailto:bob@example.com', ctx) !== null) errors.push("linkIssues('mailto:bob@example.com') is not null");
  if (!has('tel:1', ctx, 'no number')) errors.push(`linkIssues('tel:1'): got ${linkIssues('tel:1', ctx)}`);
  if (linkIssues('https://example.com', ctx) !== null) errors.push("linkIssues('https://example.com') is not null");
  const anchors = anchorsOf({ sections: [{ anchor: 'pricing', blocks: [{ id: 'b1', html: '<h2 id="team">Team</h2>' }] }] });
  if (!['pricing', 'team', 'b1'].every((a) => anchors.includes(a))) errors.push(`anchorsOf misses a section anchor, heading id or block id: got ${anchors.join(' ')}`);
}
// Check Page's weight rows (check-weight.js, ours): a picture over 1 MB as stored, a heading over 70 letters, a section
// with no shown block and nothing behind it; a section with only a background picture is not empty.
{ const lay = { desktop: { area: [1, 1, 3, 9] }, mobile: { area: [1, 1, 3, 9] } };
  const rows = (sec, size) => weightIssues({ sections: [{ id: 's1', name: 'Weight', blocks: [], ...sec }] }, () => size).map((r) => r.what);
  const img = (size) => rows({ blocks: [{ id: 'i1', type: 'image', src: 'store:0123456789abcdef0123456789abcdef', layout: lay }] }, size);
  if (!img(3.4e6).some((w) => w.startsWith('Heavy picture (3.4 MB)'))) errors.push(`weightIssues, a 3.4 MB picture: want 'Heavy picture (3.4 MB)', got ${img(3.4e6).join('; ')}`);
  if (img(400e3).length) errors.push(`weightIssues, a 400 KB picture: want no rows, got ${img(400e3).join('; ')}`);
  if (img(null).length) errors.push(`weightIssues, a picture not yet read: want no rows, got ${img(null).join('; ')}`);
  const long = rows({ blocks: [{ id: 't1', type: 'text', html: `<h2>${'a'.repeat(94)}</h2><p>${'b'.repeat(200)}</p>`, layout: lay }] }, null);
  if (long.join('; ') !== 'Long heading (94 letters)') errors.push(`weightIssues, a 94-letter h2: want 'Long heading (94 letters)', got ${long.join('; ')}`);
  const short = rows({ blocks: [{ id: 't2', type: 'text', html: `<h2>${'a'.repeat(70)}</h2>`, layout: lay }] }, null);
  if (short.length) errors.push(`weightIssues, a 70-letter h2: want no rows, got ${short.join('; ')}`);
  if (rows({}, null).join('; ') !== 'Empty section') errors.push(`weightIssues, no blocks and no background: want 'Empty section', got ${rows({}, null).join('; ')}`);
  const hidden = rows({ blocks: [{ id: 'h1', type: 'text', html: '<p>x</p>', layout: { desktop: { ...lay.desktop, hidden: true }, mobile: { ...lay.mobile, hidden: true } } }] }, null);
  if (hidden.join('; ') !== 'Empty section') errors.push(`weightIssues, a block hidden in both views: want 'Empty section', got ${hidden.join('; ')}`);
  const pic = rows({ bgImage: 'https://example.com/a.jpg' }, null);
  if (pic.length) errors.push(`weightIssues, only a background picture: want no rows, got ${pic.join('; ')}`);
}
// Page Settings' SEO Title (page-seo-title.js, ours): empty, the Title — the site's name; set, its own words. The box sits
// under Title, named SEO Title, with a 'n / 60' counter; the search preview cuts it past 60 characters.
{ const auto = seoTitleOf({ seoTitle: '', title: 'About', site: 'Bakery' }), own = seoTitleOf({ seoTitle: 'Our Story', title: 'About', site: 'Bakery' });
  if (auto !== 'About — Bakery') errors.push(`seoTitleOf, empty: want 'About — Bakery', got '${auto}'`);
  if (own !== 'Our Story') errors.push(`seoTitleOf, set: want 'Our Story', got '${own}'`);
  const ps = pageSettingsHtml({ title: 'About', site: 'Bakery', description: '', auto: '', address: 'x/about', pictures: [] });
  const box = (ps.match(/<input[^>]*aria-label="SEO Title"[^>]*>/) || [''])[0];
  if (!box) errors.push('Page Settings has no input named SEO Title');
  else if (!box.includes('placeholder="About — Bakery"')) errors.push(`the SEO Title box's placeholder is not 'About — Bakery': ${box}`);
  if (!/class="ps-seo-count"[^>]*>0 \/ 60</.test(ps)) errors.push("Page Settings' SEO Title has no '0 / 60' counter");
  const long = searchTitleLine('x'.repeat(70));
  if (long.length !== 60 || !long.endsWith('…')) errors.push(`the search preview's title past 60 characters: want 59 and an ellipsis, got ${long.length}`);
}
// Copy Link to Section (ours, section-link-copy.js): a section with no Anchor Link gets one from its heading, kept free
// on the page, and the link is the site's address with the page and #anchor, else the page's own file.
{
  const got = sectionLinkOf({ address: 'https://example.com', page: 'about', anchor: '', heading: 'Meet the team', place: 3, taken: ['meet-the-team'] });
  if (got.anchor !== 'meet-the-team-2' || got.url !== 'https://example.com/about#meet-the-team-2') errors.push(`sectionLinkOf with an address: want meet-the-team-2 at https://example.com/about#meet-the-team-2, got ${JSON.stringify(got)}`);
  const rel = sectionLinkOf({ address: '', page: 'about', anchor: '', heading: 'Meet the team', place: 3, taken: ['meet-the-team'] });
  if (rel.url !== 'about.html#meet-the-team-2') errors.push(`sectionLinkOf with no address: want about.html#meet-the-team-2, got ${rel.url}`);
  const own = sectionLinkOf({ address: 'https://example.com', page: 'about', anchor: 'team', heading: 'Meet the team', place: 3, taken: ['team'] });
  if (own.anchor !== 'team' || own.made) errors.push(`sectionLinkOf keeps a section's own Anchor Link: got ${JSON.stringify(own)}`);
  const bare = sectionLinkOf({ address: '', page: null, anchor: '', heading: '', place: 3, taken: [] });
  if (bare.url !== 'index.html#section-3') errors.push(`sectionLinkOf with no heading on the home page: want index.html#section-3, got ${bare.url}`);
  if (headingOf({ blocks: [{ html: '<p>x</p>' }, { html: '<h2>Meet <em>the</em> team</h2>' }] }) !== 'Meet the team') errors.push("headingOf does not read the section's first heading");
  if (!COPY_LINK_ROW.includes('data-cm="sm-link"') || !/item\('sm-edit', 'Edit Section'\),\s*COPY_LINK_ROW,/.test(readFileSync(new URL('../app/src/section-menu.js', import.meta.url), 'utf8'))) errors.push('the section menu has no Copy Link to Section row after Edit Section');
}
// Revert Block (ours, block-revert.js): one ringed block back as at the last Save in the view shown, the others as they are.
{
  const t1 = (text, area) => ({ id: 't1', type: 'text', html: `<p>${text}</p>`, layout: { desktop: { area, z: 1 } } });
  const i1 = { id: 'i1', type: 'image', layout: { desktop: { area: [3, 6, 5, 10], z: 2 } } }, b9 = { id: 'b9', type: 'button', layout: { desktop: { area: [6, 1, 7, 4], z: 3 } } };
  const saved = [{ id: 's', blocks: [t1('a', [1, 1, 2, 5]), i1] }], now = [{ id: 's', blocks: [t1('b', [3, 1, 4, 5]), b9] }], keep = JSON.stringify(now);
  const one = revertBlock(now, saved, 's', 't1', 'desktop'), t = one[0].blocks.find((b) => b.id === 't1');
  if (t?.html !== '<p>a</p>' || JSON.stringify(t.layout.desktop.area) !== '[1,1,2,5]' || !one[0].blocks.some((b) => b.id === 'b9')) errors.push(`revertBlock t1: want text a at [1,1,2,5] and b9 kept, got ${JSON.stringify(one[0].blocks)}`);
  if (JSON.stringify(now) !== keep) errors.push('revertBlock changed the sections it was given');
  const two = revertBlock(one, saved, 's', 'b9', 'desktop');
  if (two[0].blocks.some((b) => b.id === 'b9')) errors.push('revertBlock b9 (added since): it is still there');
  const all = revertBlock(two, saved, 's', 'i1', 'desktop');
  if (JSON.stringify(all[0].blocks.map((b) => b.id)) !== '["t1","i1"]') errors.push(`revertBlock i1 (removed since): want t1 then i1, got ${all[0].blocks.map((b) => b.id)}`);
  const left = diffSections(saved, all, 'desktop').s.count;
  if (left !== 0) errors.push(`Changes after reverting every block: want 0, got ${left}`);
  const d = diffSections(saved, now, 'desktop');
  if (!revertable(d, 's', 't1') || !revertable(d, 's', 'b9') || revertable(diffSections(saved, all, 'desktop'), 's', 't1')) errors.push('revertable: Revert Block is offered for a ringed block alone');
  // A removed block's red box takes a press only where no block shown now sits on its saved cells.
  const atop = (area, hidden) => [{ id: 'x', layout: { desktop: { area, z: 1, hidden } } }];
  if (!boxPressable([3, 6, 5, 10], now[0].blocks, 'desktop')) errors.push('boxPressable: a red box with no block on its cells takes no press');
  if (boxPressable([3, 6, 5, 10], atop([4, 8, 6, 12]), 'desktop')) errors.push('boxPressable: a red box under a block moved onto its cells takes the press from it');
  if (!boxPressable([3, 6, 5, 10], atop([4, 8, 6, 12], true), 'desktop') || !boxPressable([3, 6, 5, 10], atop([5, 6, 7, 10]), 'desktop')) errors.push('boxPressable: a hidden block, or one on the next rows, keeps the red box from taking a press');
  if (!contextMenuHtml({ canPaste: false, revert: true }).includes('data-cm="revert-block"') || contextMenuHtml({ canPaste: false }).includes('revert-block')) errors.push('the block menu has Revert Block only for a ringed block');
}
// A folded stack's rows in Layers (ours, layers-fold.js): its blocks hide, unless the Filter words match one of them.
{
  const rows = [{ id: 's', label: 'Stack' }, { id: 'a', kidOf: 's', label: 'a' }, { id: 'b', kidOf: 's', label: 'b' }, { id: 'c', label: 'c' }];
  const ids = (set) => [...set].sort().join(' ');
  if (ids(foldedRows(rows, new Set(['s']), [])) !== 'c s') errors.push(`foldedRows with s folded: want c s, got ${ids(foldedRows(rows, new Set(['s']), []))}`);
  if (ids(foldedRows(rows, new Set(['s']), ['b'])) !== 'b s') errors.push(`foldedRows with s folded and the word b: want b s, got ${ids(foldedRows(rows, new Set(['s']), ['b']))}`);
  if (ids(foldedRows(rows, new Set(), [])) !== 'a b c s') errors.push('foldedRows with nothing folded does not show every row');
  if (ids(foldedRows(rows.map((r) => (r.id === 'a' ? { ...r, on: true } : r)), new Set(['s']), [])) !== 'a b c s') errors.push('foldedRows: a selected child does not open its folded stack');
}
// Layers' Hidden, Locked and Phone changes chips (ours, layers-chips.js): either chip's rows, and a stack whose child is one.
{
  const rows = [{ id: 'a', hidden: true }, { id: 'b', locked: true }, { id: 'c' }, { id: 'd', kidOf: 'e', hidden: true }, { id: 'e' }];
  const ids = (set) => [...set].sort().join(' ');
  if (JSON.stringify(chipCounts(rows)) !== '{"hidden":2,"locked":1,"phone":0}') errors.push(`chipCounts: want hidden 2, locked 1, phone 0, got ${JSON.stringify(chipCounts(rows))}`);
  if (ids(chipRows(rows, ['locked'])) !== 'b') errors.push(`chipRows with Locked on: want b, got ${ids(chipRows(rows, ['locked']))}`);
  if (ids(chipRows(rows, ['hidden'])) !== 'a d e') errors.push(`chipRows with Hidden on: want a d e, got ${ids(chipRows(rows, ['hidden']))}`);
  if (ids(chipRows(rows, ['hidden', 'locked'])) !== 'a b d e') errors.push(`chipRows with Hidden and Locked on: want a b d e, got ${ids(chipRows(rows, ['hidden', 'locked']))}`);
  if (ids(chipRows(rows, [])) !== 'a b c d e') errors.push('chipRows with no chip on does not keep every row');
  const html = chipsHtml({ hidden: 2, locked: 0, phone: 0 }, []);
  if (!html.includes('Hidden 2') || !/data-chip="locked"[^>]*disabled/.test(html) || /data-chip="hidden"[^>]*disabled/.test(html)) errors.push(`chipsHtml: want Hidden 2 on and Locked disabled, got ${html}`);
  if (!chipsHtml({ hidden: 2, locked: 0, phone: 0 }, ['hidden']).includes('data-chip="hidden" aria-pressed="true"')) errors.push('chipsHtml: a chip that is on does not say aria-pressed="true"');
}
// The Code Editor view's word count on a Markdown text (ours, md-count.js): words as the page shows them, minutes at 230.
{
  const md = [['# Hello world\n\n- one [two](http://x.y/z) **three**', 5], ['', 0], ['well-known <b>tag</b>', 2], ['| a | b |\n|---|---|\n| 3 | x |', 4], ['```js\nlet x = 1\n```', 3]];
  for (const [t, n] of md) if (mdWordCount(t) !== n) errors.push(`mdWordCount(${JSON.stringify(t)}): want ${n}, got ${mdWordCount(t)}`);
  if (readingMinutes(231) !== 2 || readingMinutes(1) !== 1) errors.push(`readingMinutes: want 2 for 231 and 1 for 1, got ${readingMinutes(231)} and ${readingMinutes(1)}`);
  for (const [args, want] of [[['a b c d', 0, 3], '2 of 4 words'], [['a b c d', 2, 2], '4 words, 1 min read'], [[''], '0 words']]) if (countText(...args) !== want) errors.push(`countText(${JSON.stringify(args)}): want ${want}, got ${countText(...args)}`);
}
// The Outline's moves in the Code Editor view (ours, md-outline-move.js): a heading carries its part, subheadings too.
{
  const t = '# A\na\n## A1\nx\n# B\nb\n', s = sectionOf(t, 0);
  if (s?.from !== 0 || s?.to !== 3) errors.push(`sectionOf(t, 0): want the lines 0 to 3, got ${JSON.stringify(s)}`);
  if (moveSection(t, 4, 0) !== '# B\nb\n# A\na\n## A1\nx\n') errors.push(`moveSection(t, 4, 0): got ${JSON.stringify(moveSection(t, 4, 0))}`);
  if (moveSection(t, 0, 2) !== t) errors.push('moveSection(t, 0, 2): a drop inside its own part changes the text');
  if (sectionOf('```\n# no\n```\n# Y\n', 1) !== null) errors.push('sectionOf: a line in a code fence heads a part');
}
// A form's Date field: Earliest date, Latest date and No weekends (ours, form-date-range.js), worked out on the day given.
{
  const today = '2026-12-01', rows = dateRowsHtml({ kind: 'date' }, (l, k) => `<${k}>${l}`);
  for (const w of ['Earliest date', 'Latest date', 'No weekends']) if (!rows.includes(w)) errors.push(`dateRowsHtml: no ${w} row`);
  const lim = (f) => JSON.stringify(dateLimits(f, today));
  if (lim({ earliest: 'today', latest: { days: 30 } }) !== '{"min":"2026-12-01","max":"2026-12-31"}') errors.push(`dateLimits today to 30 days: got ${lim({ earliest: 'today', latest: { days: 30 } })}`);
  if (lim({}) !== '{}') errors.push(`dateLimits with no bound: got ${lim({})}`);
  for (const [v, f, want] of [['2026-12-05', { weekdays: true }, 'weekday'], ['2026-11-30', { earliest: 'today' }, 'early'], ['2026-12-02', { earliest: 'today', weekdays: true }, null], ['2027-01-01', { latest: '2026-12-31' }, 'late']]) {
    const got = dateError(v, f, today);
    if (got !== want) errors.push(`dateError(${v}, ${JSON.stringify(f)}): want ${want}, got ${got}`);
  }
  const f = { kind: 'date', earliest: { days: 10 } };
  if (writeDateBound(f, 'latest', 'in 2 days', today) !== false || f.latest) errors.push('writeDateBound: a Latest date before the Earliest is kept');
  if (!writeDateBound(f, 'latest', '2026-12-24', today) || f.latest !== '2026-12-24' || writeDateBound(f, 'earliest', 'soon', today) !== false) errors.push('writeDateBound: a fixed Latest date is refused, or a word that is no date is kept');
  const html = formFieldHtml({ kind: 'date', label: 'Date', earliest: 'today' }, (h) => h);
  if (!html.includes('data-earliest="today"')) errors.push('the Date field\'s markup with Earliest date Today has no data-earliest="today"');
}
// An Audio block's transcript (ours, audio-transcript.js): paragraphs, times in seconds, escaped words, the panel's box.
{
  const got = JSON.stringify(transcriptLines('0:30 Host: Hello\nThanks for\n\n1:02:05 Bye'));
  if (got !== JSON.stringify([{ t: 30, text: 'Host: Hello Thanks for' }, { t: 3725, text: 'Bye' }])) errors.push(`transcriptLines: got ${got}`);
  if (transcriptHtml({ auTranscript: '' }) !== '') errors.push('transcriptHtml: an empty Transcript box draws something');
  const html = transcriptHtml({ auTranscript: '0:30 Hi <b>' });
  if (!/<button[^>]*data-t="30"/.test(html) || !html.includes('Hi &lt;b&gt;')) errors.push(`transcriptHtml: no time button with data-t="30" and the escaped words, got ${html}`);
  if (!/<textarea[^>]*aria-label="Transcript"[^>]*data-sp-field="auTranscript"/.test(standinContentHtml({ name: 'Audio', values: {} }))) errors.push('the Audio block\'s Content panel has no Transcript box');
}
// The Desktop view's tablet widths (ours, tablet-width.js): their names, their landscape, and the chip's list order.
{
  for (const [w, want] of [[768, 'Tablet 768'], [834, 'Tablet 834'], [1280, '1280 px'], [0, 'Fit to window']]) if (deskWidthName(w) !== want) errors.push(`deskWidthName(${w}): want ${want}, got ${deskWidthName(w)}`);
  for (const [w, want] of [[768, 1024], [834, 1194], [1280, null]]) if (tabletSideways(w) !== want) errors.push(`tabletSideways(${w}): want ${want}, got ${tabletSideways(w)}`);
  const list = deskWidthListHtml(), at = list.indexOf('>Tablet 768<'), at1024 = list.indexOf('>1024 px<');
  if (at < 0 || at1024 < 0 || at > at1024) errors.push(`the Desktop width list has no 'Tablet 768' before '1024 px': ${list}`);
}
// A published Map's Full screen (map-fullscreen.js): the browser's own where it can, else the window; the button's two names.
{
  for (const [doc, want] of [[{ fullscreenEnabled: true }, 'native'], [{ fullscreenEnabled: false }, 'overlay'], [{}, 'overlay']]) if (fsMode(doc) !== want) errors.push(`fsMode(${JSON.stringify(doc)}): want ${want}, got ${fsMode(doc)}`);
  if (fsLabel(false) !== 'Full screen' || fsLabel(true) !== 'Exit full screen') errors.push(`fsLabel: want 'Full screen' and 'Exit full screen', got '${fsLabel(false)}' and '${fsLabel(true)}'`);
  if (!MAP_ZOOM_SCRIPT(22).includes('bindMapFullscreen')) errors.push('MAP_ZOOM_SCRIPT does not run bindMapFullscreen');
}
// Pictures in a published Markdown or Text block open in the lightbox (lightbox-inline.js, ours): 160 px across or more,
// not in a link, not decorative; the wrapper is named 'Open image: <alt>'. It rides in LIGHTBOX_SCRIPT and in Preview.
{
  const cat = { alt: 'Cat', inLink: false, decorative: false };
  for (const [img, w, want] of [[cat, 400, true], [cat, 120, false], [{ ...cat, inLink: true }, 400, false], [{ ...cat, alt: '', decorative: true }, 400, false]]) {
    if (lightboxable(img, { width: w }) !== want) errors.push(`lightboxable(${JSON.stringify(img)}, { width: ${w} }): want ${want}`);
  }
  if (inlineName('Cat') !== 'Open image: Cat') errors.push(`inlineName('Cat'): want 'Open image: Cat', got '${inlineName('Cat')}'`);
  if (inlineName('') !== 'Open image') errors.push(`inlineName(''): want 'Open image', got '${inlineName('')}'`);
  if (!LIGHTBOX_SCRIPT.includes(INLINE_LIGHTBOX_SCRIPT) || !INLINE_LIGHTBOX_SCRIPT.includes('markInlinePictures')) errors.push('LIGHTBOX_SCRIPT does not run markInlinePictures');
  try { new Function(INLINE_LIGHTBOX_SCRIPT); } catch (e) { errors.push(`INLINE_LIGHTBOX_SCRIPT does not parse: ${e.message}`); }
}
// The open lightbox's Full screen (lightbox-full.js): only where the browser can, its two names, Escape's two steps.
{
  if (canFull({ fullscreenEnabled: true }) !== true || canFull({}) !== false) errors.push(`canFull: want true with fullscreenEnabled and false without, got ${canFull({ fullscreenEnabled: true })} and ${canFull({})}`);
  if (fullLabel(false) !== 'Full screen' || fullLabel(true) !== 'Exit full screen') errors.push(`fullLabel: want 'Full screen' and 'Exit full screen', got '${fullLabel(false)}' and '${fullLabel(true)}'`);
  if (escapeStep(true, true) !== 'leave-full' || escapeStep(false, true) !== 'close') errors.push(`escapeStep: want 'leave-full' in full screen and 'close' out of it, got '${escapeStep(true, true)}' and '${escapeStep(false, true)}'`);
  if (!LIGHTBOX_SCRIPT.includes('bindLightboxFull')) errors.push('LIGHTBOX_SCRIPT does not run bindLightboxFull');
}
// All pictures, the open lightbox's grid (lightbox-grid.js): columns of about 180 px, the arrows by row and column, Home and End.
{
  for (const [w, want] of [[1000, 5], [300, 1], [100, 1]]) if (gridCols(w, 180) !== want) errors.push(`gridCols(${w}, 180): want ${want}, got ${gridCols(w, 180)}`);
  for (const [i, key, want] of [[2, 'ArrowDown', 7], [9, 'ArrowDown', 9], [7, 'ArrowUp', 2], [3, 'ArrowUp', 3], [0, 'ArrowLeft', 0], [11, 'ArrowRight', 11], [4, 'ArrowRight', 5], [4, 'End', 11], [8, 'Home', 0]]) {
    if (gridMove(i, key, 5, 12) !== want) errors.push(`gridMove(${i}, '${key}', 5, 12): want ${want}, got ${gridMove(i, key, 5, 12)}`);
  }
  if (!LIGHTBOX_GRID_SCRIPT.includes('bindLightboxGrid') || !LIGHTBOX_GALLERY_SCRIPT.includes(LIGHTBOX_GRID_SCRIPT)) errors.push('LIGHTBOX_GALLERY_SCRIPT does not run bindLightboxGrid');
}
// A published Menu's names on a phone (menu-swipe.js): a swipe of 60 px or more, mostly sideways, steps to the next or
// previous menu; a short or mostly vertical one takes none. The fades show where the line cuts a name; the polite line counts from 1.
{
  for (const [dx, dy, want] of [[-80, 10, 1], [70, -20, -1], [-40, 5, 0], [-80, 90, 0]]) if (swipeStep(dx, dy) !== want) errors.push(`swipeStep(${dx}, ${dy}): want ${want}, got ${swipeStep(dx, dy)}`);
  for (const [args, want] of [[[0, 300, 600], { left: false, right: true }], [[300, 300, 600], { left: true, right: false }], [[0, 300, 300], { left: false, right: false }]]) {
    if (JSON.stringify(edgeFades(...args)) !== JSON.stringify(want)) errors.push(`edgeFades(${args}): want ${JSON.stringify(want)}, got ${JSON.stringify(edgeFades(...args))}`);
  }
  if (namesSaid('Dinner', 2, 5) !== 'Dinner, 3 of 5') errors.push(`namesSaid('Dinner', 2, 5): want 'Dinner, 3 of 5', got '${namesSaid('Dinner', 2, 5)}'`);
  if (!MENU_TABS_SCRIPT.includes('bindMenuSwipe')) errors.push('MENU_TABS_SCRIPT does not run bindMenuSwipe');
  try { new Function(MENU_TABS_SCRIPT); } catch (e) { errors.push(`MENU_TABS_SCRIPT does not parse: ${e.message}`); }
}
// Listen from here (listen-from.js): the sentence holding a place in a node's words; a node it never read starts at the
// top. The polite line names where the reading starts, and Export HTML's Listen script runs the binding.
{
  const S3 = [{ node: 'p1', from: 0, to: 20 }, { node: 'p1', from: 21, to: 40 }, { node: 'p2', from: 0, to: 10 }];
  for (const [node, offset, want] of [['p1', 25, 1], ['p2', 3, 2], ['p9', 0, 0], ['p1', 0, 0], ['p1', 20, 1], ['p1', 99, 1]]) {
    if (sentenceAt(S3, node, offset) !== want) errors.push(`sentenceAt(.., '${node}', ${offset}): want ${want}, got ${sentenceAt(S3, node, offset)}`);
  }
  if (startSaid('Opening hours') !== 'Reading from: Opening hours') errors.push(`startSaid('Opening hours'): want 'Reading from: Opening hours', got '${startSaid('Opening hours')}'`);
  if (!LISTEN_SCRIPT.includes('bindListenFrom')) errors.push('LISTEN_SCRIPT does not run bindListenFrom');
  try { new Function(LISTEN_SCRIPT); } catch (e) { errors.push(`LISTEN_SCRIPT does not parse: ${e.message}`); }
}
// The Promotional Pop-up dialog's Preview (promo-preview.js): the draft on at once, shown as a modal, marked a preview.
{
  const p = previewModel({ title: 'Sale', on: false, delay: 30 }).promoPopup;
  if (p.on !== true || 'delay' in p || p.trigger?.seconds !== 0) errors.push(`previewModel: want on true and no delay, got ${JSON.stringify(p)}`);
  const html = previewHtml({ title: 'Sale', action: 'email' }, 'desktop');
  for (const want of ['Sale', 'role="dialog"', 'data-preview']) if (!html.includes(want)) errors.push(`previewHtml of 'Sale' with an email sign-up has no ${want}`);
  if (/ hidden data-after=|<script|onsubmit=/.test(html)) errors.push('previewHtml: the preview is hidden, or its sign-up can send');
  if (!/<button[^>]*class="fe-promo-close"[^>]*aria-label="Close"/.test(previewHtml({ title: '' }, 'mobile'))) errors.push('previewHtml of an empty title has no Close button');
}
// Who a Promotional Pop-up waits for (promo-visits.js): a return visit, N pages viewed, not those signed up; 30 minutes apart is a new visit.
{
  for (const [t, v, want] of [[{ returning: true }, { sessions: 1, pages: 4 }, false], [{ returning: true }, { sessions: 2, pages: 4 }, true], [{ pages: 3 }, { sessions: 1, pages: 2 }, false], [{ pages: 3 }, { sessions: 1, pages: 3 }, true], [{ notSigned: true }, { sessions: 1, pages: 1, signed: true }, false], [{ notSigned: true }, { sessions: 1, pages: 1 }, true]]) {
    if (qualifies(t, v) !== want) errors.push(`qualifies(${JSON.stringify(t)}, ${JSON.stringify(v)}): want ${want}`);
  }
  const kept = new Map(), store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, x) => kept.set(k, String(x)), key: (i) => [...kept.keys()][i] ?? null, get length() { return kept.size; } };
  const t0 = Date.UTC(2026, 0, 1), one = countVisit(store, t0), two = countVisit(store, t0 + 40 * 6e4);
  if (one.sessions !== 1 || two.sessions !== 2 || two.pages !== 2) errors.push(`countVisit 40 minutes apart: want sessions 1 then 2 and pages 2, got ${JSON.stringify([one, two])}`);
  if (countVisit(store, t0 + 45 * 6e4).sessions !== 2) errors.push('countVisit 5 minutes after a page: want the same visit');
  store.setItem('fe-newsletter-signed:promo-popup', '{}');
  if (!countVisit(store, t0 + 50 * 6e4).signed) errors.push('countVisit after a sign-up: want signed');
  for (const f of ['visitsOf', 'qualifies', 'countVisit']) if (!PROMO_SCRIPT.includes(`function ${f}`)) errors.push(`PROMO_SCRIPT does not write function ${f} ahead of bindPromoPopup`);
  const kept3 = promoOf({ promoPopup: { trigger: { seconds: 2, pages: 3, notSigned: true } } }).trigger;
  if (JSON.stringify(kept3) !== '{"seconds":2,"pages":3,"notSigned":true}') errors.push(`promoOf keeps the visit terms: got ${JSON.stringify(kept3)}`);
}
// The size badge's words (badge-pixels.js, ours): the grid size, then the ring's box in whole pixels, then for a move its place.
{
  if (JSON.stringify(pixelSize({ width: 480.4, height: 215.6 })) !== '[480,216]') errors.push(`pixelSize({ width: 480.4, height: 215.6 }): want [480, 216], got ${JSON.stringify(pixelSize({ width: 480.4, height: 215.6 }))}`);
  const t = [2, 7, 5, 13], resize = badgeText(t, false, [480, 216]), move = badgeText(t, true, [480, 216]);
  if (resize !== '6 × 3 · 480 × 216 px') errors.push(`badgeText of a resize: want '6 × 3 · 480 × 216 px', got '${resize}'`);
  if (!move.includes('col 6, row 2') || !move.includes('480 × 216 px')) errors.push(`badgeText of a move: want '480 × 216 px' and 'col 6, row 2', got '${move}'`);
  if (badgeText(t, false, null) !== '6 × 3' || badgeText(t, true, null) !== '6 × 3 · col 6, row 2') errors.push(`badgeText with no pixels: want '6 × 3' and '6 × 3 · col 6, row 2', got '${badgeText(t, false, null)}' and '${badgeText(t, true, null)}'`);
}
// A published header's links that do not fit go under More (header-more.js, ours); none fitting beside More means the phone menu.
{
  for (const [widths, room, want] of [[[80, 90, 100, 70], 400, 4], [[80, 90, 100, 70], 300, 2], [[80, 90], 100, 0], [[], 300, 0]]) {
    const got = fitLinks(widths, room, 60);
    if (got !== want) errors.push(`fitLinks(${JSON.stringify(widths)}, ${room}, 60): want ${want}, got ${got}`);
  }
  if (!/<button class="header-more-button"[^>]*aria-expanded="false"[^>]*>More<\/button>/.test(moreHtml())) errors.push('moreHtml has no closed More button');
  if (!HEADER_FIT_SCRIPT.includes('bindHeaderMore') || !HEADER_FIT_SCRIPT.includes('function fitLinks')) errors.push('HEADER_FIT_SCRIPT does not run bindHeaderMore with fitLinks');
}
// The Cookie Banner's choices per kind (cookie-choices.js, ours): a frame's kind from its address, what a kept choice
// allows ('accept' all, an object its kinds), a Decline kept as every kind off, and Manage on the banner with Manage choices on.
{
  for (const [src, want] of [['https://www.youtube-nocookie.com/embed/x', 'videos'], ['https://open.spotify.com/embed/track/y', 'music'], ['https://maps.google.com/maps?q=a&output=embed', 'maps'], ['https://codepen.io/a/embed/b', 'other']]) {
    if (kindOf(src) !== want) errors.push(`kindOf('${src}'): want '${want}', got '${kindOf(src)}'`);
  }
  if (allowed('accept', 'maps') !== true) errors.push("allowed('accept', 'maps'): want true");
  if (allowed({ videos: true }, 'maps') !== false) errors.push("allowed({ videos: true }, 'maps'): want false");
  const none = keptChoices('decline');
  if (!Object.keys(none).length || Object.values(none).some(Boolean) || JSON.stringify(Object.keys(none)) !== '["videos","music","maps","other"]') errors.push(`keptChoices('decline'): want every kind false, got ${JSON.stringify(none)}`);
  const on = cookieBannerHtml({ cookieBanner: { on: true, manage: true } }), off = cookieBannerHtml({ cookieBanner: { on: true } });
  if (!/<button type="button" data-cookie="manage">Manage<\/button>/.test(on) || !/class="fe-cookie-panel" role="dialog" aria-modal="true" aria-labelledby=/.test(on)) errors.push('cookieBannerHtml with manage on has no Manage button or no labelled panel');
  if (off.includes('data-cookie="manage"') || off.includes('fe-cookie-panel')) errors.push('cookieBannerHtml with manage off has a Manage button or a panel');
  for (const name of ['function kindOf', 'function allowed', 'function keptChoices', 'function bindChoices', 'const KINDS']) if (!COOKIE_BANNER_SCRIPT.includes(name)) errors.push(`COOKIE_BANNER_SCRIPT does not write ${name} ahead of bindCookieBanner`);
  // Accept with less motion asked for: a linked section background stays without src; an Embed's frame loads.
  const frame = (cls, src) => ({ dataset: { src }, classList: { contains: (c) => cls === c }, nextElementSibling: { classList: { contains: (c) => c === 'fe-cookie-wait' }, remove() {} }, removeAttribute(n) { if (n === 'data-src') delete this.dataset.src; } });
  const bg = frame('section-background-link', 'https://www.youtube-nocookie.com/embed/abc'), em = frame('', 'https://www.youtube-nocookie.com/embed/def');
  const btn = () => ({ on: null, addEventListener(t, fn) { this.on = fn; } }), accept = btn(), decline = btn();
  const banner = { hidden: false, querySelector: (s) => (s.includes('accept') ? accept : s.includes('decline') ? decline : null) };
  const fake = { defaultView: { matchMedia: () => ({ matches: true }), navigator: {} }, querySelector: (s) => (s === '.fe-cookie-banner' ? banner : null), querySelectorAll: () => [bg, em].filter((f) => f.dataset.src) };
  try { bindCookieBanner(fake); accept.on(); } catch (e) { errors.push(`bindCookieBanner on a fake page threw ${e.message}`); }
  if (bg.src) errors.push(`Accept with reduced motion loads the linked section background: src ${bg.src}`);
  if (!em.src) errors.push('Accept with reduced motion leaves an Embed frame without src');
}
// The Cookie Banner dialog's Preview (cookie-preview.js, ours): the draft shown, marked a preview, in its Position; the
// defaults stand in for empty fields.
{
  const popup = cookiePreviewHtml({ words: 'We use cookies', accept: 'OK', decline: 'No', position: 'popup' }, 'desktop');
  for (const want of ['We use cookies', '>OK<', '>No<', 'data-preview', 'fe-cookie-popup']) if (!popup.includes(want)) errors.push(`cookiePreviewHtml of a popup draft has no ${want}`);
  if (/ hidden>|class="fe-cookie-(?:foot|settings)"/.test(popup.replace(/<p class="fe-cookie-preview-note" role="status" hidden>/, ''))) errors.push('cookiePreviewHtml: the banner is hidden, or the preview carries the footer link');
  if (!cookiePreviewHtml({ words: 'We use cookies', position: 'bar' }, 'desktop').includes('fe-cookie-bar')) errors.push('cookiePreviewHtml of a bar draft has no fe-cookie-bar');
  const mobile = cookiePreviewHtml({}, 'mobile');
  if (!mobile.includes('This site uses cookies') || !mobile.includes('data-view="mobile"')) errors.push('cookiePreviewHtml({}, \'mobile\') has not the default words or the mobile view');
}
// A published accordion of more than ten items folds after the tenth (accordion-more.js, ours): where it folds, nothing to fold
// at ten, the button's words, and the published script carrying the helpers ahead of bindAccordionAll.
{
  for (const [n, keep, want] of [[24, 10, 10], [10, 10, null], [11, 10, 10]]) if (foldAt(n, keep) !== want) errors.push(`foldAt(${n}, ${keep}): want ${want}, got ${foldAt(n, keep)}`);
  for (const [hidden, open, want] of [[14, false, 'Show 14 more'], [14, true, 'Show fewer'], [1, false, 'Show 1 more']]) if (moreLabel(hidden, open) !== want) errors.push(`moreLabel(${hidden}, ${open}): want '${want}', got '${moreLabel(hidden, open)}'`);
  for (const name of ['function foldAt', 'function moreLabel', 'function unfoldFor', 'function bindAccordionMore']) if (!ACCORDION_ALL_SCRIPT.includes(name)) errors.push(`ACCORDION_ALL_SCRIPT does not write ${name} ahead of bindAccordionAll`);
}
// Each published accordion item's Copy link button (accordion-link.js, ours): the page's address with its #part swapped for
// the title button's id, and the published script parsing and carrying bindItemLinks.
{
  for (const [href, id, want] of [['https://a.io/faq?x=1#top', 'button-acc1-3', 'https://a.io/faq?x=1#button-acc1-3'], ['file:///s/faq.html', 'button-a-1', 'file:///s/faq.html#button-a-1']]) {
    if (itemLink(href, id) !== want) errors.push(`itemLink('${href}', '${id}'): want '${want}', got '${itemLink(href, id)}'`);
  }
  try { new Function(ACCORDION_ALL_SCRIPT); } catch (e) { errors.push(`ACCORDION_ALL_SCRIPT does not parse: ${e.message}`); }
  if (!ACCORDION_ALL_SCRIPT.includes('function bindItemLinks')) errors.push('ACCORDION_ALL_SCRIPT does not write bindItemLinks');
}
// A published link to a file says its kind (file-links.js, ours): the kind from the address before any ? or #, a
// download under its own name on this site only, the kind shown after the words and the words a screen reader hears.
{
  for (const [href, want] of [['/files/menu.pdf?v=2', 'PDF'], ['https://a.test/report.XLSX#x', 'XLSX'], ['/about', null], ['https://a.test', null]]) {
    if (fileKindOf(href) !== want) errors.push(`fileKindOf('${href}'): want ${want}, got ${fileKindOf(href)}`);
  }
  const own = fileLinks('<a href="/menu.pdf">Menu</a>'), other = fileLinks('<a href="https://b.test/a.pdf">A</a>');
  if (!own.includes('download') || !/<span[^>]*>\s*PDF<\/span>/.test(own)) errors.push(`fileLinks of a link to /menu.pdf: want download and a span reading PDF, got ${own}`);
  if (other.includes('download')) errors.push(`fileLinks of a link to another site's PDF: want no download, got ${other}`);
  const image = '<a class="sqs-block-image-link" href="/menu.pdf"><img alt="Menu"></a>';
  if (fileLinks(image) !== image) errors.push('fileLinks changed an Image link');
  if (fileWords('Menu', 'PDF') !== 'Menu, PDF file') errors.push(`fileWords('Menu', 'PDF'): want 'Menu, PDF file', got '${fileWords('Menu', 'PDF')}'`);
}
// The Code Editor view's Wrap and text size (code-view-prefs.js, ours): the size steps along its list and stops at the
// ends, what this browser kept is read back, a store that throws gives the view as it was, and the style wraps at 16px.
{
  for (const [size, by, want] of [[13, 1, 14], [20, 1, 20], [11, -1, 11], [16, -1, 14]]) if (stepSize(size, by) !== want) errors.push(`stepSize(${size}, ${by}): want ${want}, got ${stepSize(size, by)}`);
  const kept = keptView({ getItem: () => '{"wrap":true,"size":16}' }), none = keptView({ getItem: () => { throw new Error('no storage'); } });
  if (kept.wrap !== true || kept.size !== 16) errors.push(`keptView of a store holding wrap and 16: want { wrap: true, size: 16 }, got ${JSON.stringify(kept)}`);
  if (none.wrap !== false || none.size !== 14) errors.push(`keptView of a store that throws: want { wrap: false, size: 14 }, got ${JSON.stringify(none)}`);
  const style = viewStyle({ wrap: true, size: 16 });
  if (!style.includes('pre-wrap') || !style.includes('16px')) errors.push(`viewStyle({ wrap: true, size: 16 }): want pre-wrap and 16px, got ${style}`);
}
// The Code and Markdown editors' line tools (code-line-tools.js, ours): F9 sorts as a reader reads (numbers by value, É as
// E), Shift+F9 Z to A; Cmd+Alt+U keeps the first of repeated lines; Cmd+Alt+R reverses; Cmd+J joins, the first indent kept.
{
  const v = 'b\na10\na9\nÉclair';
  for (const [name, r, want] of [
    ['sortLines(v, 0, 15)', sortLines(v, 0, 15), 'a9\na10\nb\nÉclair'],
    ['sortLines(v, 0, 15, true)', sortLines(v, 0, 15, true), 'Éclair\nb\na10\na9'],
    ["uniqueLines('x\\ny\\nx', 0, 5)", uniqueLines('x\ny\nx', 0, 5), 'x\ny'],
    ["reverseLines('1\\n2\\n3', 0, 5)", reverseLines('1\n2\n3', 0, 5), '3\n2\n1'],
    ["joinLines('  a\\n  b', 0, 8)", joinLines('  a\n  b', 0, 8), '  a b'],
    ["sortLines('b\\na\\n', 0, 0) (a caret: the whole text, its ending newline kept)", sortLines('b\na\n', 0, 0), 'a\nb\n'],
    ["joinLines('a\\n  b\\nc', 1, 1) (a caret: its line and the next)", joinLines('a\n  b\nc', 1, 1), 'a b\nc'],
  ]) if (r?.value !== want) errors.push(`${name}: want ${JSON.stringify(want)}, got ${JSON.stringify(r?.value)}`);
  const sel = sortLines('x\nc\nb\ny', 2, 5);
  if (sel?.start !== 2 || sel?.end !== 5) errors.push(`sortLines of the lines c and b: want the selection 2 to 5 on them, got ${sel?.start} to ${sel?.end}`);
  if (sortLines('a\nb', 0, 3) !== null) errors.push('sortLines of lines in order: want null (no edit), got an edit');
}
// The Mobile view's phone bars (phone-bars.js, ours): the notch widths get a 47 px status bar and a 34 px home bar, 360
// and 375 a 20 px status bar and none; an unknown width gets 390's. A first-section block at 0 px sits under it, at 80 px not.
{
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [w, want] of [[390, { top: 47, bottom: 34 }], [375, { top: 20, bottom: 0 }], [999, { top: 47, bottom: 34 }]]) {
    if (!same(barsOf(w), want)) errors.push(`barsOf(${w}): want ${JSON.stringify(want)}, got ${JSON.stringify(barsOf(w))}`);
  }
  const high = { id: 'b1', top: 0, first: true }, low = { id: 'b2', top: 80, first: true };
  const hit = underStatus([high], 390).map((b) => b.id).join(','), none = underStatus([low], 390);
  if (hit !== 'b1') errors.push(`underStatus of a first-section block at 0 px at 390: want b1, got '${hit}'`);
  if (none.length) errors.push(`underStatus of a first-section block at 80 px at 390: want [], got ${JSON.stringify(none)}`);
}
// Back, Forward and a reload bring back what was open (page-state.js, ours): an item's key, a kept state put back on a fake
// page with a three-item accordion whose first item is open, and a state naming a block the page no longer has.
{
  if (stateKey('block-a1', 2) !== 'block-a1:2') errors.push(`stateKey('block-a1', 2): want 'block-a1:2', got '${stateKey('block-a1', 2)}'`);
  const el = (attrs = {}) => { const a = { ...attrs }; return { attrs: a, setAttribute: (k, v) => { a[k] = String(v); }, removeAttribute: (k) => { delete a[k]; }, hasAttribute: (k) => k in a }; };
  const items = [1, 2, 3].map((n) => { const li = el(n === 1 ? { 'data-is-open': 'true' } : {}), btn = el({ 'aria-expanded': String(n === 1) }); li.btn = btn; li.querySelector = (s) => (s === '.accordion-item__click-target' ? btn : null); return li; });
  const acc = { querySelectorAll: (s) => (s === '.accordion-item' ? items : []), querySelector: () => null };
  const page = { getElementById: (id) => (id === 'block-a1' ? acc : null) };
  const opened = () => items.map((li, i) => (li.hasAttribute('data-is-open') ? i + 1 : '')).join('');
  try { restoreState(page, { open: ['block-a1:2'], tabs: { 'block-m1': 1 }, more: ['block-t1'] }); } catch (e) { errors.push(`restoreState on a fake page threw ${e.message}`); }
  if (opened() !== '2' || items[1].btn.attrs['aria-expanded'] !== 'true' || items[0].btn.attrs['aria-expanded'] !== 'false') errors.push(`restoreState of { open: ['block-a1:2'] }: want item 2 alone open, got '${opened()}'`);
  try { restoreState(page, { open: ['block-gone:1'] }); } catch (e) { errors.push(`restoreState naming block-gone threw ${e.message}`); }
  if (opened() !== '2') errors.push(`restoreState of { open: ['block-gone:1'] } changed the page: open now '${opened()}'`);
}
// ...and a chart's hidden series and an Image Compare's split (page-state-more.js): a three-item legend under block-c1
// whose items toggle on a press as chart-legend.js's do, a Compare box under block-i1, and a state naming block-gone.
{
  const el = (attrs = {}) => { const a = { ...attrs }; return { attrs: a, getAttribute: (k) => (k in a ? a[k] : null), setAttribute: (k, v) => { a[k] = String(v); }, removeAttribute: (k) => { delete a[k]; }, hasAttribute: (k) => k in a }; };
  const lis = [1, 2, 3].map(() => { const li = el({ 'aria-pressed': 'true' }); li.tagName = 'LI'; li.presses = 0; li.click = () => { li.presses++; li.setAttribute('aria-pressed', String(li.attrs['aria-pressed'] === 'false')); }; return li; });
  const ul = { children: lis };
  const chart = { querySelector: (s) => (s === '.chart-block-legend ul' ? ul : null), querySelectorAll: () => [] };
  const props = {}, handle = el({ 'aria-valuenow': '50' }), box = { style: { setProperty: (k, v) => { props[k] = v; } }, querySelector: (s) => (s === '.fe-compare-handle' ? handle : null) };
  const image = { querySelector: (s) => (s === '.fe-compare' ? box : null), querySelectorAll: () => [] };
  const page = { getElementById: (id) => ({ 'block-c1': chart, 'block-i1': image })[id] || null };
  const pressed = () => lis.map((li) => li.attrs['aria-pressed']).join(',');
  try { restoreMore(page, { legend: { 'block-c1': [2] }, compare: { 'block-i1': 30 } }); } catch (e) { errors.push(`restoreMore on a fake page threw ${e.message}`); }
  if (pressed() !== 'true,false,true' || lis.map((li) => li.presses).join('') !== '010') errors.push(`restoreMore of { legend: { 'block-c1': [2] } }: want item 2 alone pressed (aria-pressed true,false,true), got ${pressed()}`);
  if (props['--at'] !== '30%' || handle.attrs['aria-valuenow'] !== '30') errors.push(`restoreMore of { compare: { 'block-i1': 30 } }: want --at 30% and aria-valuenow 30, got '${props['--at']}' and '${handle.attrs['aria-valuenow']}'`);
  try { restoreMore(page, { legend: { 'block-c1': [2] } }); } catch (e) { errors.push(`restoreMore run again threw ${e.message}`); }
  if (lis[1].presses !== 1) errors.push(`restoreMore run again pressed item 2 again: ${lis[1].presses} presses`);
  try { restoreMore(page, { legend: { 'block-gone': [1] }, sort: { 'block-gone:1': [0, 'ascending'] }, filter: { 'block-gone:1': 'x' }, compare: { 'block-gone': 10 } }); } catch (e) { errors.push(`restoreMore naming block-gone threw ${e.message}`); }
  if (pressed() !== 'true,false,true' || props['--at'] !== '30%') errors.push(`restoreMore naming block-gone changed the page: legend ${pressed()}, --at '${props['--at']}'`);
  try { new Function(PAGE_STATE_SCRIPT); } catch (e) { errors.push(`PAGE_STATE_SCRIPT does not parse: ${e.message}`); }
}
// Send another response (form-again.js, ours): its button, the plan for a three-step form at step 3 holding a typed
// text field and a ticked checkbox, and none for a form that redirects after sending.
{
  if (!/<button[^>]*>Send another response<\/button>/.test(sendAnotherHtml())) errors.push(`sendAnotherHtml(): want a button reading 'Send another response', got ${sendAnotherHtml()}`);
  const fake = (dataset) => ({ dataset, querySelectorAll: () => [{ type: 'text', tagName: 'INPUT', value: 'x' }, { type: 'checkbox', tagName: 'INPUT', checked: true, value: 'on' }, { type: 'text', tagName: 'INPUT', value: '' }] });
  const plan = resetPlan(fake({ step: '2' }));
  if (JSON.stringify(plan) !== '{"clear":2,"step":0}') errors.push(`resetPlan of a text field holding 'x', a ticked checkbox, at step 3 of 3: want { clear: 2, step: 0 }, got ${JSON.stringify(plan)}`);
  const away = resetPlan(fake({ step: '2', redirect: '/thanks' }));
  if (away !== null) errors.push(`resetPlan of a form with data-redirect: want null, got ${JSON.stringify(away)}`);
  try { new Function(SEND_ANOTHER_SCRIPT); } catch (e) { errors.push(`SEND_ANOTHER_SCRIPT does not parse: ${e.message}`); }
}
// Phone and email links on a computer (contact-links.js, ours): a tel: keeps its number as written, a mailto: gives its
// address without the ?subject, a web link is none; a computer gets the card, a phone not; the email card's two buttons.
{
  const tel = contactOf('tel:+4712345678'), mail = contactOf('mailto:hi@a.test?subject=Hello');
  if (tel?.kind !== 'phone' || !['+47 12 34 56 78', '+4712345678'].includes(tel?.value)) errors.push(`contactOf('tel:+4712345678'): want { kind: 'phone', value: '+4712345678' }, got ${JSON.stringify(tel)}`);
  if (JSON.stringify(contactOf('tel:+47%2012%2034')) !== '{"kind":"phone","value":"+47 12 34"}') errors.push(`contactOf('tel:+47%2012%2034'): want the number with its spaces, got ${JSON.stringify(contactOf('tel:+47%2012%2034'))}`);
  if (JSON.stringify(mail) !== '{"kind":"email","value":"hi@a.test"}') errors.push(`contactOf('mailto:hi@a.test?subject=Hello'): want { kind: 'email', value: 'hi@a.test' }, got ${JSON.stringify(mail)}`);
  if (contactOf('https://a.test') !== null) errors.push(`contactOf('https://a.test'): want null, got ${JSON.stringify(contactOf('https://a.test'))}`);
  if (wantsCard({ coarse: false, touch: false }) !== true) errors.push('wantsCard({ coarse: false, touch: false }): want true');
  if (wantsCard({ coarse: true, touch: true }) !== false) errors.push('wantsCard({ coarse: true, touch: true }): want false');
  const card = contactCardHtml(mail || { kind: 'email', value: 'hi@a.test' });
  if (!card.includes('Copy address') || !card.includes('Write email') || !/role="dialog"[^>]*aria-label="hi@a.test"/.test(card)) errors.push(`contactCardHtml of hi@a.test: want a dialog named hi@a.test with Copy address and Write email, got ${card}`);
  if (!contactCardHtml(tel || { kind: 'phone', value: '+4712345678' }).includes('Copy number')) errors.push('contactCardHtml of a phone: want Copy number');
  try { new Function(CONTACT_LINKS_SCRIPT); } catch (e) { errors.push(`CONTACT_LINKS_SCRIPT does not parse: ${e.message}`); }
}
// Save contact's hours, profiles and folding (contact-extras.js, ours): the hours as one note, a known network as
// X-SOCIALPROFILE and any other site as URL, a 100-octet line in two, the second starting with a space.
{
  const week = [{ days: 'Mon-Fri', open: '09:00', close: '17:00' }, { days: 'Sat', open: '10:00', close: '14:00' }];
  if (hoursNote(week) !== 'Mon-Fri 9-17, Sat 10-14') errors.push(`hoursNote(Mon-Fri 09:00-17:00, Sat 10:00-14:00): want 'Mon-Fri 9-17, Sat 10-14', got ${JSON.stringify(hoursNote(week))}`);
  const site = weekHours(['9am-5pm', '9am-5pm', '9am-5pm', '9am-5pm', '9am-5pm', '10am-2pm', 'Closed']);
  if (hoursNote(site) !== 'Mon-Fri 9-17, Sat 10-14') errors.push(`hoursNote(weekHours of the site's 9am-5pm weekdays, Sat 10am-2pm): want 'Mon-Fri 9-17, Sat 10-14', got ${JSON.stringify(site)}`);
  const pl = profileLines([{ url: 'https://x.com/site' }, { url: 'https://a.test/' }, { url: 'mailto:a@b.co' }]);
  if (JSON.stringify(pl) !== '["X-SOCIALPROFILE;TYPE=x:https://x.com/site","URL:https://a.test/"]') errors.push(`profileLines(x.com, a.test, mailto:): want the X profile and a URL line, got ${JSON.stringify(pl)}`);
  const fl = foldLine('a'.repeat(100));
  if (fl.length !== 2 || fl[0].length !== 75 || fl[1] !== ` ${'a'.repeat(25)}`) errors.push(`foldLine of a 100-octet line: want 75 octets, then a space and 25, got ${JSON.stringify(fl)}`);
  const vc = vcard({ name: 'Kafe', hours: week, profiles: [{ url: 'https://x.com/site' }], map: 'https://www.google.com/maps/dir/?api=1&destination=Kafe' });
  if (!vc.includes('NOTE:Mon-Fri 9-17') || !vc.includes('\r\nX-SOCIALPROFILE;TYPE=x:https://x.com/site\r\n') || !vc.includes('URL;TYPE=map:https://www.google.com/maps/dir/')) errors.push(`vcard with hours, an X profile and a map link: want NOTE, X-SOCIALPROFILE and URL;TYPE=map lines, got ${JSON.stringify(vc)}`);
  if (vc.split('\r\n').some((l) => new TextEncoder().encode(l).length > 75)) errors.push(`vcard: want every line at most 75 octets, got ${JSON.stringify(vc)}`);
  if (vcard({ name: 'Kafe' }).includes('NOTE:') || vcard({ name: 'Kafe' }).includes('X-SOCIALPROFILE')) errors.push('vcard without hours or profiles: want no NOTE or X-SOCIALPROFILE line');
  try { new Function(CONTACT_EXTRAS_TEXT); } catch (e) { errors.push(`CONTACT_EXTRAS_TEXT does not parse: ${e.message}`); }
}
// Call and Email on a published Map's card (map-call.js, ours): the tel: drops the spaces and keeps the plus, the Call link
// is named by the number as written, neither gives nothing, and the canvas's links stay out of the tab order.
{
  if (callHref('+47 12 34 56 78') !== 'tel:+4712345678') errors.push(`callHref('+47 12 34 56 78'): want 'tel:+4712345678', got ${callHref('+47 12 34 56 78')}`);
  if (callHref('') !== '') errors.push(`callHref(''): want '', got ${callHref('')}`);
  const both = contactButtonsHtml({ phone: '+47 12 34 56 78', email: 'hi@a.test' }, true);
  if (!both.includes('href="tel:+4712345678"') || !both.includes('href="mailto:hi@a.test"') || !both.includes('aria-label="Call +47 12 34 56 78"') || both.includes('tabindex')) errors.push(`contactButtonsHtml of a phone and an email, live: want a tel:+4712345678 link named 'Call +47 12 34 56 78' and a mailto:hi@a.test link, got ${both}`);
  if (contactButtonsHtml({}, true) !== '') errors.push(`contactButtonsHtml({}, true): want '', got ${contactButtonsHtml({}, true)}`);
  const inert = contactButtonsHtml({ phone: '+47 12 34 56 78', email: 'hi@a.test' }, false);
  if ((inert.match(/tabindex="-1"/g) || []).length !== 2) errors.push(`contactButtonsHtml on the canvas: want both links with tabindex="-1", got ${inert}`);
}
// Autosave's wait and leave save (autosave-delay.js, ours): a kept '60000' is a minute, anything else the default; leaving
// saves only with unsaved changes and nothing held; the list marks the picked wait.
{
  const holding = (v) => ({ getItem: () => v });
  if (keptDelay(holding('60000')) !== 60000) errors.push(`keptDelay of a store holding '60000': want 60000, got ${keptDelay(holding('60000'))}`);
  if (keptDelay(holding('abc')) !== DEFAULT_DELAY) errors.push(`keptDelay of a store holding 'abc': want ${DEFAULT_DELAY}, got ${keptDelay(holding('abc'))}`);
  let thrown = null; try { thrown = keptDelay({ getItem: () => { throw new Error('blocked'); } }); } catch (e) { thrown = e.message; }
  if (thrown !== DEFAULT_DELAY) errors.push(`keptDelay of a store that throws: want ${DEFAULT_DELAY}, got ${thrown}`);
  if (leaveSave({ on: true, leave: true, dirty: true, busy: false }) !== true) errors.push('leaveSave({ on, leave, dirty, not busy }): want true');
  if (leaveSave({ on: true, leave: true, dirty: true, busy: true }) !== false) errors.push('leaveSave with busy true: want false');
  if (leaveSave({ on: true, leave: true, dirty: false, busy: false }) !== false) errors.push('leaveSave with dirty false: want false');
  const list = delayListHtml(60000), checked = [...list.matchAll(/aria-checked="true"[^>]*>([^<]*)</g)].map((m) => m[1]);
  if (!/aria-checked="true"[^>]*>After 1 minute</.test(list) || !checked.includes('After 1 minute') || !list.includes('aria-checked="false" data-ms="30000">After 30 seconds')) errors.push(`delayListHtml(60000): want 'After 1 minute' alone of the waits aria-checked true, got ${list}`);
}
// Rename a made page (page-rename.js, ours): 'about-us' renamed 'Our Story' moves its model and earlier saves to
// 'our-story' and leaves no 'about-us' key; an empty name is refused; updateLinks sends /about-us and /about-us#team on.
{
  const kept = new Map(), mem = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  const K = 'fluid-editor:model:v2';
  mem.setItem('fluid-editor:pages:v1', JSON.stringify([{ name: 'about-us', title: 'About Us' }]));
  mem.setItem(`${K}:about-us`, JSON.stringify({ title: 'About Us', sections: [{ id: 's1', blocks: [] }] }));
  mem.setItem(`${K}:about-us:saves`, '[{"at":1,"model":{"sections":[]}}]');
  if (renamePage('about-us', '   ', mem) !== null) errors.push('renamePage to an empty name: want null (refused)');
  const page = renamePage('about-us', 'Our Story', mem);
  if (page?.name !== 'our-story') errors.push(`renamePage('about-us', 'Our Story'): want the name 'our-story', got ${JSON.stringify(page)}`);
  if (JSON.parse(mem.getItem(`${K}:our-story`) || '{}').sections?.[0]?.id !== 's1' || JSON.parse(mem.getItem(`${K}:our-story`) || '{}').title !== 'Our Story') errors.push(`renamePage: want the model under our-story titled Our Story, got ${mem.getItem(`${K}:our-story`)}`);
  if (mem.getItem(`${K}:our-story:saves`) !== '[{"at":1,"model":{"sections":[]}}]') errors.push('renamePage: the earlier saves did not move to our-story');
  const left = [...kept.keys()].filter((k) => k.includes('about-us'));
  if (left.length) errors.push(`renamePage: want no 'about-us' key left, got ${left.join(', ')}`);
  if (!mem.getItem('fluid-editor:pages:v1').includes('"name":"our-story"')) errors.push(`renamePage: the made pages list does not name our-story: ${mem.getItem('fluid-editor:pages:v1')}`);
  const model = { sections: [{ id: 's', blocks: [{ id: 'b1', type: 'button', label: 'Go', href: '/about-us' }, { id: 'b2', type: 'text', html: '<p><a href="/about-us#team">Team</a> <a href="/about-usx">Other</a></p>' }] }] };
  const out = updateLinks(model, 'about-us', 'our-story'), blocks = out.sections[0].blocks;
  if (blocks[0].href !== '/our-story') errors.push(`updateLinks of a Button to /about-us: want /our-story, got ${blocks[0].href}`);
  if (blocks[1].html !== '<p><a href="/our-story#team">Team</a> <a href="/about-usx">Other</a></p>') errors.push(`updateLinks of a Text link to /about-us#team: want /our-story#team (and /about-usx kept), got ${blocks[1].html}`);
}
// Add a Section's Removed list kept for the tab (trash-keep.js, ours): a list kept for 'about' reads back for 'about' only;
// eleven entries keep ten; a store that throws or holds broken JSON reads as an empty list.
{
  const kept = new Map(), mem = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  const entry = (id) => ({ id, name: `Section ${id}`, count: 1, section: { id, blocks: [{ id: `${id}-b` }] } });
  const a = entry('a'), b = entry('b');
  keepTrash('about', [a, b], mem);
  const back = keptTrash('about', mem);
  if (JSON.stringify(back) !== JSON.stringify([a, b])) errors.push(`keptTrash('about') after keepTrash('about', [a, b]): want [a, b], got ${JSON.stringify(back)}`);
  if (JSON.stringify(keptTrash('home', mem)) !== '[]') errors.push(`keptTrash('home') with only 'about' kept: want [], got ${JSON.stringify(keptTrash('home', mem))}`);
  const eleven = Array.from({ length: 11 }, (_, i) => entry(`s${i}`));
  keepTrash('about', eleven, mem);
  const ten = keptTrash('about', mem);
  if (ten.length !== 10 || ten[0].id !== 's0' || ten[9].id !== 's9') errors.push(`keepTrash with eleven entries: want the first ten kept, got ${ten.map((x) => x.id).join(',')}`);
  const throws = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); }, removeItem: () => { throw new Error('blocked'); } };
  let read = null; try { keepTrash('about', [a], throws); read = keptTrash('about', throws); } catch (e) { read = e.message; }
  if (JSON.stringify(read) !== '[]') errors.push(`keptTrash of a store that throws: want [], got ${JSON.stringify(read)}`);
  const broken = { getItem: () => '{not json' };
  if (JSON.stringify(keptTrash('about', broken)) !== '[]') errors.push(`keptTrash of a store holding broken JSON: want [], got ${JSON.stringify(keptTrash('about', broken))}`);
}
// Add Field's more field sets (field-sets-more.js): each set's fields as their tiles make them, Name and Email required.
{
  const req = (f) => (f.parts ? f.parts.every((p) => p.endsWith('(required)')) : f.label.endsWith('(required)'));
  const booking = setFields('booking');
  const kinds = booking.map((f) => f.kind).join();
  if (kinds !== 'name,email,phone,date,time,number,textarea') errors.push(`setFields('booking'): want name,email,phone,date,time,number,textarea, got ${kinds}`);
  if (!req(booking[0]) || !req(booking[1]) || booking.slice(2).some(req)) errors.push('setFields(\'booking\'): want Name and Email required, the rest not');
  if (!setFields('job').some((f) => f.kind === 'file')) errors.push('setFields(\'job\'): want a File Upload field');
  if (!setFields('order').some((f) => f.kind === 'number' && Number(f.min) === 1)) errors.push('setFields(\'order\'): want a Number field whose min is 1');
  const a = setFields('order'), b = setFields('order');
  a[3].options.push('Item 4');
  if (b[3].options.length !== 3) errors.push('setFields(\'order\'): two adds share one options list');
  const html = setsHtml();
  for (const t of ['Booking', 'Newsletter', 'Job application', 'Order']) if (!html.includes(`<span>${t}</span>`)) errors.push(`setsHtml: want a ${t} tile`);
  const keys = [...html.matchAll(/data-ff="set:([\w-]+)"/g)].map((m) => m[1]);
  if (keys.length !== FIELD_SETS.length || new Set(keys).size !== keys.length) errors.push(`setsHtml: want each set key once, got ${keys.join()}`);
}
// Custom CSS's Pick a block (css-pick.js): a block's and a section's selector as the published page carries them; the
// rule goes on lines of its own at the caret, the caret on its empty line; the view holds the button.
{
  if (blockSelector('a1b2') !== '#block-a1b2') errors.push(`blockSelector('a1b2'): want '#block-a1b2', got '${blockSelector('a1b2')}'`);
  if (sectionSelector('s9') !== 'section[data-section-id="s9"]') errors.push(`sectionSelector('s9'): got '${sectionSelector('s9')}'`);
  const r = ruleAt('p{}', 3, '#block-x'), want = 'p{}\n#block-x {\n  \n}';
  if (r.value !== want || r.caret !== want.indexOf('{\n  \n') + 4) errors.push(`ruleAt('p{}', 3, '#block-x'): want ${JSON.stringify({ value: want, caret: want.indexOf('{\n  \n') + 4 })}, got ${JSON.stringify(r)}`);
  const mid = ruleAt('a{}\nb{}', 3, '#block-y');
  if (mid.value !== 'a{}\n#block-y {\n  \n}\nb{}' || mid.value.slice(0, mid.caret) !== 'a{}\n#block-y {\n  ') errors.push(`ruleAt between two rules: got ${JSON.stringify(mid)}`);
  if (ruleAt('', 0, '#block-z').value !== '#block-z {\n  \n}') errors.push(`ruleAt in an empty box: got ${JSON.stringify(ruleAt('', 0, '#block-z'))}`);
  if (!customCssHtml(DEMO.siteStyles).includes('Pick a block')) errors.push('customCssHtml of the demo styles: want a Pick a block button');
}
// A form's bar of steps (form-step-bar.js): one item per step, the current one marked and named, done ones pressable,
// coming ones greyed with no button; the bar's name says where the visitor is; its script carries its helpers.
{
  const bar = stepBar([{ title: 'You' }, { title: '' }, { title: 'Done' }], 1);
  const items = bar.match(/<li [^]*?<\/li>/g) || [];
  if (items.length !== 3) errors.push(`stepBar with three steps: want 3 items, got ${items.length}`);
  else {
    if (!/^<li class="form-step-item is-done">/.test(items[0]) || !/<button type="button" class="form-step-go" data-go="0">/.test(items[0]) || !items[0].includes('>You<')) errors.push(`stepBar: want the first item done and pressable, got ${items[0]}`);
    if (!items[1].includes('aria-current="step"') || !items[1].includes('is-now') || !items[1].includes('>Step 2<') || items[1].includes('<button')) errors.push(`stepBar: want the second item current and named Step 2, got ${items[1]}`);
    if (!items[2].includes('is-next') || items[2].includes('<button') || items[2].includes('aria-current')) errors.push(`stepBar: want the third item greyed with no button, got ${items[2]}`);
  }
  if (bar.split('aria-current').length !== 2) errors.push('stepBar: want aria-current on one item only');
  if (!bar.includes('aria-label="Step 2 of 3"')) errors.push('stepBar: want the bar named Step 2 of 3');
  if (stepState(0, 1) !== 'done' || stepState(1, 1) !== 'now' || stepState(2, 1) !== 'next') errors.push(`stepState: want done, now, next, got ${[0, 1, 2].map((i) => stepState(i, 1))}`);
  if (stepsSaid(1, 3, 'Details') !== 'Step 2 of 3: Details') errors.push(`stepsSaid(1, 3, 'Details'): want 'Step 2 of 3: Details', got '${stepsSaid(1, 3, 'Details')}'`);
  if (!stepBar([{ title: '<b>' }, { title: 'B' }], 0).includes('&lt;b&gt;')) errors.push('stepBar: want titles escaped');
  for (const n of ['stepState', 'stepsSaid', 'stepBar', 'bindStepBar']) if (!STEP_BAR_SCRIPT.includes(`function ${n}(`)) errors.push(`STEP_BAR_SCRIPT: want function ${n} in its text`);
}
// Note replies (note-replies.js): a reply is one step, empty words add none, emptying one removes it; the box shows each
// reply's words and how long ago; Copy as text puts a reply on its own indented line; Resolve takes the replies too.
{
  const b = { note: 'Check price' };
  if (addReply(b, 'Done, 12', 1000) !== 'Replied to note' || replyCount(b) !== 1) errors.push(`note replies: addReply want 'Replied to note' and 1 reply, got ${JSON.stringify(b)}`);
  if (addReply(b, '   ', 2000) !== null || replyCount(b) !== 1) errors.push('note replies: addReply of blank words: want null and still 1 reply');
  const rows = notesOf({ sections: [{ id: 's1', blocks: [{ id: 'b1', ...b }] }] }), text = notesText(rows, () => 'About, Text');
  if (text !== 'About, Text: Check price\n  Done, 12') errors.push(`note replies: notesText want the reply on its own indented line, got ${JSON.stringify(text)}`);
  if (editReply(b, 0, '') !== 'Removed reply' || replyCount(b) !== 0 || 'noteReplies' in b) errors.push(`note replies: editReply(b, 0, '') want 'Removed reply' and none left, got ${JSON.stringify(b)}`);
  const html = repliesHtml({ note: 'x', noteReplies: [{ text: 'ok', at: 0 }] }, 7200000, agoText);
  if (!html.includes('>ok<') || !html.includes('>2 h<')) errors.push(`note replies: repliesHtml want 'ok' and '2 h', got ${html}`);
  const r = { note: 'y', noteReplies: [{ text: 'z', at: 0 }] };
  if (setNote(r, '') !== 'Resolved note' || 'noteReplies' in r) errors.push(`note replies: Resolve want the replies gone too, got ${JSON.stringify(r)}`);
}
// [[contents]] in a Markdown block (md-contents.js): its levels, its nesting, the nav only on a line of its own, and the
// page script that draws it.
{
  if (JSON.stringify(tocLevels('2-3')) !== '[2,3]' || JSON.stringify(tocLevels('')) !== '[2,3,4]') errors.push(`tocLevels: want [2,3] and [2,3,4], got ${JSON.stringify([tocLevels('2-3'), tocLevels('')])}`);
  const t = tocTree([{ level: 2, text: 'A' }, { level: 3, text: 'B' }, { level: 2, text: 'C' }]);
  if (t.length !== 2 || t[0].text !== 'A' || t[0].kids.length !== 1 || t[0].kids[0].text !== 'B' || t[1].text !== 'C' || t[1].kids.length) errors.push(`tocTree: want A (with B) and C, got ${JSON.stringify(t)}`);
  if (!markdownHtml('[[contents]]').includes('<nav class="fe-toc"')) errors.push(`markdownHtml('[[contents]]'): want a fe-toc nav, got ${markdownHtml('[[contents]]')}`);
  if (!markdownHtml('[[contents 2-3]]').includes('data-levels="2-3"')) errors.push(`markdownHtml('[[contents 2-3]]'): want data-levels="2-3", got ${markdownHtml('[[contents 2-3]]')}`);
  if (markdownHtml('see [[contents]] here').includes('fe-toc')) errors.push('markdownHtml: [[contents]] inside a line must stay text');
  try { new Function(MD_TABLE_SORT_SCRIPT); } catch (e) { errors.push(`MD_TABLE_SORT_SCRIPT does not parse: ${e.message}`); }
  if (!MD_TABLE_SORT_SCRIPT.includes('bindToc')) errors.push('MD_TABLE_SORT_SCRIPT: want bindToc in its text');
}
// More key hints (key-hints-more.js): every MORE_HINTS row names a Keyboard Shortcuts sheet row, Bold reads ⌘B on a Mac
// and Ctrl+B elsewhere, and no MORE_HINTS button is in key-hints.js's HINTS already. Both other modules need a page, so
// their lists are read as text.
{
  const sheetSrc = readFileSync(new URL('../app/src/shortcuts-sheet.js', import.meta.url), 'utf8');
  const q = String.raw`(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")`;
  const rows = [...sheetSrc.matchAll(new RegExp(String.raw`^  \[${q}, ${q}, ${q}`, 'gm'))].map((m) => ({ label: m[3] ?? m[4], keys: (m[5] ?? m[6]).replace(/\\(.)/g, '$1') }));
  const hintsSrc = readFileSync(new URL('../app/src/key-hints.js', import.meta.url), 'utf8');
  const block = /export const HINTS = \[([\s\S]*?)\n\];/.exec(hintsSrc)?.[1] || '';
  const hintSels = [...block.matchAll(/^  \['([^']+)'/gm)].map((m) => m[1]);
  if (rows.length < 40 || hintSels.length < 5) errors.push(`key hints: read ${rows.length} sheet rows and ${hintSels.length} HINTS selectors, want 40+ and 5+`);
  if (!MORE_HINTS.length || !block.includes('...MORE_HINTS')) errors.push('key hints: want MORE_HINTS rows, spread into HINTS');
  for (const [sel, label] of MORE_HINTS) {
    if (!rows.some((r) => r.label === label)) errors.push(`key hints: MORE_HINTS row ${JSON.stringify(label)} is no row in SHORTCUTS`);
    if (sel.split(',').some((one) => hintSels.some((h) => h.split(',').map((x) => x.trim()).includes(one.trim())))) errors.push(`key hints: ${sel} is in HINTS already`);
  }
  for (const [mac, want] of [[true, '⌘B'], [false, 'Ctrl+B']]) if (hintIn(rows, 'Bold', undefined, mac) !== want) errors.push(`key hints: Bold on ${mac ? 'a Mac' : 'Windows'} want ${want}, got ${hintIn(rows, 'Bold', undefined, mac)}`);
  if (hintIn(rows, 'Bulleted list', undefined, true) !== '⌘⇧8') errors.push(`key hints: Bulleted list on a Mac want ⌘⇧8, got ${hintIn(rows, 'Bulleted list', undefined, true)}`);
  if (hintIn(rows, 'Delete', undefined, true) !== '⌫' || hintIn(rows, 'One step forward or backward', 1, false) !== 'Shift+↓') errors.push('key hints: want Delete as ⌫ on a Mac and the second of Shift+↑ ↓ as Shift+↓');
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`section chrome ok: ${want.length} views, ${shared.length} Layers icons as their tiles, ${tiles} View Layouts tiles hold their rows`);
