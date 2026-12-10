// Page starters for the Pages menu's New Page (page-list.js): Blank, About, Contact, Services and FAQ, listed under
// page-list.js's 'Start from' heading, each with a line on what it holds, so About and Contact read as starters and not
// as the site's pages of those names. A starter is a
// list of Add a Section's templates (section-templates.js), each made with templateSection, so every section and block
// gets a new id and keeps its phone layout. Ours, not read on the oracle. The editor hands starterModel and
// starterListHtml to bindPageList, so page-list.js stays free of this module's imports.
import { templateSection } from './section-templates.js';
import { ownEntry, ownStarterModel, ownRowsHtml, readOwn } from './page-own-starters.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// [kind, name, [template key, ...], what it holds]
export const STARTERS = [
  ['blank', 'Blank', [], 'One empty section'],
  ['about', 'About', ['about-picture-text', 'about-two-columns'], 'Picture with text, then two columns'],
  ['contact', 'Contact', ['contact-form', 'contact-map'], 'A form and a map'],
  ['services', 'Services', ['services-columns', 'services-prices'], 'Columns and prices'],
  ['faq', 'FAQ', ['faqs-button'], 'Questions and answers'],
];

// The starter as a page model, its sections built with new ids from newId; Blank has none. An 'own:' kind is one the
// owner kept (page-own-starters.js), read from store (this browser by default). Null for an unknown kind.
export function starterModel(kind, newId, store) {
  const s = STARTERS.find((x) => x[0] === kind);
  if (!s) return ownStarterModel(ownEntry(kind, store), newId);
  return { version: 1, sections: s[2].map((key) => templateSection(key, newId)).filter(Boolean) };
}

// The rows New Page shows before the name box, one per starter with what it holds, then the owner's own after a 'Yours'
// line. The row is named by the starter alone and described by that line.
export const starterListHtml = (store) => STARTERS.map(([kind, name, , holds]) => `<li role="button" tabindex="-1" class="pl-page pl-make pl-starter" data-starter="${esc(kind)}" aria-label="${esc(name)}" aria-describedby="pages-holds-${esc(kind)}"><span class="pl-title">${esc(name)}</span><span class="pl-hint" id="pages-holds-${esc(kind)}">${esc(holds)}</span></li>`).join('') + ownRowsHtml(readOwn(store));
