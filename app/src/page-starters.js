// Page starters for the Pages menu's New Page (page-list.js): Blank, About, Contact, Services and FAQ. A starter is a
// list of Add a Section's templates (section-templates.js), each made with templateSection, so every section and block
// gets a new id and keeps its phone layout. Ours, not read on the oracle. The editor hands starterModel and
// starterListHtml to bindPageList, so page-list.js stays free of this module's imports.
import { templateSection } from './section-templates.js';
import { ownEntry, ownStarterModel, ownRowsHtml, readOwn } from './page-own-starters.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// [kind, name, [template key, ...]]
export const STARTERS = [
  ['blank', 'Blank', []],
  ['about', 'About', ['about-picture-text', 'about-two-columns']],
  ['contact', 'Contact', ['contact-form', 'contact-map']],
  ['services', 'Services', ['services-columns', 'services-prices']],
  ['faq', 'FAQ', ['faqs-button']],
];

// The starter as a page model, its sections built with new ids from newId; Blank has none. An 'own:' kind is one the
// owner kept (page-own-starters.js), read from store (this browser by default). Null for an unknown kind.
export function starterModel(kind, newId, store) {
  const s = STARTERS.find((x) => x[0] === kind);
  if (!s) return ownStarterModel(ownEntry(kind, store), newId);
  return { version: 1, sections: s[2].map((key) => templateSection(key, newId)).filter(Boolean) };
}

// The rows New Page shows before the name box, one per starter, then the owner's own after a 'Yours' line.
export const starterListHtml = (store) => STARTERS.map(([kind, name]) => `<li role="button" tabindex="-1" class="pl-page pl-make" data-starter="${esc(kind)}">${esc(name)}</li>`).join('') + ownRowsHtml(readOwn(store));
