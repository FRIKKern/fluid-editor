// The owner's own page starters (Pages > Keep as Starter, page-list.js): a copy of a page's sections kept in this
// browser under a name, offered in New Page after the built-in starters (page-starters.js) under a 'Yours' line. Only
// sections are kept, so a page made from one gets the site's own header and footer; pictures stay as the sections name
// them in the picture store. A pick copies the sections again with new section and block ids (copySectionIds), phone
// layouts and section names as kept. Ours, not read on the oracle.
import { copySectionIds } from './block-ids.js';

export const OWN_KEY = 'fluid-editor:own-starters:v1';
export const OWN_PREFIX = 'own:';
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const box = (store) => store || globalThis.localStorage;

// The kept starters as [{ name, sections }]; none when the browser keeps nothing or the entry is unreadable.
export const readOwn = (store) => {
  try { const a = JSON.parse(box(store).getItem(OWN_KEY) || '[]'); return Array.isArray(a) ? a.filter((x) => x && typeof x.name === 'string' && x.name && Array.isArray(x.sections)) : []; } catch { return []; }
};
// False when the storage is missing or full.
export const writeOwn = (list, store) => { try { box(store).setItem(OWN_KEY, JSON.stringify(list)); return true; } catch { return false; } };

// The list with the model's sections added under the name as typed, else with ' 2', ' 3'... until no kept one has it.
export function keepStarter(list, name, model) {
  const base = String(name ?? '').trim().replace(/\s+/g, ' ') || 'Starter', taken = (t) => list.some((x) => x.name.toLowerCase() === t.toLowerCase());
  let title = base;
  for (let n = 2; taken(title); n++) title = `${base} ${n}`;
  return [...list, { name: title, sections: JSON.parse(JSON.stringify(model?.sections || [])) }];
}

// A kept starter as a page model: a deep copy whose sections and blocks all have new ids from newId. Null for none.
export function ownStarterModel(entry, newId) {
  if (!entry || !Array.isArray(entry.sections)) return null;
  const sections = [];
  for (const s of JSON.parse(JSON.stringify(entry.sections))) sections.push(copySectionIds(s, sections, newId));
  return { version: 1, sections };
}
export const ownEntry = (kind, store) => (String(kind).startsWith(OWN_PREFIX) ? readOwn(store).find((x) => OWN_PREFIX + x.name === kind) || null : null);

// Keep as Starter: the page's sections kept under the name; false when the browser would not keep them.
export const keepOwnStarter = (name, model, store) => writeOwn(keepStarter(readOwn(store), name, model), store);
export const removeOwnStarter = (kind, store) => writeOwn(readOwn(store).filter((x) => OWN_PREFIX + x.name !== kind), store);

// New Page's rows after the built-in starters: a 'Yours' line, then one row per kept starter with its Remove.
export const ownRowsHtml = (list) => (list.length ? '<li class="pl-own-head" role="presentation">Yours</li>' : '') + list.map(({ name }) =>
  `<li role="button" tabindex="-1" class="pl-page pl-make" data-starter="${esc(OWN_PREFIX + name)}"><span class="pl-title">${esc(name)}</span><span class="pl-side"><button type="button" tabindex="-1" class="pl-remove" data-remove aria-label="Remove ${esc(name)}">Remove</button></span></li>`).join('');
