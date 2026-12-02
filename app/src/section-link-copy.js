// Copy Link to Section on the section menu (section-menu.js): the published page's address with the section's Anchor Link,
// such as https://example.com/about#team, on the clipboard, and a short Copied note. A section with no Anchor Link gets one
// first, from its first heading's words ('Meet the team' gives meet-the-team) or 'section-3' by its place, kept free on the
// page as a copied section's is (copySectionIds, block-ids.js: 'team' becomes 'team-2'), in one undo step. Without Export
// Site's address (export-sitemap.js) the copy is the page's own relative link, about.html#team. Ours, not read on the oracle.
import { keptAddress } from './export-sitemap.js';

export const COPY_LINK_ROW = '<button type="button" class="cm-item" role="menuitem" data-cm="sm-link" aria-label="Copy Link to Section"><span>Copy Link to Section</span></button>';

const slug = (t) => String(t || '').toLowerCase().replace(/&[a-z#0-9]+;/gi, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// The words of the first heading in the section's blocks, '' for none.
export function headingOf(section) {
  for (const b of section?.blocks || []) {
    const h = String(b.html || '').match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i);
    const words = h && h[1].replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    if (words) return words;
  }
  return '';
}

// The section's link: its own anchor, else one made from heading (or 'section-<place>') and kept clear of taken (the
// page's other Anchor Links). page: the page's name (null or '' for the home page); address: the site's, '' for none.
export function sectionLinkOf({ address = '', page = null, anchor = '', heading = '', place = 1, taken = [] }) {
  let a = anchor;
  if (!a) {
    const base = slug(heading) || `section-${place}`, used = new Set(taken.filter(Boolean));
    a = base;
    for (let n = 2; used.has(a); n++) a = `${base}-${n}`;
  }
  const url = address ? `${address.replace(/\/+$/, '')}/${page || ''}#${a}` : `${page || 'index'}.html#${a}`;
  return { anchor: a, url, made: a !== anchor };
}

// The menu's press: s the section, list the sections it is among (the page's or the footer's), all every section on the
// page; setAnchor(name) writes the new anchor as one undo step; write(text) puts it on the clipboard; say(text) the note.
export function copySectionLink({ s, list, all, page, setAnchor, write, say, address = keptAddress() }) {
  const got = sectionLinkOf({ address, page, anchor: s.anchor || '', heading: headingOf(s), place: list.indexOf(s) + 1, taken: all.filter((x) => x !== s).map((x) => x.anchor) });
  if (got.made) setAnchor(got.anchor);
  write(got.url);
  say(address ? `Copied link to #${got.anchor}` : `Copied ${got.url}: a page link, as no site address is set (Export Site)`);
  return got;
}
