// Page Links (ours, not read on the oracle): with the switch on in Edit Footer's bar (footer-sections.js; kept for the
// site, site-footer.js) a published page ends, above the site footer, with '← Previous: About' and 'Next: Contact →' in
// the header's nav order. Only links to the site's own pages count (/ and /about); outside links and links with a
// #section or ?query are skipped, and a page linked twice counts once. The first page has no Previous, the last no Next,
// a page not in the header neither. Hidden-from-search pages still link. Each link names the page's title and, under it
// in small type, its description.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// The page a header link opens: / is home, /about is about; anything else is none.
const pageOf = (href) => { const m = /^\/([a-z0-9-]*)\/?$/.exec(href || ''); return m ? m[1] || 'home' : null; };

// nav: the header's links [{ label, href }]; current: the shown page's slug ('home' for /); pages: [{ slug, title,
// description }] the site knows (a page it does not know takes its nav label); hrefOf(slug): its address in an export
// (Export Site's file name), else the nav's own site path. Gives { prev, next }, each { slug, title, description, href } or null.
export function pagerLinks(nav, current, pages = [], hrefOf = null) {
  // The slugs kept so far in a Set: a scan of order per link took the square of the header's pages.
  const order = [], kept = new Set();
  for (const n of nav || []) {
    const slug = pageOf(n?.href);
    if (slug && !kept.has(slug)) { kept.add(slug); order.push({ slug, label: n.label, href: n.href }); }
  }
  const at = current ? order.findIndex((p) => p.slug === current) : -1;
  if (at < 0) return { prev: null, next: null };
  const link = (p) => {
    if (!p) return null;
    const info = (pages || []).find((q) => q.slug === p.slug) || {};
    return { slug: p.slug, title: info.title || p.label || p.slug, description: info.description || '', href: hrefOf?.(p.slug) || p.href };
  };
  return { prev: link(order[at - 1]), next: link(order[at + 1]) };
}

const PAGER_CSS = '.fe-pager{display:flex;justify-content:space-between;gap:2rem;padding:3vw 4vw}'
  + '.fe-pager-link{color:inherit;text-decoration:none;max-width:45%}.fe-pager-link:hover .fe-pager-title{text-decoration:underline}'
  + '.fe-pager-next{margin-left:auto;text-align:right}.fe-pager-desc{display:block;margin-top:.3em;font-size:.8em;opacity:.7}';

// The row for pagerLinks' { prev, next }; '' when neither.
export function pagerHtml(links) {
  const { prev, next } = links || {};
  if (!prev && !next) return '';
  const side = (p, dir, words) => `<a class="fe-pager-link fe-pager-${dir}" href="${esc(p.href)}" rel="${dir}"><span class="fe-pager-title">${esc(words)}</span>${p.description ? `<span class="fe-pager-desc">${esc(p.description)}</span>` : ''}</a>`;
  return `<nav class="fe-pager" aria-label="Pages"><style>${PAGER_CSS}</style>${prev ? side(prev, 'prev', `← Previous: ${prev.title}`) : ''}${next ? side(next, 'next', `Next: ${next.title} →`) : ''}</nav>`;
}
