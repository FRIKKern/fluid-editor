// The link editor's page suggestions: under the URL field, the site's pages (the modules in app/src/pages/) as a
// listbox tied to the field, which arrow keys walk and Enter picks (aria-controls, aria-activedescendant).
// Ours: the oracle's keys in its page list were not read.
export const SITE_PAGES = ['Services', 'About', 'Contact', 'Home'];
export const SUGGEST_ID = 'lk-pages';

// Main Navigation follows the header, as in the oracle. Hidden Navigation follows the Pages menu.
export function pageLinkGroups(pages, navigation) {
  const hidden = new Map(pages.map(({ slug, title }) => [`/${slug}`, { label: title, href: `/${slug}` }]));
  const main = [];
  for (const { label, href } of navigation) {
    const path = href && href !== '#' ? href.split(/[?#]/, 1)[0].toLowerCase()
      : `/${label.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
    const page = hidden.get(path === '/' ? '/home' : path.replace(/\/$/, ''));
    if (page) { main.push(page); hidden.delete(page.href); }
  }
  return [{ name: 'Main Navigation', pages: main }, { name: 'Hidden Navigation', pages: [...hidden.values()] }];
}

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

// This page's sections with an Anchor Link, for the 'This page' group above the site's pages: '#services', with the
// section's first words beside it. Ours, not read on the oracle.
const words = (s) => {
  const text = s.blocks.map((b) => (b.html || b.label || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&[a-z#0-9]+;/gi, '')).join(' ');
  const all = text.split(/\s+/).filter(Boolean);
  return all.slice(0, 5).join(' ') + (all.length > 5 ? '…' : '');
};
export const sectionAnchors = (sections) => sections.filter((s) => s.anchor).map((s) => ({ label: `#${s.anchor}`, href: `#${s.anchor}`, note: words(s) }));
// Two sections with one id break the link: an Anchor Link another section has is refused, and the panel says so.
export function anchorClash(sections, sid, name, input) {
  const taken = !!name && sections.some((s) => s.id !== sid && s.anchor === name);
  const box = input.closest('.sp-anchor');
  box?.parentElement.querySelector('.sp-anchor-msg')?.remove();
  if (taken && box) {
    const msg = box.ownerDocument.createElement('p');
    msg.className = 'sp-anchor-msg'; msg.setAttribute('role', 'alert'); msg.textContent = `${name} is used by another section`;
    box.after(msg);
  }
  return taken;
}
