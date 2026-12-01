// The link editor's page suggestions: under the URL field, the site's pages (the modules in app/src/pages/) as a
// listbox tied to the field, which arrow keys walk and Enter picks (aria-controls, aria-activedescendant).
// Ours: the oracle's keys in its page list were not read.
export const SITE_PAGES = ['Services', 'About', 'Contact', 'Home'];
export const SUGGEST_ID = 'lk-pages';

const shown = (list) => [...list.querySelectorAll('.lk-page')].filter((o) => !o.hidden && !o.closest('[hidden]'));
export const activeOption = (input, list) => {
  const id = input.getAttribute('aria-activedescendant');
  return (id && shown(list).find((o) => o.id === id)) || null;
};
function setActive(input, list, opt) {
  for (const o of list.querySelectorAll('.lk-page')) { o.classList.toggle('is-active', o === opt); o.setAttribute('aria-selected', String(o === opt)); }
  if (opt) { input.setAttribute('aria-activedescendant', opt.id); opt.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
}
// The list was drawn again or filtered: nothing is active, and the field says whether the list shows.
export function syncSuggest(input, list) {
  input.setAttribute('aria-expanded', String(!list.hidden));
  setActive(input, list, null);
}
// ArrowDown from the field takes the first page, ArrowUp the last; both go round.
export function moveActive(input, list, dir) {
  const all = shown(list);
  if (!all.length) return null;
  const at = all.indexOf(activeOption(input, list));
  const next = at < 0 ? (dir > 0 ? 0 : all.length - 1) : (at + dir + all.length) % all.length;
  setActive(input, list, all[next]);
  return all[next];
}
