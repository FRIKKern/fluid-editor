// Check Page's links that lead nowhere (ours, not read on the oracle): a #section not on this page, a site address that
// names no page, an email link with no address or not an address, a phone link with under 3 digits. Outside addresses
// are not fetched and give nothing. Pure: no DOM is read; page-check.js hands each link of a Text, Button or Image here.

// This page's ids a #link can reach: each section's Anchor Link and each heading id written in a block's text.
export function anchorsOf(model) {
  const out = [];
  for (const s of model?.sections || []) {
    if (s.anchor) out.push(String(s.anchor));
    for (const b of (s.blocks || []).flatMap((b) => [b, ...(b.children || [])])) {
      const h = String(b.textHtml ?? (b.type === 'text' ? b.html : '') ?? '');
      for (const m of h.matchAll(/<h[1-6]\b[^>]*\sid\s*=\s*["']([^"']+)["']/gi)) out.push(m[1]);
    }
  }
  return out;
}

// The row's words for a link that leads nowhere, else null. anchors: ids on this page; pages: the site's page names.
export function linkIssues(href, { anchors = [], pages = [] } = {}) {
  const v = String(href || '').trim();
  if (!v) return null; // no address is Check Page's own row
  if (/^mailto:/i.test(v)) {
    const to = v.slice(7).split('?')[0].trim();
    if (!to) return 'Email link with no address';
    return /^[^@\s]+@[^@\s]+$/.test(decodeURIComponentSafe(to)) ? null : 'Email link that is not an address';
  }
  if (/^tel:/i.test(v)) return (v.slice(4).match(/\d/g) || []).length < 3 ? 'Phone link with no number' : null;
  if (v[0] === '#') {
    const id = decodeURIComponentSafe(v.slice(1));
    return !id || anchors.includes(id) ? null : `Link to ${v}, which is not on this page`;
  }
  if (v[0] === '/' && v[1] !== '/') {
    const name = decodeURIComponentSafe(v.slice(1).split(/[/?#]/)[0]).toLowerCase();
    return !name || name === 'home' || pages.includes(name) ? null : `Link to /${name}, which is not a page of this site`;
  }
  return null;
}

function decodeURIComponentSafe(s) { try { return decodeURIComponent(s); } catch { return s; } }
