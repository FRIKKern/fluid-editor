// Copy Link to Section on the section menu (section-menu.js): the published page's address with the section's Anchor Link,
// such as https://example.com/about#team, on the clipboard, and a short Copied note. A section with no Anchor Link gets one
// first, from its first heading's words ('Meet the team' gives meet-the-team) or 'section-3' by its place, kept free on the
// page as a copied section's is (copySectionIds, block-ids.js: 'team' becomes 'team-2'), in one undo step. Without Export
// Site's address (export-sitemap.js) the copy is the page's own relative link, about.html#team. Ours, not read on the oracle.
import { keptAddress } from './export-sitemap.js';

export const COPY_LINK_ROW = '<button type="button" class="cm-item" role="menuitem" data-cm="sm-link" aria-label="Copy Link to Section"><span>Copy Link to Section</span></button>';

const slug = (t) => String(t || '').toLowerCase().replace(/&[a-z#0-9]+;/gi, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Each scan reads on from where the last one stopped, so a long run of <h1 with no >, of <h1> with no </h1>, of < with no
// > in a heading or of / in the address costs its length, not its square: /<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i and
// /<[^>]*>/g read to the end of the text again from every such start, as /\/+$/ did from every / in a run.
const OPEN = /<h[1-6]/gi, CLOSE = /<\/h[1-6]>/gi;
const at = (re, s, from) => { re.lastIndex = from; const m = re.exec(s); return m ? m.index : -1; };
// The first heading's inner html: from the first > after the first <h1..<h6 to the first </h1..</h6> after that, as the
// regex reads it (a later <h start has its > no sooner and so no closing tag either); null for none.
function innerOfFirstHeading(html) {
  const open = at(OPEN, html, 0);
  if (open < 0) return null;
  const gt = html.indexOf('>', open + 3);
  if (gt < 0) return null;
  const close = at(CLOSE, html, gt + 1);
  return close < 0 ? null : html.slice(gt + 1, close);
}
// Every <...> as one space, a < with no > after it kept as written.
function tagsAsSpaces(s) {
  let out = '', i = 0;
  for (;;) {
    const lt = s.indexOf('<', i), gt = lt < 0 ? -1 : s.indexOf('>', lt + 1);
    if (gt < 0) return out + s.slice(i);
    out += s.slice(i, lt) + ' ';
    i = gt + 1;
  }
}
// The address without the slashes at its end. Anything but a string goes to its own replace, as before: an array or a
// number has none and throws.
const trimSlashes = (s) => {
  if (typeof s !== 'string') return s.replace(/\/+$/, '');
  let e = s.length;
  while (e > 0 && s.charCodeAt(e - 1) === 47) e--;
  return s.slice(0, e);
};

// The words of the first heading in the section's blocks, '' for none.
export function headingOf(section) {
  for (const b of section?.blocks || []) {
    const h = innerOfFirstHeading(String(b.html || ''));
    const words = h !== null && tagsAsSpaces(h).replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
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
  const url = address ? `${trimSlashes(address)}/${page || ''}#${a}` : `${page || 'index'}.html#${a}`;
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
