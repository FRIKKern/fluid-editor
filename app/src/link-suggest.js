// The link editor's page suggestions: under the URL field, the site's pages (the modules in app/src/pages/) as a
// listbox tied to the field, which arrow keys walk and Enter picks (aria-controls, aria-activedescendant).
// Ours: the oracle's keys in its page list were not read.
import { slug } from './page-list.js';

export const SUGGEST_ID = 'lk-pages';

// Main Navigation follows the header, as in the oracle. Hidden Navigation follows the Pages menu.
export function pageLinkGroups(pages, navigation) {
  const hidden = new Map(pages.map(({ slug, title }) => [`/${slug}`, { label: title, href: `/${slug}` }]));
  const main = [];
  for (const { label, href } of navigation) {
    const path = href && href !== '#' ? href.split(/[?#]/, 1)[0].toLowerCase()
      : `/${slug(label)}`;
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

// The editor near the window's edge (E7 records only the place, not the edge; ours). `top` is the oracle's place and `reach`
// how far the editor and its whole list go down from it. The oracle's place stays when all of it fits above `max`. Else, given
// `above` (the line over the control that opened it and its block), the editor turns over to end on that line, so it never
// covers what it edits; also when it does not fit there either but has more room there than below. With no `above` (beside
// the block panel) it moves up as far as it must. Whatever still does not fit is the list's, which is cut and scrolls.
export function fitLinkPop({ top, reach, above = null, min, max }) {
  if (top + reach <= max) return { top, flipped: false };
  if (above == null) return { top: Math.max(min, Math.min(top, max - reach)), flipped: false };
  if (above - reach >= min || above - min > max - top) return { top: Math.max(min, above - reach), flipped: true };
  return { top, flipped: false };
}

// The control the link editor hands the focus back to when a key closes it from the block panel (ours, not read on the
// oracle; the toolbar's Link button gets it back as CAP-E7REOPEN2.json reads): the row or button that opened it, or, when
// the panel was drawn again meanwhile, the same one in it, else the panel's first Link control (a link just attached turns
// Attach link into the link's row). Never the page's body.
export function linkOpener(panel, el) {
  if (!el || !panel) return null;
  if (el.isConnected && panel.contains(el) && !el.closest('[hidden]')) return el;
  const act = el.getAttribute('data-link');
  const same = act && el.closest('.bp-link-actions') ? panel.querySelector(`.bp-link-actions [data-link="${act}"]`) : null;
  return same || panel.querySelector('[data-link]');
}

// Each tag becomes a space, as .replace(/<[^>]*>/g, ' ') did: a '<' and all up to the next '>'. That regex tried every
// '<' with no '>' after it on to the text's end, so a long run of '<' took time with the square of its length; once no
// '>' is left nothing more is cut, so the walk stops there. A RegExp still, so a value that is not a string throws or
// replaces as before.
class Tags extends RegExp {
  [Symbol.replace](t, by) {
    if (typeof t !== 'string' || by !== ' ') return super[Symbol.replace](t, by);
    let out = '', from = 0;
    for (let at = t.indexOf('<'); at >= 0; at = t.indexOf('<', from)) {
      const end = t.indexOf('>', at + 1);
      if (end < 0) break;
      out += t.slice(from, at) + ' ';
      from = end + 1;
    }
    return out + t.slice(from);
  }
}
const TAGS = new Tags('<[^>]*>', 'g');

// This page's sections with an Anchor Link, for the 'This page' group above the site's pages: '#services', with the
// section's first words beside it. Ours, not read on the oracle.
const words = (s) => {
  const text = s.blocks.map((b) => (b.html || b.label || '').replace(TAGS, ' ').replace(/&nbsp;/g, ' ').replace(/&[a-z#0-9]+;/gi, '')).join(' ');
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
