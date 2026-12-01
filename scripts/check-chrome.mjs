// U9: which section buttons each view draws (with a block selected only Layers stays, as on the oracle), their disabled
// and open states, Layers icons as their Add Block tiles, View Layouts tiles tall enough, Saved and theme-dark edge cases.
import { readFileSync } from 'node:fs';
import { sectionChromeHtml } from '../app/src/section-chrome.js';
import { toolbarHtml } from '../app/src/toolbar.js';
import { addBlockMenuHtml, layersPanelHtml } from '../app/src/menus.js';
import { mixTiles, layoutTheme } from '../app/src/section-layouts.js';
import { addSectionPanelHtml, savedAddHtml } from '../app/src/add-section.js';
import { savedSections, writeSaved, renameSaved, endRename } from '../app/src/saved-sections.js';
import { fontListTop } from '../app/src/font-list.js';
import { phoneButtonHtml, PHONE_MENU_HTML } from '../app/src/phone-overrides.js';
import { LAYOUTS } from '../app/src/section-layouts-data.js';
import { TYPE_LAYOUTS, MIX_LAYOUTS, MIX_TILES } from '../app/src/section-layouts-types.js';
import { accordionContentHtml } from '../app/src/block-panel.js';
import { scrollingContentHtml } from '../app/src/scrolling-panel.js';

const acts = (opts) => [...sectionChromeHtml({ first: false, last: false, ...opts }).matchAll(/data-sc="([\w-]+)"/g)].map((m) => m[1]).join(' ');
const card = 'edit layouts duplicate save up down remove';
const want = [
  ['block selected', { blockSelected: true }, 'layers'],
  ['hover', {}, `layers add-block ${card} add-section-above add-section-below`],
  ['phone', { phone: true }, `layers ${card.replace('layouts ', '')} add-section-above add-section-below`],
];
const errors = want.filter(([, opts, w]) => acts(opts) !== w).map(([name, opts, w]) => `${name}: want ${w}, got ${acts(opts)}`);
// A grey Move button and an off toolbar button say so to a screen reader; a menu button says whether its menu is open.
const scBtn = (html, act) => (html.match(new RegExp(`<button[^>]*data-sc="${act}"[^>]*>`)) || [''])[0];
const sc = sectionChromeHtml({ first: true, last: false });
if (!scBtn(sc, 'up').includes('aria-disabled="true"')) errors.push('first section: Move Section Up lacks aria-disabled="true"');
if (!scBtn(sc, 'down') || scBtn(sc, 'down').includes('aria-disabled')) errors.push('first section: Move Section Down is not a live button');
const tb = toolbarHtml(['up', 'align'], { first: true }, { open: true });
const tbBtn = (act) => (tb.match(new RegExp(`<button[^>]*data-tb="${act}"[^>]*>`)) || [''])[0];
if (!tbBtn('up').includes('aria-disabled="true"')) errors.push('toolbar: an off Move Up lacks aria-disabled="true"');
if (!tbBtn('align').includes('aria-expanded="true"')) errors.push('toolbar: Align with its menu open lacks aria-expanded="true"');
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
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`section chrome ok: ${want.length} views, ${shared.length} Layers icons as their tiles, ${tiles} View Layouts tiles hold their rows`);
