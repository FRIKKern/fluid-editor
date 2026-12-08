// Check Page's links that lead nowhere (ours, not read on the oracle): a '#name' that no section Anchor Link, heading id
// or block on this page has; a site address ('/shop') that names no page in the Pages menu, made pages counted; a mailto:
// with no address or none with an @; a tel: or sms: with fewer than 3 digits. Outside addresses are not fetched and not listed.
import { sitePages, madePages } from './page-list.js';
import { parseMail } from './link-kinds.js';
import { HTML_PARTS, htmlAttribute } from './html-attributes.js';

const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

// What a '#' on this page can land on: the sections' Anchor Links, every id="" in a block's words, the blocks' ids.
export function anchorsOf(model) {
  const out = new Set();
  for (const s of model?.sections || []) {
    if (s.anchor) out.add(String(s.anchor));
    for (const b of (s.blocks || []).flatMap((x) => [x, ...(x.children || [])])) {
      if (b.id) { out.add(String(b.id)); out.add(`block-${b.id}`); }
      for (const [, tag] of String(b.html ?? '').concat(' ', b.textHtml ?? '').matchAll(HTML_PARTS)) {
        const id = tag && /^<[a-z]/i.test(tag) && htmlAttribute(tag, 'id');
        if (id) out.add(id);
      }
    }
  }
  return [...out];
}

// The names of the site's pages as '/name' addresses: the Pages menu's, then those made in this browser.
export const pageNames = (store) => [...sitePages().map((p) => p.name), ...madePages(store).map((p) => p.name)].filter(Boolean);

// The row's words for a link that leads nowhere, or null.
export function linkIssues(href, { anchors = [], pages = [] } = {}) {
  const h = String(href ?? '').trim();
  if (!h) return null; // 'Link with no address' is Check Page's own row
  if (h.startsWith('#')) {
    const id = decode(h.slice(1));
    return !id || anchors.includes(id) ? null : `Link to #${id}, which is not on this page`;
  }
  if (/^mailto:/i.test(h)) {
    const to = parseMail(h.split('#', 1)[0]).to.trim();
    if (!to) return 'Email link with no address';
    return to.split(',').every((a) => /^[^@\s]+@[^@\s]+$/.test(a.trim())) ? null : 'Email link that is not an address';
  }
  const phone = /^(?:tel|sms):([^;?#]*)/i.exec(h);
  if (phone) return (decode(phone[1]).match(/\d/g) || []).length < 3 ? 'Phone link with no number' : null;
  const m = /^\/([a-z0-9-]*)\/?(?=[?#]|$)/i.exec(h); // '/about', as page.html maps it; '/s/menu.pdf' is not read
  if (!m) return null; // an outside address, or one this check does not read
  const name = m[1].toLowerCase();
  return !name || pages.some((p) => String(p).toLowerCase() === name) ? null : `Link to /${m[1]}, which is not a page of this site`;
}
